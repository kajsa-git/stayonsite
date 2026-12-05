// Uppdatering av en matchning (förslag/erbjudande) med alla grindar och sidoeffekter:
// förmedlingsvillkoren före skick, sentAt-stämpeln som styr kundlänken, tillbakadragning,
// kundens återkomst efter skick och händelseloggen för villkor. Delas av
// PATCH /api/crm/matches/[id] och MCP-verktyget crm_update_match.
import { and, eq, isNull } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { nanoid } from "nanoid";
import { plusDaysStockholm } from "./date";
import { db as defaultDb } from "./db";
import type { WriteOutcome } from "./entity-write";
import { sanitizeKalkyl } from "./kalkyl";
import { loadMediationAcceptance as defaultLoadAcceptance } from "./mediation-acceptance";
import * as schema from "./schema";
import { companies, matches, matchEvents, properties, requests, type Match } from "./schema";

type DB = LibSQLDatabase<typeof schema>;

export const MATCH_STATUSES = ["suggested", "sent", "accepted", "rejected"] as const;
const OFFER_KEYS = ["offerRentOut", "offerStartDate", "offerEndDate", "offerOngoing", "offerNote"] as const;
const PROMISE_KEYS = ["promisedRentIn", "promisedStartDate", "promisedEndDate", "promisedConditions"] as const;

// Redigerbara fält — requestId/propertyId/id kan aldrig pekas om.
export const MATCH_FIELDS = [
  "status", "matchScore", "followUpDate", "followUpReason", "notes", "kalkyl",
  ...OFFER_KEYS,
  ...PROMISE_KEYS,
] as const;

const EXTERNAL_SEND_TRANSITIONS = {
  record: { from: "suggested", to: "sent", event: "offer_external_sent" },
  undo: { from: "sent", to: "suggested", event: "offer_external_unmarked" },
  restore: { from: "rejected", to: "sent", event: "offer_external_sent" },
} as const;
export type ExternalSendAction = keyof typeof EXTERNAL_SEND_TRANSITIONS;

const fail = (status: number, error: string) => ({ ok: false as const, status, error });

export interface MatchUpdateDeps {
  db?: DB;
  loadMediationAcceptance?: typeof defaultLoadAcceptance;
  now?: () => Date;
}

/** Ett erbjudande som skickats utanför CRM:et (t.ex. sms) loggas internt; sentAt rörs inte. */
export async function updateExternalSend(id: string, action: ExternalSendAction, deps?: MatchUpdateDeps): Promise<WriteOutcome<Match>> {
  const db = deps?.db ?? defaultDb;
  const { from, to, event } = EXTERNAL_SEND_TRANSITIONS[action];
  return db.transaction(async (tx) => {
    const [saved] = await tx.update(matches).set({ status: to })
      .where(and(eq(matches.id, id), eq(matches.status, from), isNull(matches.sentAt)))
      .returning();
    if (saved) {
      await tx.insert(matchEvents).values({
        id: nanoid(),
        matchId: id,
        requestId: saved.requestId,
        actor: "internal",
        type: event,
        createdAt: (deps?.now?.() ?? new Date()).toISOString(),
      });
      return { ok: true as const, row: saved };
    }
    const [current] = await tx.select().from(matches).where(eq(matches.id, id)).limit(1);
    if (!current) return fail(404, "Not found");
    if (current.status === to && current.sentAt == null) return { ok: true as const, row: current };
    return fail(409, "Förslagets status har ändrats. Ladda om och försök igen.");
  });
}

