import { ensureLandlordReminderSchema, saveManualLandlordReminder } from "./landlord-day-queue";
// Skapa och uppdatera kunder, kontakter, uthyrare, förfrågningar och matchningar.
// En implementation av whitelists, normalisering och sidoeffekter, delad av CRM:ets
// API-routes och MCP-verktygen (Kajsas agent) — så att agenten följer samma regler
// som gränssnittet. Raderingar finns inte här: de görs av en människa i CRM-UI:t.
import { and, eq, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db as defaultDb } from "./db";
import { normalizeCompanyFields } from "./company-name";
import { reindexLinkedProperties } from "./owners";
import { normalizePhoneForStorage } from "./phone-links";
import * as schema from "./schema";
import { companies, contacts, matches, owners, properties, requests } from "./schema";
import type { Company, Contact, Match, Owner, Request } from "./schema";
import {
  indexCompany as defaultIndexCompany,
  indexContact as defaultIndexContact,
  indexOwner as defaultIndexOwner,
  indexProperty as defaultIndexProperty,
  indexRequest as defaultIndexRequest,
} from "./search-index";
import type { LibSQLDatabase } from "drizzle-orm/libsql";

type DB = LibSQLDatabase<typeof schema>;
type Index = (id: string) => Promise<unknown>;

export type WriteOutcome<T> =
  | { ok: true; row: T }
  | { ok: false; status: number; error: string; existing?: unknown };

const fail = (status: number, error: string, existing?: unknown): { ok: false; status: number; error: string; existing?: unknown } =>
  ({ ok: false, status, error, ...(existing === undefined ? {} : { existing }) });

const pick = (body: Record<string, unknown>, keys: readonly string[]) => {
  const data: Record<string, unknown> = {};
  for (const key of keys) if (key in body) data[key] = body[key];
  return data;
};

const CLOCK = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

// ── Kunder ──────────────────────────────────────────────────────────────────

export const COMPANY_FIELDS = [
  "name", "orgNr", "category", "website", "leadSource", "rating", "invoiceEmail",
  "languages", "customerNumber", "street", "postalCode", "city", "country",
  "followUpDate", "followUpReason", "followUpTime", "assignedTo",
] as const;

export async function createCompany(
  body: Record<string, unknown>,
  opts?: { db?: DB; indexCompany?: Index; allowClientId?: boolean },
): Promise<WriteOutcome<Company>> {
  const db = opts?.db ?? defaultDb;
  // Routen har alltid tagit emot hela kroppen; agenten får bara de redigerbara fälten.
  const input = opts?.allowClientId ? body : pick(body, COMPANY_FIELDS);
  const normalized = normalizeCompanyFields(input);
  const name = String(normalized.name ?? "").trim();
  if (!name) return fail(400, "name required");
  const id = (opts?.allowClientId && typeof body.id === "string" && body.id) || nanoid();
  const [row] = await db.insert(companies).values({ ...normalized, id, name } as typeof companies.$inferInsert).returning();
  await (opts?.indexCompany ?? defaultIndexCompany)(id).catch((e) => console.error("search-index company:", e));
  return { ok: true, row };
}

export async function updateCompany(
  id: string,
  body: Record<string, unknown>,
  opts?: { db?: DB; indexCompany?: Index },
): Promise<WriteOutcome<Company>> {
  const db = opts?.db ?? defaultDb;
  const normalized = normalizeCompanyFields(pick(body, COMPANY_FIELDS));
  if ("name" in normalized && !normalized.name) return fail(400, "name required");
  const [row] = await db
    .update(companies)
    .set({ ...normalized, updatedAt: new Date().toISOString() })
    .where(eq(companies.id, id))
    .returning();
  if (!row) return fail(404, "Not found");
  await (opts?.indexCompany ?? defaultIndexCompany)(id).catch((e) => console.error("search-index company:", e));
  return { ok: true, row };
}

// ── Kontakter ───────────────────────────────────────────────────────────────

export const CONTACT_FIELDS = ["name", "phone", "email", "isPrimary"] as const;

