import { createHash } from "node:crypto";
import { and, desc, eq, like } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { todayStockholm } from "./date";
import { HUS_PUBLICATION_SMS_SOURCE, husPublicationSmsId, husPublishedLinkSms } from "./hus-publication";
import { isCurrentContentApproved, propertyContentHash } from "./property-content-policy";
import { reviewPropertyContent } from "./property-content-review";
import { missingIntakeFacts } from "./property-intake-follow-up";
import { applyPropertyUpdate, type PropertyWriteDeps } from "./property-write";
import { validatePublicationSeo } from "./publication-seo";
import { hasWebsitePropertyStatus } from "./publication";
import { recordPublishConsent } from "./publish-consent";
import { outboxMessages, owners, properties, propertyImages, propertyIntakeNotifications, propertyNotes, type Property } from "./schema";
import { previewRequest, publicationSmsSignature, readMessages, SmsUpdateError } from "./sms-property-update";
import type { SourceSms } from "./sms-property-facts";

const scopeSchema = previewRequest;
export const publicationRequest = z.discriminatedUnion("action", [
  scopeSchema.extend({ action: z.literal("check") }), scopeSchema.extend({ action: z.literal("review") }),
  scopeSchema.extend({ action: z.literal("consent"), messageId: z.string().min(1), version: z.string().length(64), proof: z.string().length(64) }),
  scopeSchema.extend({ action: z.literal("publish"), version: z.string().length(64), proof: z.string().length(64) }),
]);
type Request = z.infer<typeof publicationRequest>;
type Reader = Pick<typeof db, "select" | "all">;

function consentVersion(property: Property, messages: SourceSms[]) {
  // A concurrent image review does not change the landlord's consent evidence.
  return createHash("sha256").update(JSON.stringify([property.id, property.ownerId, property.address, property.city,
    property.publishConsentAt, property.publishConsentSource, messages])).digest("hex");
}

async function assess(reader: Reader, p: Property, messages: SourceSms[]) {
  const [images, [notice], [webIntake]] = await Promise.all([
    reader.select({ id: propertyImages.id, key: propertyImages.key }).from(propertyImages).where(eq(propertyImages.propertyId, p.id)),
    reader.select({ status: outboxMessages.status, phone: outboxMessages.toPhone }).from(outboxMessages).where(and(eq(outboxMessages.id, husPublicationSmsId(p.id)), eq(outboxMessages.source, HUS_PUBLICATION_SMS_SOURCE))),
    reader.select({ id: propertyIntakeNotifications.propertyId }).from(propertyIntakeNotifications).where(eq(propertyIntakeNotifications.propertyId, p.id)),
  ]);
  const consent = !!p.publishConsentAt?.trim();
  const reviewed = isCurrentContentApproved(p, images);
  const blockers: string[] = [];
  if (!consent && !p.published) blockers.push(p.publishConsentSource === "withdrawn" ? "Uthyraren har återkallat sitt medgivande." : "Uthyrarens medgivande till webbpublicering saknas.");
  if (!images.length) blockers.push("Lägg till bilder av bostaden.");
  if (!p.city?.trim()) blockers.push("Ange bostadens ort.");
  if (!p.beds && !p.publicDescription?.trim()) blockers.push("Ange antal bäddar eller lägg till en beskrivning av bostaden.");
  if (!reviewed) {
    const reasons = p.contentReviewReport?.reasons ?? [];
    if (p.contentReviewStatus === "needs_review" && reasons.length) blockers.push(...reasons);
    else blockers.push(p.contentReviewStatus === "checking" ? "Kontrollen av text och bilder pågår."
      : p.contentReviewStatus === "retry" ? "Kontrollen av text och bilder behöver köras igen." : "Text och bilder behöver granskas.");
  } else {
    const seo = await validatePublicationSeo({ ...p, published: true }, reader);
    if (seo) blockers.push(seo);
  }
  if (!hasWebsitePropertyStatus(p.status, p.publishConsentAt)) blockers.push("Bostadens status eller medgivande behöver ses över.");
  const version = createHash("sha256").update(JSON.stringify([
    p.id, p.ownerId, p.updatedAt, p.publishConsentAt, p.publishConsentSource, p.published, propertyContentHash(p, images),
    p.status, p.slug, p.contentReviewStatus, p.contentReviewHash, notice, messages,
  ])).digest("hex");
  return { version, consentVersion: consentVersion(p, messages), blockers: [...new Set(blockers)], intake: missingIntakeFacts(p, true, todayStockholm()),
    consent, reviewed, reviewStatus: p.contentReviewStatus, imageCount: images.length, description: p.publicDescription,
    live: !!p.published && reviewed && hasWebsitePropertyStatus(p.status, p.publishConsentAt), slug: p.slug,
    websiteIntake: !!webIntake,
    publicationSms: !p.published && notice?.status === "pending_publication" ? { phone: notice.phone, body: husPublishedLinkSms(p.id) } : null };
}
export type SmsPublicationState = Awaited<ReturnType<typeof assess>>;