export async function applyMatchUpdate(id: string, body: Record<string, unknown>, deps?: MatchUpdateDeps): Promise<WriteOutcome<Match>> {
  const db = deps?.db ?? defaultDb;
  const now = () => (deps?.now?.() ?? new Date()).toISOString();

  if ("externalSend" in body) {
    const { externalSend } = body;
    if (externalSend !== "record" && externalSend !== "undo" && externalSend !== "restore") {
      return fail(400, "Invalid external send action");
    }
    return updateExternalSend(id, externalSend, deps);
  }

  if (body.status && !(MATCH_STATUSES as readonly unknown[]).includes(body.status)) return fail(400, "Invalid status");

  if (body.status === "sent") {
    const [current] = await db.select({
      requestId: matches.requestId, propertyId: matches.propertyId,
      sentAt: matches.sentAt, ownerId: properties.ownerId,
    }).from(matches).leftJoin(properties, eq(properties.id, matches.propertyId))
      .where(eq(matches.id, id)).limit(1);
    if (!current) return fail(404, "Not found");
    // Ett redan skickat erbjudande göms eller avbryts aldrig i efterhand.
    if (!current.sentAt) {
      const accepted = await (deps?.loadMediationAcceptance ?? defaultLoadAcceptance)({ matchId: id, ...current });
      if (!accepted) {
        return fail(409, "Uthyraren behöver godkänna förmedlingsvillkoren för den här förfrågan innan bostaden kan skickas till kunden.");
      }
    }
  }

  const data: Record<string, unknown> = {};
  for (const key of MATCH_FIELDS) if (key in body) data[key] = body[key];
  if ("kalkyl" in data) data.kalkyl = sanitizeKalkyl(data.kalkyl);
  // Löftesstämpeln sätts av servern när villkoren bekräftas — ett löfte kan aldrig backdateras.
  if (PROMISE_KEYS.some((k) => k in data)) data.promisedAt = now();
  if (body.status === "sent") data.sentAt = now();
  // status → suggested på ett skickat erbjudande = dra tillbaka: sentAt nollas så att
  // kortet försvinner från kundlänken. Villkoren behålls; draget loggas nedan.
  let withdrawnSentAt: string | null = null;
  if (body.status === "suggested") {
    const [current] = await db.select({ sentAt: matches.sentAt }).from(matches).where(eq(matches.id, id));
    if (current?.sentAt) {
      withdrawnSentAt = current.sentAt;
      data.sentAt = null;
    }
  }
  if (!Object.keys(data).length) return fail(400, "Inga fält att uppdatera");

  const [row] = await db.update(matches).set(data).where(eq(matches.id, id)).returning();
  if (!row) return fail(404, "Not found");

  // Skickat erbjudande → återkomst på KUNDEN om 3 dagar (Kajsas beslut 2026-07-13).
  // En redan inplanerad tidigare återkomst rörs inte.
  if (body.status === "sent") {
    try {
      const target = plusDaysStockholm(3);
      const [reqRow] = await db.select({ companyId: requests.companyId }).from(requests).where(eq(requests.id, row.requestId));
      if (reqRow) {
        const [comp] = await db.select({ followUpDate: companies.followUpDate }).from(companies).where(eq(companies.id, reqRow.companyId));
        if (!comp?.followUpDate || comp.followUpDate > target) {
          await db.update(companies)
            .set({ followUpDate: target, followUpReason: "Väntar svar på erbjudande" })
            .where(eq(companies.id, reqRow.companyId));
        }
      }
    } catch (e) {
      console.error("kund-återkomst vid skickat erbjudande:", e);
    }
  }

  // Varje omstämpling av villkor loggas med en kopia av värdena. Loggfel får inte
  // fälla skrivningen: villkoren är redan sparade.
  try {
    const events: (typeof matchEvents.$inferInsert)[] = [];
    const offer = { rentOut: row.offerRentOut, startDate: row.offerStartDate, endDate: row.offerEndDate, ongoing: row.offerOngoing, note: row.offerNote };
    if (OFFER_KEYS.some((k) => k in data)) {
      events.push({ id: nanoid(), matchId: id, requestId: row.requestId, actor: "internal", type: "offer_terms", data: offer });
    }
    if (withdrawnSentAt) {
      events.push({ id: nanoid(), matchId: id, requestId: row.requestId, actor: "internal", type: "offer_withdrawn", data: { sentAt: withdrawnSentAt, ...offer } });
    }
    if (PROMISE_KEYS.some((k) => k in data)) {
      events.push({
        id: nanoid(), matchId: id, requestId: row.requestId, actor: "internal", type: "promised_terms",
        data: { rentIn: row.promisedRentIn, startDate: row.promisedStartDate, endDate: row.promisedEndDate, conditions: row.promisedConditions },
      });
    }
    if (events.length) await db.insert(matchEvents).values(events);
  } catch (e) {
    console.error("match-event log:", e);
  }

  return { ok: true, row };
}