export async function createContact(
  body: Record<string, unknown>,
  opts?: { db?: DB; indexContact?: Index; allowClientId?: boolean },
): Promise<WriteOutcome<Contact>> {
  const db = opts?.db ?? defaultDb;
  const companyId = typeof body.companyId === "string" ? body.companyId : "";
  if (!companyId) return fail(400, "companyId required");
  // libSQL kör med foreign_keys OFF — utan existenskoll skapas föräldralösa rader tyst.
  const [company] = await db.select({ id: companies.id }).from(companies).where(eq(companies.id, companyId));
  if (!company) return fail(404, `not found: company ${companyId}`);

  const input = opts?.allowClientId ? body : { ...pick(body, CONTACT_FIELDS), companyId };
  if (input.isPrimary) await db.update(contacts).set({ isPrimary: false }).where(eq(contacts.companyId, companyId));
  const id = (opts?.allowClientId && typeof body.id === "string" && body.id) || nanoid();
  // Telefonnummer lagras kanoniskt som E.164 (+46…).
  const phone = normalizePhoneForStorage(input.phone as string | null | undefined);
  const [row] = await db.insert(contacts).values({ ...input, phone, id, companyId } as typeof contacts.$inferInsert).returning();
  await (opts?.indexContact ?? defaultIndexContact)(id).catch((e) => console.error("search-index contact:", e));
  return { ok: true, row };
}

export async function updateContact(
  id: string,
  body: Record<string, unknown>,
  opts?: { db?: DB; indexContact?: Index },
): Promise<WriteOutcome<Contact>> {
  const db = opts?.db ?? defaultDb;
  // Kontakten kan aldrig flyttas till ett annat företag (companyId) eller byta id.
  const data = pick(body, CONTACT_FIELDS);
  if (data.isPrimary) {
    const [existing] = await db.select().from(contacts).where(eq(contacts.id, id));
    if (existing) await db.update(contacts).set({ isPrimary: false }).where(eq(contacts.companyId, existing.companyId));
  }
  if ("phone" in data) data.phone = normalizePhoneForStorage(data.phone as string | null);
  if (!Object.keys(data).length) return fail(400, "Inga fält att uppdatera");
  const [row] = await db.update(contacts).set(data).where(eq(contacts.id, id)).returning();
  if (!row) return fail(404, "Not found");
  await (opts?.indexContact ?? defaultIndexContact)(id).catch((e) => console.error("search-index contact:", e));
  return { ok: true, row };
}

// ── Uthyrare ────────────────────────────────────────────────────────────────

export const OWNER_FIELDS = [
  "ownerType", "ownerArrangement", "name", "orgNr", "contactPerson", "phone", "email",
  "rating", "followUpDate", "followUpTime", "followUpReason", "followUpNote", "notes",
] as const;

export async function updateOwner(
  id: string,
  body: Record<string, unknown>,
  opts?: { db?: DB; indexOwner?: Index; indexProperty?: Index; reindexProperties?: boolean; manualFollowUpActor?: string },
): Promise<WriteOutcome<Owner>> {
  const db = opts?.db ?? defaultDb;
  const data = pick(body, OWNER_FIELDS);
  if ("appendNote" in body) {
    if (Object.keys(body).length !== 1) return fail(400, "Spara anteckningen separat");
    const note = typeof body.appendNote === "string" ? body.appendNote.trim() : "";
    if (!note) return fail(400, "Skriv en anteckning");
    // Lägg till i samma UPDATE så att två samtidiga anteckningar bevaras.
    data.notes = sql`coalesce(nullif(${owners.notes}, '') || char(10), '') || ${note}`;
  }
  if (data.followUpTime != null && (typeof data.followUpTime !== "string" || !CLOCK.test(data.followUpTime))) {
    return fail(400, "Ogiltigt klockslag");
  }
  if ("followUpDate" in data && !data.followUpDate) data.followUpTime = null;
  // name är NOT NULL — tillåt aldrig att tömma den (annars constraint-fel).
  if ("name" in data) {
    const nm = String(data.name ?? "").trim();
    if (nm) data.name = nm;
    else delete data.name;
  }
  if ("phone" in data) data.phone = normalizePhoneForStorage(data.phone as string | null);

  const values = { ...data, updatedAt: new Date().toISOString() };
  const writesDate = "followUpDate" in data;
  if (writesDate) await ensureLandlordReminderSchema(db);
  const [row] = writesDate ? await db.transaction(async (tx) => {
    const rows = await tx.update(owners).set(values).where(eq(owners.id, id)).returning();
    if (rows.length) await saveManualLandlordReminder(tx, "owner", id,
      typeof data.followUpDate === "string" ? data.followUpDate : null, opts?.manualFollowUpActor);
    return rows;
  }) : await db.update(owners).set(values).where(eq(owners.id, id)).returning();
  if (!row) return fail(404, "Not found");

  const indexOwner = opts?.indexOwner ?? defaultIndexOwner;
  const indexProperty = opts?.indexProperty ?? defaultIndexProperty;
  await Promise.all([
    indexOwner(id).catch((e) => console.error("search-index owner:", e)),
    opts?.reindexProperties === false
      ? Promise.resolve()
      : reindexLinkedProperties(id, async (pid) => { await indexProperty(pid); }).catch((e) => console.error("search-index owner properties:", e)),
  ]);
  return { ok: true, row };
}

