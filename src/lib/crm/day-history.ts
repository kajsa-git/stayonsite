import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import type * as schema from "./schema";
import { emails, inboxMessages, notes, outboxMessages, properties, propertyNotes, requests } from "./schema";
import { parseWebRequestNote } from "./request-notes";
import { crmTimestamp } from "./date";
import { newestNotesFirst } from "./note-order";
import { directSmsCondition, smsReplyTarget, type SmsReplyTarget } from "./sms-reply-target";

export type HistoryEntry = { at: string; label: string; text: string; direction?: string; shared?: boolean; smsReply?: SmsReplyTarget };
export type HistoryTarget = "company" | "request" | "property" | "owner";

export async function dayHistory(db: LibSQLDatabase<typeof schema>, kind: HistoryTarget, id: string) {
  let companyId = kind === "company" ? id : null;
  let ownerId = kind === "owner" ? id : null;
  let contactId: string | null = null;
  const entries: HistoryEntry[] = [];
  if (kind === "request") {
    const [r] = await db.select({ companyId: requests.companyId, contactId: requests.contactId,
      at: requests.createdAt, text: requests.notes }).from(requests).where(eq(requests.id, id));
    if (!r) return [];
    companyId = r.companyId;
    contactId = r.contactId;
    const brief = parseWebRequestNote(r.text);
    const text = brief ? brief.message || brief.remainingNote : r.text;
    if (text) entries.push({ at: r.at, label: "Förfrågan", text });
  }
  if (kind === "property") {
    const [p] = await db.select({ ownerId: properties.ownerId }).from(properties).where(eq(properties.id, id));
    if (!p) return [];
    ownerId = p.ownerId;
  }
  const company = kind === "company";
  const request = kind === "request";
  const mailWhere = request ? or(eq(emails.requestId, id), contactId && and(isNull(emails.requestId),
    eq(emails.companyId, companyId), eq(emails.contactId, contactId)))
    : company ? eq(emails.companyId, companyId) : ownerId && eq(emails.ownerId, ownerId);
  const phoneWhere = request ? contactId && and(eq(inboxMessages.companyId, companyId), eq(inboxMessages.contactId, contactId))
    : company ? eq(inboxMessages.companyId, companyId) : ownerId && eq(inboxMessages.ownerId, ownerId);
  const sentWhere = contactId ? eq(outboxMessages.contactId, contactId) : ownerId && eq(outboxMessages.ownerId, ownerId);
  // Only snippets from the selected record, never another project's linked thread.
  const [mail, sms, sent, log] = await Promise.all([
    mailWhere ? db.select({ at: emails.sentAt, label: emails.subject, direction: emails.direction, requestId: emails.requestId,
      text: sql<string>`substr(${emails.body},1,650)` }).from(emails).where(mailWhere).orderBy(desc(emails.sentAt)).limit(5) : [],
    phoneWhere ? db.select({ at: inboxMessages.sentAt, label: inboxMessages.service, text: inboxMessages.body,
      id: inboxMessages.id, fromPhone: inboxMessages.fromPhone, ownerId: inboxMessages.ownerId,
      contactId: inboxMessages.contactId, directSms: directSmsCondition(),
      direction: inboxMessages.direction }).from(inboxMessages).where(phoneWhere).orderBy(desc(inboxMessages.sentAt)).limit(5) : [],
    sentWhere ? db.select({ at: outboxMessages.sentAt, text: outboxMessages.body }).from(outboxMessages)
      .where(and(sentWhere, eq(outboxMessages.status, "sent"))).orderBy(desc(outboxMessages.sentAt)).limit(5) : [],
    kind === "property" ? db.select({ at: propertyNotes.createdAt, label: propertyNotes.channel, text: propertyNotes.content })
      .from(propertyNotes).where(eq(propertyNotes.propertyId, id)).orderBy(newestNotesFirst(propertyNotes.createdAt)).limit(5) :
      companyId ? db.select({ at: notes.createdAt, label: notes.channel, text: notes.content }).from(notes)
        .where(eq(notes.companyId, companyId)).orderBy(newestNotesFirst(notes.createdAt)).limit(5) : [],
  ]);
  for (const m of mail) entries.push({ at: m.at, direction: m.direction, label: m.label || "Mejl", text: m.text.split(/\n(?:On .*wrote:|Den .*skrev|From:|Från:|>)/i)[0], shared: kind === "property" || (request && !m.requestId) });
  for (const m of sms) entries.push({ at: m.at, text: m.text, direction: m.direction, label: m.label || "SMS",
    shared: request || kind === "property", smsReply: smsReplyTarget(m) });
  for (const m of sent) if (m.at && !sms.some(s => s.direction === "out" && s.text === m.text && Math.abs(Date.parse(s.at) - Date.parse(m.at)) < 120000))
    entries.push({ ...m, direction: "out", label: "Meddelande", shared: request || kind === "property" });
  for (const m of log) entries.push({ ...m, shared: request });
  return entries.filter(e => e.at && e.text?.trim()).map(e => ({
    ...e, at: crmTimestamp(e.at),
    text: e.text.replace(/\s+/g, " ").trim().slice(0, 420), label: e.label?.slice(0, 100),
  })).sort((a,b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 5);
}
