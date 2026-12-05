import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq, inArray, ne, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { listInbox } from "./inbox-list";
import { normalizePhoneE164 } from "./phone-links";
import { contentChanged } from "./property-content-policy";
import { applyPropertyUpdate, isHusProperty, type PropertyWriteDeps } from "./property-write";
import { landlordSmsReceipts, owners, properties, type Property } from "./schema";
import { changesFromSms, reviewedChange, smsFields, type SmsChange, type SmsPreview, type SourceSms } from "./sms-property-facts";
import { extractSmsPropertyFacts } from "./sms-property-model";

type Reader = Pick<typeof db, "select" | "all">;
const id = z.string().min(1).max(200);
export const previewRequest = z.object({ ownerId: id, phone: z.string().min(1).max(40), messageIds: z.array(id).min(1).max(200), propertyId: id }).strict();
export const approvalRequest = previewRequest.extend({
  propertyId: id, signature: z.string().regex(/^[0-9a-f]{64}$/),
  changes: z.array(reviewedChange).min(1).max(40), selected: z.array(z.enum(smsFields)).min(1).max(40),
}).strict();
type Scope = z.infer<typeof previewRequest>;
type Approval = z.infer<typeof approvalRequest>;
export class SmsUpdateError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const stale = () => new SmsUpdateError(409, "Sms-tråden eller bostaden har ändrats. Hämta ett nytt förslag.");

export async function readMessages(reader: Reader, { ownerId, phone, messageIds }: Scope): Promise<SourceSms[]> {
  const matches = await reader.select({ id: owners.id, phone: owners.phone }).from(owners)
    .where(or(eq(owners.id, ownerId), eq(owners.phone, phone)));
  const owner = matches.find((match) => match.id === ownerId);
  if (matches.length > 1) throw new SmsUpdateError(409, "Flera uthyrare har samma telefonnummer. Kontrollera vilket bostadskort som tillhör avsändaren.");
  if (!owner || !normalizePhoneE164(owner.phone) || normalizePhoneE164(owner.phone) !== normalizePhoneE164(phone)) {
    throw new SmsUpdateError(409, "Kontrollera telefonnumret på uthyrarkortet innan du uppdaterar bostaden.");
  }
  const rows = await listInbox({ db: reader, waitingSmsOnly: true, phone });
  if (!rows.length) throw new SmsUpdateError(409, "Det finns inga väntande sms i tråden.");
  if (rows.length !== messageIds.length || rows.some((r) => !messageIds.includes(r.id))) throw stale();
  if (rows.some((row) => row.ownerId !== ownerId)) {
    throw new SmsUpdateError(409, "Sms-tråden saknar en entydig koppling till uthyraren.");
  }
  const [group] = await reader.select({ guid: landlordSmsReceipts.guid }).from(landlordSmsReceipts)
    .where(and(inArray(landlordSmsReceipts.guid, rows.map((r) => r.guid)), ne(landlordSmsReceipts.conversationKind, "direct"))).limit(1);
  if (group) throw new SmsUpdateError(409, "Kontrollera avsändaren manuellt. Tråden innehåller sms med osäker avsändare.");
  return rows.map((r) => ({ id: r.id, sentAt: r.sentAt, body: r.body, question: r.repliedTo?.body ?? null }))
    .sort((a, b) => a.sentAt.localeCompare(b.sentAt) || a.id.localeCompare(b.id));
}

// Bind the reviewed values to the exact property and SMS, without persisting a draft or rerunning the model on approval.
function signed(data: unknown) {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET saknas.");
  return createHmac("sha256", secret).update(JSON.stringify(data)).digest("hex");
}

export function publicationSmsSignature(propertyId: string, messages: SourceSms[]) {
  return signed(["sms-publication-review-v1", propertyId, messages]);
}

function signature(property: Property, messages: SourceSms[], changes: SmsChange[], hus: boolean) {
  return signed([
    "sms-property-update-v1", property.id, property.ownerId, property.address, property.city,
    property.published, property.prospektPublished, hus, smsFields.map((f) => property[f]), messages,
    changes.map((c) => [c.field, c.before, c.after, c.messageId, c.quote]),
  ]);
}

export async function previewSmsUpdate(scope: Scope, reader: Reader = db, extract = extractSmsPropertyFacts): Promise<SmsPreview> {
  const [messages, rows] = await Promise.all([
    readMessages(reader, scope), reader.select().from(properties).where(eq(properties.ownerId, scope.ownerId)),
  ]);
  const choices = rows.map((p) => ({ id: p.id, label: [p.address, p.city].filter(Boolean).join(", ") || p.publicName || `Bostad ${p.id}` }));
  const property = rows.find((p) => p.id === scope.propertyId);
  if (!property) throw new SmsUpdateError(404, "Bostaden är inte längre kopplad till uthyraren.");
  const others = choices.filter((p) => p.id !== property.id).map((p) => p.label);
  let changes: SmsChange[];
  let objection: string | null;
  let consentMessageId: string | undefined;
  try {
    const result = await extract(property, messages, others);
    changes = changesFromSms(result.facts, messages, property);
    objection = result.objection?.quote ?? null;
    consentMessageId = result.consent?.messageId;
  } catch (error) {
    console.error("sms-property-update: extraction failed", error instanceof Error ? error.name : "error");
    throw new SmsUpdateError(503, "Förslaget kunde inte tas fram just nu. Försök igen.");
  }
  const hus = await isHusProperty(reader, property);
  const reviewFields = property.published || property.prospektPublished
    ? changes.filter((c) => contentChanged({ [c.field]: c.after })).map((c) => c.field) : [];
  return { changes, objection, consentMessageId, reviewFields, husReview: hus,
    publicationProof: objection ? undefined : publicationSmsSignature(property.id, messages), signature: signature(property, messages, changes, hus) };
}

export async function approveSmsUpdate(approval: Approval, deps: PropertyWriteDeps = {}) {
  const reader = deps.db ?? db;
  const [property] = await reader.select().from(properties).where(and(eq(properties.id, approval.propertyId), eq(properties.ownerId, approval.ownerId)));
  if (!property) throw stale();
  const selected = approval.changes.filter((c) => approval.selected.includes(c.field));
  if (!selected.length || selected.length !== approval.selected.length) throw new SmsUpdateError(400, "Välj uppgifter ur förslaget.");
  const patch = Object.fromEntries(selected.map((c) => [c.field, c.field === "notes"
    ? [property.notes, `SMS från uthyraren: ${c.quote}`].filter(Boolean).join("\n") : c.after]));
  // Check authenticity before passing ANY client values to the shared write path, then check freshness atomically.
  async function check(connection: Reader, current: Property) {
    const [messages, hus] = await Promise.all([readMessages(connection, approval), isHusProperty(connection, current)]);
    const expected = signature(current, messages, approval.changes, hus);
    if (!timingSafeEqual(Buffer.from(approval.signature, "hex"), Buffer.from(expected, "hex"))) throw stale();
  }
  await check(reader, property);
  const start = patch.moveInFrom ?? property.moveInFrom;
  const end = patch.availableTo ?? property.availableTo;
  if (start && end && start > end && ("moveInFrom" in patch || "availableTo" in patch)) {
    throw new SmsUpdateError(422, "Slutdatum ligger före inflyttningsdatum. Kontrollera vilka datum du har valt.");
  }
  const result = await applyPropertyUpdate(property.id, patch, { ...deps, manualPublication: true, verifyBeforeUpdate: check });
  if (result.ok === false) throw new SmsUpdateError(result.status, result.error);
  return { saved: selected.length };
}
