// Inkorgen: inkommande iMessage/SMS-svar som Mac-agenten läst in, berikade med
// namn på uthyrare/kontakt/företag + senaste skickade meddelandet per nummer
// ("vad svarar de på?"). Delas av /api/crm/inbox GET och MCP-verktyget crm_inbox.
import { and, desc, eq, getTableColumns, inArray, sql, type SQL } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { db as defaultDb } from "./db";
import * as schema from "./schema";
import { companies, contacts, inboxMessages, landlordSmsReceipts, outboxMessages, owners } from "./schema";
import { directSmsCondition, mobileService } from "./sms-reply-target";

type DB = Pick<LibSQLDatabase<typeof schema>, "select" | "all">;

export type InboxItem = typeof inboxMessages.$inferSelect & {
  directSms?: boolean;
  ownerName: string | null;
  contactName: string | null;
  companyName: string | null;
  repliedTo: { body: string; sentAt: string | null } | null;
  replyStatus: { status: string; body: string; error: string | null } | null;
};

export async function smsOutboxFilter(db: DB) {
  // Kanalregistret tillkom med svarsmotorn. Äldre databaser har bara SMS i utkorgen.
  const [table] = await db.all(sql`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'crm_outbox_channels'`);
  return table
    ? sql`NOT EXISTS (SELECT 1 FROM crm_outbox_channels c WHERE c.outbox_id = ${outboxMessages.id} AND c.channel <> 'sms')`
    : sql`1`;
}

function waitingSms(smsOutbox: SQL) {
  const phone = inboxMessages.fromPhone;
  const incomingAt = sql`julianday(${inboxMessages.sentAt})`;
  // Explicit CRM-svar har egna meddelande-id:n och kvitteras av reportMessageStatus.
  // Ett manuellt svar utan sådana id:n gäller tidigare SMS i samma telefontråd.
  // Räkna inte en importerad kopia av ett utskick som ett separat manuellt svar.
  const manualCrmReply = sql`EXISTS (
    SELECT 1 FROM ${outboxMessages} WHERE ${outboxMessages.toPhone} = ${phone}
      AND ${outboxMessages.status} = 'sent' AND ${outboxMessages.source} IN ('crm', 'mcp')
      AND ${outboxMessages.replyToInboxIds} IS NULL AND ${smsOutbox}
      AND julianday(${outboxMessages.sentAt}) > ${incomingAt}
  )`;
  const manualPhoneReply = sql`EXISTS (
    SELECT 1 FROM ${inboxMessages} o WHERE o.from_phone = ${phone} AND o.direction = 'out'
      AND ${mobileService(sql`o.service`)} AND julianday(o.sent_at) > ${incomingAt}
      AND NOT EXISTS (SELECT 1 FROM ${landlordSmsReceipts} r WHERE r.guid = o.guid AND r.conversation_kind <> 'direct')
      AND NOT EXISTS (
        SELECT 1 FROM ${outboxMessages} WHERE ${outboxMessages.toPhone} = o.from_phone AND ${smsOutbox}
          AND ${outboxMessages.status} IN ('sent', 'sending', 'failed', 'queued')
          AND abs(unixepoch(coalesce(${outboxMessages.sentAt}, ${outboxMessages.createdAt})) - unixepoch(o.sent_at)) <= 120
          AND trim(${outboxMessages.body}) = trim(o.body)
      )
  )`;
  return and(
    mobileService(sql`${inboxMessages.service}`),
    // Saknas kvitto är det äldre historik. Osäker grupptillhörighet kräver manuell hantering.
    sql`(EXISTS (SELECT 1 FROM ${landlordSmsReceipts} r WHERE r.guid = ${inboxMessages.guid} AND r.conversation_kind <> 'direct')
      OR (NOT ${manualCrmReply} AND NOT ${manualPhoneReply}))`,
  );
}