export async function smsPublication(input: Request, authorId: string, deps: PropertyWriteDeps = {}): Promise<SmsPublicationState> {
  const reader = deps.db ?? db;
  async function load() {
    const [p] = await reader.select().from(properties).where(and(eq(properties.id, input.propertyId), eq(properties.ownerId, input.ownerId)));
    if (!p) throw new SmsUpdateError(404, "Bostaden är inte längre kopplad till uthyraren.");
    const messages = await readMessages(reader, input);
    return { state: await assess(reader, p, messages), messages };
  }
  const { state, messages } = await load();
  if (input.action === "check") return state;
  if (input.action === "review") {
    await reviewPropertyContent(input.propertyId, { force: true, publish: false });
    return (await load()).state;
  }
  const changed = () => new SmsUpdateError(409, "Underlaget har ändrats. Hämta aktuell publiceringsstatus och granska igen.");
  if (publicationSmsSignature(input.propertyId, messages) !== input.proof) throw changed();
  if ((input.action === "consent" ? state.consentVersion : state.version) !== input.version) throw changed();
  if (input.action === "consent") {
    const sms = messages.find((m) => m.id === input.messageId);
    const [owner] = await reader.select().from(owners).where(eq(owners.id, input.ownerId));
    if (!sms || !owner || state.consent) throw changed();
    const [withdrawal] = await reader.select({ at: propertyNotes.createdAt }).from(propertyNotes)
      .where(and(eq(propertyNotes.propertyId, input.propertyId), eq(propertyNotes.source, "publication-consent"),
        like(propertyNotes.content, "Publiceringsmedgivande återkallat%"))).orderBy(desc(propertyNotes.createdAt)).limit(1);
    if (withdrawal?.at && Date.parse(sms.sentAt) <= Date.parse(withdrawal.at)) {
      throw new SmsUpdateError(422, "Det valda sms:et är äldre än återkallelsen. Välj ett senare medgivande.");
    }
    const recorded = await recordPublishConsent({ propertyIds: [input.propertyId], ownerId: owner.id, name: owner.contactPerson || owner.name,
      source: "sms", acceptedAt: sms.sentAt, authorId, autoPublishEnabled: false,
      evidence: [sms.question && `Föregående sms från StayOnSite: ${sms.question}`, `Uthyrarens sms (${sms.id}): ${sms.body}`].filter(Boolean).join("\n"),
    }, { db: reader, verifyBeforeGrant: async (tx) => {
      const [current] = await tx.select().from(properties).where(eq(properties.id, input.propertyId));
      if (!current || consentVersion(current, await readMessages(tx, input)) !== input.version) throw changed();
    } });
    if (!recorded.length) throw changed();
  } else {
    if (state.blockers.length) throw new SmsUpdateError(422, state.blockers.join(" "));
    if (state.live) return state;
    const result = await applyPropertyUpdate(input.propertyId, { published: true }, { ...deps, verifyBeforeUpdate: async (tx, current) => {
      const currentState = await assess(tx, current, await readMessages(tx, input));
      if (currentState.version !== input.version || currentState.blockers.length) throw changed();
    } });
    if (result.ok === false) throw new SmsUpdateError(result.status, result.error);
  }
  return (await load()).state;
}
