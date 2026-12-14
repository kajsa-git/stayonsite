import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { computeReplyInbox } from "./reply-inbox";
import { dayHistory } from "./day-history";
import { companies, contacts, emails, inboxMessages, landlordSmsReceipts, outboxMessages, requests } from "./schema";
import { LANDLORD_SMS_SOURCE } from "./landlord-sms-source";
import { createTestDb, type TestDB } from "./test-db";

const phone = "+46701234567";
const otherPhone = "+46709999999";
const at = (second: number) => new Date(Date.UTC(2026, 11, 5, 10, 0, second)).toISOString();
let db: TestDB;
let cleanup: () => void;

function message(id: string, second: number, extra: Partial<typeof inboxMessages.$inferInsert> = {}) {
  return { id, guid: id, fromPhone: phone, body: id, service: "SMS", sentAt: at(second), ...extra };
}
const waiting = async () => (await computeReplyInbox({ db })).groups.flatMap((g) => g.sms.map((s) => s.id));

beforeEach(async () => { ({ db, cleanup } = await createTestDb("crm-reply-inbox")); });
afterEach(() => cleanup());

describe("Att svara på", () => {
  it("svarar på ursprungsnumret i historiken och skiljer direkta sms från gruppmeddelanden", async () => {
    await db.insert(companies).values({ id: "co", name: "Test" });
    await db.insert(contacts).values({ id: "ct", companyId: "co", name: "Test", phone: otherPhone });
    const person = { companyId: "co", contactId: "ct" };
    await db.insert(inboxMessages).values([
      message("sms", 1, person), message("group", 2, person),
      message("wa", 3, { ...person, service: "WhatsApp" }),
      message("out", 4, { ...person, direction: "out", service: "WhatsApp" }),
    ]);
    await db.insert(landlordSmsReceipts).values({ guid: "group", conversationKind: "group" });
    const rows = await dayHistory(db, "company", "co");
    expect(rows.filter(row => row.smsReply).map(row => row.smsReply)).toEqual([
      { phone, replyToInboxIds: ["sms"], contactId: "ct" },
    ]);
    const { groups } = await computeReplyInbox({ db });
    expect(groups[0].sms.map(row => [row.id, row.directSms])).toEqual([["group", false], ["sms", true]]);
  });

  it("groups waiting SMS by reply number and counts open requests", async () => {
    await db.insert(companies).values({ id: "co", name: "Bygg AB" });
    await db.insert(contacts).values({ id: "ct", companyId: "co", name: "Anna" });
    await db.insert(requests).values([{ id: "open", companyId: "co", status: "matching" }, { id: "closed", companyId: "co", status: "lost" }]);
    const person = { companyId: "co", contactId: "ct" };
    await db.insert(inboxMessages).values([
      message("sms", 1, person), message("imessage", 3, { ...person, service: "iMessage" }),
      message("legacy", 2, { ...person, fromPhone: otherPhone, service: null }),
      message("whatsapp", 4, { service: "WhatsApp" }), message("done", 5, { isRead: true }),
    ]);
    await db.insert(emails).values({ id: "mail", direction: "in", subject: "Mail", body: "Mail", fromEmail: "a@example.org", toEmail: "b@example.org", isRead: false, sentAt: at(6) });
    const { groups } = await computeReplyInbox({ db });
    expect(groups.map((g) => [g.phone, g.preview, g.sms.map((s) => s.id)])).toEqual([
      [phone, "imessage", ["imessage", "sms"]], [otherPhone, "legacy", ["legacy"]],
    ]);
    expect(groups[0]).toMatchObject({ name: "Anna", context: "Bygg AB", openRequests: 1 });
  });

  it("resolves only preceding SMS at the number when a phone reply arrives, even out of order", async () => {
    await db.insert(inboxMessages).values([
      message("new", 3), message("my-reply", 2, { direction: "out", service: "iMessage" }),
      message("old", 1), message("other", 0, { fromPhone: otherPhone }),
      message("wa", 4, { direction: "out", service: "WhatsApp" }),
      message("group-reply", 5, { direction: "out" }),
    ]);
    await db.insert(landlordSmsReceipts).values({ guid: "group-reply", conversationKind: "unknown", attachmentCount: 0 });
    expect(await waiting()).toEqual(["new", "other"]);
  });

  it("also recognizes a sent manual CRM message without a linked reply ID", async () => {
    await db.insert(inboxMessages).values([message("old", 1), message("new", 4)]);
    await db.insert(outboxMessages).values({ id: "out", toPhone: phone, body: "Svar", status: "sent", source: "mcp", sentAt: at(2) });
    expect(await waiting()).toEqual(["new"]);
  });

  it("keeps queued, failed, automatic and explicitly scoped replies from hiding another incoming SMS", async () => {
    await db.insert(inboxMessages).values([message("waiting", 1)]);
    for (const [id, status, source, replyToInboxIds] of [
      ["pending", "queued", "crm", null], ["failed", "failed", "crm", ["waiting"]],
      ["auto", "sent", LANDLORD_SMS_SOURCE, ["waiting"]], ["specific", "sent", "crm", ["different"]],
    ] as const) {
      await db.insert(outboxMessages).values({ id, toPhone: phone, body: id, status, source, sentAt: at(3), replyToInboxIds: replyToInboxIds ? [...replyToInboxIds] : null });
      await db.insert(inboxMessages).values(message(`mirror-${id}`, 3, { direction: "out", body: id }));
    }
    await db.run(sql`CREATE TABLE crm_outbox_channels (outbox_id TEXT PRIMARY KEY, channel TEXT)`);
    await db.insert(outboxMessages).values({ id: "wa-out", toPhone: phone, body: "WhatsApp", status: "sent", sentAt: at(6) });
    await db.run(sql`INSERT INTO crm_outbox_channels VALUES ('wa-out','whatsapp')`);
    expect(await waiting()).toEqual(["waiting"]);
  });
});