export async function listInbox(opts?: {
  unreadOnly?: boolean;
  waitingSmsOnly?: boolean;
  companyId?: string;
  phone?: string;
  limit?: number;
  db?: DB;
}): Promise<InboxItem[]> {
  const db = opts?.db ?? defaultDb;
  const smsOutbox = opts?.waitingSmsOnly ? await smsOutboxFilter(db) : undefined;
  const unreadOnly = opts?.unreadOnly || opts?.waitingSmsOnly;
  const limit = opts?.limit ?? (unreadOnly ? 200 : 100);

  const rows = await db.select({
    ...getTableColumns(inboxMessages),
    ...(opts?.waitingSmsOnly && { directSms: directSmsCondition() }),
  }).from(inboxMessages)
    .where(and(
      ...(unreadOnly ? [eq(inboxMessages.isRead, false), eq(inboxMessages.direction, "in")] : []),
      smsOutbox && waitingSms(smsOutbox),
      opts?.phone ? eq(inboxMessages.fromPhone, opts.phone) : undefined,
      ...(opts?.companyId ? [eq(inboxMessages.companyId, opts.companyId)] : []),
    ))
    .orderBy(desc(inboxMessages.sentAt)).limit(limit);
  if (rows.length === 0) return [];

  const ownerIds = [...new Set(rows.map((r) => r.ownerId).filter((v): v is string => !!v))];
  const contactIds = [...new Set(rows.map((r) => r.contactId).filter((v): v is string => !!v))];
  const companyIds = [...new Set(rows.map((r) => r.companyId).filter((v): v is string => !!v))];

  const phones = [...new Set(rows.map((r) => r.fromPhone))];
  const [ownerRows, contactRows, companyRows, sentRows, replyRows, deviceRows] = await Promise.all([
    ownerIds.length ? db.select({ id: owners.id, name: owners.name }).from(owners).where(inArray(owners.id, ownerIds)) : Promise.resolve([]),
    contactIds.length ? db.select({ id: contacts.id, name: contacts.name }).from(contacts).where(inArray(contacts.id, contactIds)) : Promise.resolve([]),
    companyIds.length ? db.select({ id: companies.id, name: companies.name }).from(companies).where(inArray(companies.id, companyIds)) : Promise.resolve([]),
    // Kontext: vad svarar de på? Senaste skickade utkorgs-meddelandet per nummer.
    db
      .select({ toPhone: outboxMessages.toPhone, body: outboxMessages.body, sentAt: outboxMessages.sentAt })
      .from(outboxMessages)
      .where(and(inArray(outboxMessages.toPhone, phones), eq(outboxMessages.status, "sent"), smsOutbox))
      .orderBy(desc(outboxMessages.sentAt)),
    db.select({ body: outboxMessages.body, status: outboxMessages.status, error: outboxMessages.error, replyToInboxIds: outboxMessages.replyToInboxIds })
      .from(outboxMessages).where(and(inArray(outboxMessages.toPhone, phones), sql`${outboxMessages.replyToInboxIds} IS NOT NULL`, smsOutbox)).orderBy(desc(outboxMessages.createdAt)),
    opts?.waitingSmsOnly ? db.select({ toPhone: inboxMessages.fromPhone, body: inboxMessages.body, sentAt: inboxMessages.sentAt })
      .from(inboxMessages).where(and(inArray(inboxMessages.fromPhone, phones), eq(inboxMessages.direction, "out"),
        mobileService(sql`${inboxMessages.service}`),
        sql`NOT EXISTS (SELECT 1 FROM ${landlordSmsReceipts} r WHERE r.guid = ${inboxMessages.guid} AND r.conversation_kind <> 'direct')`,
      )) : [],
  ]);
  const ownerName = new Map(ownerRows.map((r) => [r.id, r.name]));
  const contactName = new Map(contactRows.map((r) => [r.id, r.name]));
  const companyName = new Map(companyRows.map((r) => [r.id, r.name]));
  const sentByPhone = new Map<string, typeof sentRows>();
  for (const s of [...sentRows, ...deviceRows].sort((a, b) => Date.parse(b.sentAt ?? "") - Date.parse(a.sentAt ?? ""))) {
    const history = sentByPhone.get(s.toPhone) ?? [];
    history.push(s);
    sentByPhone.set(s.toPhone, history);
  }
  const replyByInboxId = new Map<string, { status: string; body: string; error: string | null }>();
  for (const reply of replyRows) for (const inboxId of reply.replyToInboxIds ?? []) {
    if (!replyByInboxId.has(inboxId)) replyByInboxId.set(inboxId, { status: reply.status, body: reply.body, error: reply.error });
  }

  function priorMessage(phone: string, receivedAt: string) {
    const prior = sentByPhone.get(phone)?.find((s) => s.sentAt && Date.parse(s.sentAt) < Date.parse(receivedAt));
    return prior ? { body: prior.body, sentAt: prior.sentAt } : null;
  }

  return rows.map((r) => ({
    ...r,
    ownerName: r.ownerId ? (ownerName.get(r.ownerId) ?? null) : null,
    contactName: r.contactId ? (contactName.get(r.contactId) ?? null) : null,
    companyName: r.companyId ? (companyName.get(r.companyId) ?? null) : null,
    repliedTo: priorMessage(r.fromPhone, r.sentAt),
    replyStatus: replyByInboxId.get(r.id) ?? null,
  }));
}
