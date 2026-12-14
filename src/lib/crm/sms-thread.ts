import { and, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "./db";
import { smsOutboxFilter } from "./inbox-list";
import { inboxMessages, outboxMessages } from "./schema";
import { directSmsCondition } from "./sms-reply-target";
import { matchOutgoingSms } from "./sms-timeline";

export type SmsThreadMessage = {
  id: string;
  direction: "in" | "out";
  body: string;
  at: string;
  status: "queued" | "sending" | "sent" | "delivered" | "failed" | null;
  error: string | null;
  inboxId?: string;
  replyToInboxIds?: string[] | null;
};

const limit = 50;

// SQLite lagrar skapandetid i UTC med mellanslag, Macen rapporterar ISO.
function isoTime(time: SQL) {
  return sql<string>`coalesce(strftime('%Y-%m-%dT%H:%M:%fZ', ${time}), '1970-01-01T00:00:00.000Z')`;
}

export async function readSmsThread(phone: string): Promise<SmsThreadMessage[]> {
  const smsOnly = await smsOutboxFilter(db);
  const inboxAt = isoTime(sql`${inboxMessages.sentAt}`);
  const outboxAt = isoTime(sql`coalesce(${outboxMessages.sentAt}, ${outboxMessages.createdAt})`);
  const [inbox, outbox] = await Promise.all([
    db.select({ id: inboxMessages.id, direction: inboxMessages.direction, fromPhone: inboxMessages.fromPhone,
      body: inboxMessages.body, sentAt: inboxAt }).from(inboxMessages)
      .where(and(eq(inboxMessages.fromPhone, phone), directSmsCondition()))
      .orderBy(desc(inboxAt), desc(inboxMessages.id)).limit(limit),
    db.select({ id: outboxMessages.id, toPhone: outboxMessages.toPhone, body: outboxMessages.body,
      status: outboxMessages.status, sentAt: outboxMessages.sentAt, createdAt: outboxMessages.createdAt,
      deliveredAt: outboxMessages.deliveredAt, replyToInboxIds: outboxMessages.replyToInboxIds,
      at: outboxAt }).from(outboxMessages)
      .where(and(eq(outboxMessages.toPhone, phone), smsOnly,
        inArray(outboxMessages.status, ["queued", "sending", "sent", "failed"])))
      .orderBy(desc(outboxAt), desc(outboxMessages.id)).limit(limit),
  ]);

  // Behåll utkorgens id och leveransstatus när Macen läser tillbaka ett skickat svar.
  // Ett sent leveransfel ändrar status men har kvar den ursprungliga sändningstiden.
  const mirrored = matchOutgoingSms(inbox, outbox.map((row) =>
    row.status === "failed" && row.sentAt ? { ...row, status: "sent" } : row));
  const messages: SmsThreadMessage[] = [];
  for (const row of inbox) {
    if (mirrored.has(row.id)) continue;
    const common = { id: `inbox:${row.id}`, body: row.body, at: row.sentAt, error: null, status: null };
    if (row.direction === "in") messages.push({ ...common, direction: "in", inboxId: row.id });
    else messages.push({ ...common, direction: "out" });
  }
  for (const row of outbox) {
    messages.push({
      id: `outbox:${row.id}`, direction: "out", body: row.body, at: row.at,
      status: row.status === "sent" && row.deliveredAt ? "delivered" : row.status as SmsThreadMessage["status"],
      error: row.status === "failed" ? "Kontrollera meddelandet i Meddelanden på din Mac." : null,
      replyToInboxIds: row.replyToInboxIds,
    });
  }
  return messages.sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id)).slice(-limit);
}
