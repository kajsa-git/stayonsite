// Skapa och uppdatera bostäder (objekt) med alla grindar och sidoeffekter: postnummer,
// dubblettspärr, publiceringsmedgivande, HUS-granskning, SEO-kontroll, uthyrningskoll,
// SMS-länken vid HUS-publicering, sökindex och innehållsgranskning. Delas av
// /api/crm/properties(/[id]) och MCP-verktygen så att agenten följer samma regler.
import { and, eq, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { nanoid } from "nanoid";
import { db as defaultDb } from "./db";
import { HUS_PUBLICATION_SMS_SOURCE, husPublicationSmsId, husPublishedLinkSms } from "./hus-publication";
import { registerPublicationSms } from "./intake-publication-sms";
import { isValidPropertyStatus, normalizePropertyWriteBody } from "./owners";
import { contentChanged, isCurrentContentApproved } from "./property-content-policy";
import { startPropertyIntakeFollowUp } from "./property-intake-follow-up";
import { hasPropertyPostalCode, PROPERTY_POSTAL_REQUIRED_ERROR } from "./property-postal";
import { PropertyTranslationError } from "./property-translations";
import { hasWebsitePropertyStatus } from "./publication";
import { shouldValidatePublication, validatePublicationSeo } from "./publication-seo";
import { syncRentalReview } from "./rental-review";
import { schedulePropertyReview as defaultScheduleReview } from "./schedule-property-review";
import * as schema from "./schema";
import { outboxMessages, properties, propertyImages, type Property } from "./schema";
import { indexOwner as defaultIndexOwner, indexProperty as defaultIndexProperty } from "./search-index";
import type { WriteOutcome } from "./entity-write";

type DB = LibSQLDatabase<typeof schema>;

export interface PropertyWriteDeps {
  db?: DB;
  normalize?: typeof normalizePropertyWriteBody;
  indexProperty?: (id: string) => Promise<unknown>;
  indexOwner?: (id: string) => Promise<unknown>;
  scheduleReview?: (id: string) => void;
  validateSeo?: typeof validatePublicationSeo;
  manualPublication?: boolean;
  /** Check a human-reviewed snapshot inside the same transaction as the update. */
  verifyBeforeUpdate?: (tx: Pick<DB, "select" | "all">, current: Property) => Promise<void>;
}

// Fält agenten får skriva. Publicering (published/prospektPublished), medgivande och
// granskningsstatus är server- eller människoägda och går via egna grindar.
export const PROPERTY_AGENT_FIELDS = [
  "ownerId", "address", "postalCode", "city", "country", "squareMeters", "bedrooms", "beds", "bathrooms",
  "furnished", "kitchen", "garage", "broadband", "egetBoende", "washingMachines", "dryers", "dishwasher",
  "propertyType", "sharedLaundry", "smokeAlarm", "fireExtinguisher", "burglarAlarm", "fireplace",
  "parkingSpaces", "allIncluded", "excludedNote", "linensIncluded", "heatWaterIncluded", "specialNote",
  "rentalRight", "skick", "rentIn", "rentOut", "availability", "moveInFrom", "availableTo", "notes",
  "publicName", "publicDescription", "inclusions", "distances", "links", "status",
] as const;
export const PROPERTY_PUBLISH_FIELDS = ["published", "prospektPublished"] as const;

const fail = (status: number, error: string, existing?: unknown) =>
  ({ ok: false as const, status, error, ...(existing === undefined ? {} : { existing }) });

async function normalized(
  normalize: typeof normalizePropertyWriteBody,
  body: Record<string, unknown>,
  existing?: Property,
): Promise<{ values: Partial<Property> } | { error: ReturnType<typeof fail> }> {
  try {
    return { values: await normalize(body, existing) };
  } catch (error) {
    if (error instanceof PropertyTranslationError) return { error: fail(error.status, error.message) };
    throw error;
  }
}

export async function createProperty(body: Record<string, unknown>, deps?: PropertyWriteDeps): Promise<WriteOutcome<Property>> {
  const db = deps?.db ?? defaultDb;
  if (body.status != null && !isValidPropertyStatus(body.status)) return fail(400, "Invalid status");
  if (!hasPropertyPostalCode(body.postalCode)) return fail(400, PROPERTY_POSTAL_REQUIRED_ERROR);

  // Dubblettspärr: samma adress + ort (case-/whitespace-okänsligt) avvisas med 409 och
  // det befintliga objektet. forceDuplicate=true kör över.
  const dupAddress = String(body.address ?? "").trim().toLowerCase();
  if (dupAddress && body.forceDuplicate !== true) {
    const dupCity = String(body.city ?? "").trim().toLowerCase();
    const candidates = await db
      .select({ id: properties.id, address: properties.address, city: properties.city })
      .from(properties)
      .where(sql`lower(trim(${properties.address})) = ${dupAddress}`);
    const existing = candidates.find((c) => String(c.city ?? "").trim().toLowerCase() === dupCity);
    if (existing) {
      return fail(409, `Objektet verkar redan finnas: ${existing.address}${existing.city ? `, ${existing.city}` : ""}`, existing);
    }
  }
  if (body.published === true && !body.publishConsentAt) return fail(422, "Uthyrarens publiceringsmedgivande saknas.");

  const n = await normalized(deps?.normalize ?? normalizePropertyWriteBody, body);
  if ("error" in n) return n.error;
  const id = nanoid();
  const row = await db.transaction(async (tx) => {
    const [created] = await tx.insert(properties).values({ id, ...n.values } as typeof properties.$inferInsert).returning();
    await syncRentalReview(tx, null, created);
    await startPropertyIntakeFollowUp(tx, created.id, "stayonsite");
    return created;
  });
  await (deps?.indexProperty ?? defaultIndexProperty)(id).catch((e) => console.error("search-index property:", e));
  if (row.ownerId) await (deps?.indexOwner ?? defaultIndexOwner)(row.ownerId).catch((e) => console.error("search-index owner:", e));
  (deps?.scheduleReview ?? defaultScheduleReview)(id);
  return { ok: true, row };
}

export async function isHusProperty(db: Pick<DB, "select">, property: Property) {
  if (property.publishConsentSource === "hus" || (property.notes ?? "").includes("HUS webbpublicering (")) return true;
  const [message] = await db.select({ id: outboxMessages.id }).from(outboxMessages).where(and(
    eq(outboxMessages.id, husPublicationSmsId(property.id)), eq(outboxMessages.source, HUS_PUBLICATION_SMS_SOURCE),
  )).limit(1);
  return !!message;
}

export async function applyPropertyUpdate(
  id: string,
  body: Record<string, unknown>,
  deps?: PropertyWriteDeps,
): Promise<WriteOutcome<Property>> {
  const db = deps?.db ?? defaultDb;
  if (body.status != null && !isValidPropertyStatus(body.status)) return fail(400, "Invalid status");
  // Äldre objekt utan postnummer får fortfarande status-/snabbuppdateras, men ett
  // uttryckligt postnummerfält får aldrig tömmas.
  if (Object.prototype.hasOwnProperty.call(body, "postalCode") && !hasPropertyPostalCode(body.postalCode)) {
    return fail(400, PROPERTY_POSTAL_REQUIRED_ERROR);
  }
  const [existing] = await db.select().from(properties).where(eq(properties.id, id));
  if (!existing) return fail(404, "Not found");
  const husIntake = await isHusProperty(db, existing);
  const publishingHus = husIntake && body.published === true && !existing.published;
  const activatingHusProspect = husIntake && body.prospektPublished === true && !existing.prospektPublished;
  if (body.published === true && !existing.published && !existing.publishConsentAt) {
    return fail(422, "Uthyrarens publiceringsmedgivande saknas.");
  }
  if (activatingHusProspect && !existing.publishConsentAt) {
    return fail(422, "Uthyrarens publiceringsmedgivande saknas för bostaden.");
  }
  const n = await normalized(deps?.normalize ?? normalizePropertyWriteBody, body, existing);
  if ("error" in n) return n.error;
  const values = n.values;
  if (husIntake || (deps?.manualPublication && !existing.published)) values.autoPublishEnabled = false;
  else if ((body.published === false && existing.published) || (body.prospektPublished === false && existing.prospektPublished)) values.autoPublishEnabled = false;
  else if ((body.published === true && !existing.published) || (body.prospektPublished === true && !existing.prospektPublished)) values.autoPublishEnabled = true;
  const changed = contentChanged(body);
  if (publishingHus || activatingHusProspect) {
    const images = await db.select({ id: propertyImages.id, key: propertyImages.key }).from(propertyImages).where(eq(propertyImages.propertyId, id));
    if (changed || !isCurrentContentApproved(existing, images)) {
      return fail(422, "Granska uppgifterna och bilderna innan bostaden publiceras.");
    }
  }
  // En senare innehållsändring får inte tyst publicera om en HUS-bostad efter den
  // automatiska kontrollen: ändrad text och bilder behöver en ny granskning.
  if (husIntake && changed && (existing.published || existing.prospektPublished)) {
    values.published = false;
    values.prospektPublished = false;
  }
  if (changed) Object.assign(values, { contentReviewStatus: existing.contentReviewStatus === "checking" ? "checking" : "pending", contentReviewHash: null });
  const candidate = { ...existing, ...values };
  if (!changed && candidate.contentReviewStatus === "approved" && shouldValidatePublication(existing, body, candidate)) {
    const problem = await (deps?.validateSeo ?? validatePublicationSeo)(candidate);
    if (problem) return fail(422, problem);
  }
  let row: Property;
  try {
    row = await db.transaction(async (tx) => {
      // Läs statusen igen i transaktionen så samtidiga sparningar inte startar om kontrollen.
      const [before] = await tx.select().from(properties).where(eq(properties.id, id));
      if (!before) throw new Error("Bostaden finns inte kvar");
      await deps?.verifyBeforeUpdate?.(tx, before);
      if (publishingHus || activatingHusProspect) {
        const images = await tx.select({ id: propertyImages.id, key: propertyImages.key }).from(propertyImages).where(eq(propertyImages.propertyId, id));
        if (!before.publishConsentAt || !isCurrentContentApproved(before, images)) throw new Error("HUS_REVIEW_CHANGED");
      }
      const [saved] = await tx.update(properties)
        .set({ ...values, updatedAt: new Date().toISOString() })
        .where(eq(properties.id, id)).returning();
      await syncRentalReview(tx, before, saved);
      if (!husIntake && !before.published && saved.published) await registerPublicationSms(tx, saved);
      if (publishingHus && saved.published && saved.slug && saved.publishConsentAt && hasWebsitePropertyStatus(saved.status, saved.publishConsentAt)) {
        await tx.update(outboxMessages).set({ status: "queued", body: husPublishedLinkSms(id), createdAt: sql`datetime('now')` })
          .where(and(eq(outboxMessages.id, husPublicationSmsId(id)), eq(outboxMessages.source, HUS_PUBLICATION_SMS_SOURCE), eq(outboxMessages.status, "pending_publication")));
      }
      return saved;
    });
  } catch (error) {
    if (error instanceof Error && error.message === "HUS_REVIEW_CHANGED") {
      return fail(409, "Uppgifterna ändrades under granskningen. Kontrollera bostaden igen.");
    }
    throw error;
  }
  if (body.published === false || (husIntake && changed && existing.published)) {
    // Ett ännu inte hämtat meddelande får inte skicka en länk till en tillbakadragen annons.
    await db.update(outboxMessages).set({ status: "pending_publication", body: "Bostadslänken skickas när publiceringen är klar." })
      .where(and(
        eq(outboxMessages.id, husPublicationSmsId(id)),
        eq(outboxMessages.source, HUS_PUBLICATION_SMS_SOURCE),
        eq(outboxMessages.status, "queued"),
      ));
  }
  await (deps?.indexProperty ?? defaultIndexProperty)(id).catch((e) => console.error("search-index property:", e));
  if (row.ownerId) await (deps?.indexOwner ?? defaultIndexOwner)(row.ownerId).catch((e) => console.error("search-index owner:", e));
  if (changed || body.status === "available" || body.published === true || body.prospektPublished === true) {
    (deps?.scheduleReview ?? defaultScheduleReview)(id);
  }
  return { ok: true, row };
}
