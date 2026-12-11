import { and, asc, eq, inArray, ne, or, sql } from "drizzle-orm";
import type { DB } from "./mcp/shape";
import { normalizePhoneE164 } from "./phone-links";
import { isCurrentContentApproved } from "./property-content-policy";
import { emails, inboxMessages, outboxMessages, owners, properties, propertyImages, propertyIntakeNotifications, type Property } from "./schema";
import { intakePublishedLinkSms } from "./sms-templates";

export const INTAKE_PUBLICATION_SOURCE = "intake_publication";
const prefix = "intake-publication:";
export const intakePublicationId = (id: string) => prefix + id;
type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

// Called in the same transaction that first switches on website publication.
// Rechecking an already public listing must never start a historical mailing.
export async function registerPublicationSms(tx: Tx, property: Property) {
  if (!property.ownerId || !property.published || !property.publishConsentAt?.trim() || !property.slug) return;
  const [intake] = await tx.select({ phone: propertyIntakeNotifications.ownerPhone }).from(propertyIntakeNotifications)
    .where(eq(propertyIntakeNotifications.propertyId, property.id));
  const phone = normalizePhoneE164(intake?.phone);
  if (!phone) return;
  await tx.insert(outboxMessages).values({
    id: intakePublicationId(property.id), source: INTAKE_PUBLICATION_SOURCE, ownerId: property.ownerId,
    toPhone: phone, status: "pending_publication", body: "Inväntar publicering av granskad bostad.",
  }).onConflictDoNothing();
}

async function priorLinkStatus(tx: Tx, messageId: string, phone: string, email: string | null, slug: string, propertyId: string) {
  // Match a whole website URL. In particular, "-2" is a different home.
  const hasLink = (body: string) => [...body.matchAll(/\b(?:www\.)?stayonsite\.se\/boenden\/([\w-]+)/gi)]
    .some(([, key]) => key === slug || key === propertyId);
  const out = await tx.select({ body: outboxMessages.body, status: outboxMessages.status }).from(outboxMessages)
    .where(and(eq(outboxMessages.toPhone, phone), ne(outboxMessages.id, messageId),
      inArray(outboxMessages.status, ["draft", "queued", "sending", "sent"]), sql`instr(${outboxMessages.body}, '/boenden/') > 0`));
  if (out.some((m) => m.status === "sent" && hasLink(m.body))) return "sent";
  const history = await tx.select({ body: inboxMessages.body }).from(inboxMessages).where(and(
    eq(inboxMessages.fromPhone, phone), eq(inboxMessages.direction, "out"), sql`instr(${inboxMessages.body}, '/boenden/') > 0`));
  if (history.some((m) => hasLink(m.body))) return "sent";
  if (email) {
    const mail = await tx.select({ body: emails.body, html: emails.html }).from(emails).where(and(
      eq(emails.direction, "out"), sql`lower(${emails.toEmail}) = lower(${email})`,
      or(sql`instr(${emails.body}, '/boenden/') > 0`, sql`instr(${emails.html}, '/boenden/') > 0`)));
    if (mail.some((m) => hasLink(m.body) || hasLink(m.html ?? ""))) return "sent";
  }
  return out.some((m) => hasLink(m.body)) ? "waiting" : "none";
}

// The Mac agent takes the notice only when the exact listing is publicly
// readable. Read the current slug, image fingerprint and history under the
// same write lock as the claim. An uncertain handoff is never auto-replayed.
export async function claimIntakePublicationSms(db: DB, limit: number) {
  if (limit < 1) return [];
  const eligible = and(eq(outboxMessages.source, INTAKE_PUBLICATION_SOURCE),
    inArray(outboxMessages.status, ["pending_publication", "queued"]));
  const candidates = await db.select({ id: outboxMessages.id, propertyId: properties.id }).from(outboxMessages)
    .innerJoin(properties, sql`${properties.id} = substr(${outboxMessages.id}, ${prefix.length + 1})`)
    .where(and(eligible, eq(properties.published, true), eq(properties.contentReviewStatus, "approved"),
      sql`length(trim(${properties.publishConsentAt})) > 0`)).orderBy(asc(outboxMessages.createdAt));
  if (!candidates.length) return [];
  return db.transaction(async (tx) => {
    const claimed: (typeof outboxMessages.$inferSelect)[] = [];
    for (const candidate of candidates) {
      const [row] = await tx.select({ p: properties, owner: owners, target: outboxMessages.toPhone }).from(properties)
        .innerJoin(owners, eq(owners.id, properties.ownerId))
        .innerJoin(outboxMessages, and(eq(outboxMessages.id, candidate.id), eq(outboxMessages.ownerId, owners.id)))
        .where(and(eligible, eq(properties.id, candidate.propertyId)));
      if (!row) continue;
      const { p, owner, target } = row;
      if (!p.published || !p.slug || !p.publishConsentAt?.trim() || normalizePhoneE164(owner.phone) !== target) continue;
      const images = await tx.select({ id: propertyImages.id, key: propertyImages.key }).from(propertyImages).where(eq(propertyImages.propertyId, p.id));
      if (!images.length || !isCurrentContentApproved(p, images)) continue;
      const prior = await priorLinkStatus(tx, candidate.id, target, owner.email, p.slug, p.id);
      if (prior === "sent") {
        await tx.update(outboxMessages).set({ status: "cancelled", error: "Bostadslänken har redan skickats till uthyraren." })
          .where(eq(outboxMessages.id, candidate.id));
        continue;
      }
      if (prior === "waiting") continue;
      const name = owner.contactPerson || (owner.ownerType === "foretag" ? null : owner.name);
      const [sending] = await tx.update(outboxMessages).set({
        status: "sending", body: intakePublishedLinkSms(name, p.slug), createdAt: sql`datetime('now')`,
      }).where(and(eq(outboxMessages.id, candidate.id), eligible)).returning();
      if (sending) claimed.push(sending);
      if (claimed.length >= limit) break;
    }
    return claimed;
  });
}