// ── Förfrågningar ───────────────────────────────────────────────────────────

// Fält en ny förfrågan får sättas med. Server-ägda kolumner (id, requestNumber,
// statusChangedAt, gclid/gads-attribution) sätts aldrig av anroparen.
export const REQUEST_CREATE_FIELDS = [
  "companyId", "contactId", "city", "postalCode", "street", "addressQuery", "status", "persons",
  "accommodationFrom", "accommodationTo", "bedroomsFrom", "bedroomsTo", "bedsFrom", "bedsTo",
  "startDate", "endDate", "endDateOngoing", "projectDurationMonths", "budgetMax",
  "accommodationType", "parkingRequired", "kitchenRequired", "laundryRequired",
  "furnishedRequired", "garageRequired", "monthlyValue", "billingProjectId", "notes",
] as const;

export async function createRequest(
  body: Record<string, unknown>,
  opts?: { db?: DB; indexRequest?: Index; trustedBody?: boolean },
): Promise<WriteOutcome<Request>> {
  const db = opts?.db ?? defaultDb;
  const input = opts?.trustedBody ? { ...body } : pick(body, REQUEST_CREATE_FIELDS);
  const companyId = typeof input.companyId === "string" ? input.companyId : "";
  if (!companyId) return fail(400, "companyId required");
  const [company] = await db.select({ id: companies.id }).from(companies).where(eq(companies.id, companyId));
  if (!company) return fail(404, `not found: company ${companyId}`);
  if (!opts?.trustedBody && typeof input.contactId === "string" && input.contactId) {
    const [contact] = await db
      .select({ id: contacts.id })
      .from(contacts)
      .where(and(eq(contacts.id, input.contactId), eq(contacts.companyId, companyId)));
    if (!contact) return fail(404, `not found: contact ${input.contactId} på kunden`);
  }

  const id = nanoid();
  const now = new Date().toISOString();
  // Löpnummer i en transaktion. Server-genererade fält sätts EFTER spreaden så att
  // anroparen inte kan skriva över dem.
  const row = await db.transaction(async (tx) => {
    const existing = await tx.select({ requestNumber: requests.requestNumber }).from(requests);
    const requestNumber = existing.reduce((max, r) => Math.max(max, r.requestNumber ?? 0), 0) + 1;
    const [created] = await tx
      .insert(requests)
      .values({
        ...input,
        companyId,
        id,
        requestNumber,
        statusChangedAt: now,
        billingProjectId: (input.billingProjectId as string | undefined) ?? String(requestNumber),
      } as typeof requests.$inferInsert)
      .returning();
    return created;
  });
  await (opts?.indexRequest ?? defaultIndexRequest)(id).catch((e) => console.error("search-index request:", e));
  return { ok: true, row };
}

// ── Matchningar (förslag) ───────────────────────────────────────────────────

export async function createMatch(
  body: { requestId?: unknown; propertyId?: unknown; status?: unknown; matchScore?: unknown; notes?: unknown },
  opts?: { db?: DB; checkExists?: boolean },
): Promise<WriteOutcome<Match>> {
  const db = opts?.db ?? defaultDb;
  const requestId = typeof body.requestId === "string" ? body.requestId : "";
  const propertyId = typeof body.propertyId === "string" ? body.propertyId : "";
  if (!requestId || !propertyId) return fail(400, "requestId and propertyId required");
  if (opts?.checkExists !== false) {
    const [req] = await db.select({ id: requests.id }).from(requests).where(eq(requests.id, requestId));
    if (!req) return fail(404, `not found: request ${requestId}`);
    const [prop] = await db.select({ id: properties.id }).from(properties).where(eq(properties.id, propertyId));
    if (!prop) return fail(404, `not found: property ${propertyId}`);
  }
  // Samma bostad föreslås aldrig två gånger på samma förfrågan.
  const dupe = await db
    .select({ id: matches.id })
    .from(matches)
    .where(and(eq(matches.requestId, requestId), eq(matches.propertyId, propertyId)));
  if (dupe.length) return fail(409, "Already suggested", { id: dupe[0].id });

  const [row] = await db
    .insert(matches)
    .values({
      id: nanoid(),
      requestId,
      propertyId,
      status: typeof body.status === "string" ? body.status : "suggested",
      matchScore: typeof body.matchScore === "number" ? body.matchScore : null,
      notes: typeof body.notes === "string" ? body.notes : null,
    })
    .returning();
  return { ok: true, row };
}
