import { sql } from "drizzle-orm";
import { afterEach, beforeEach, expect, it } from "vitest";
import { linkMessengerThread, logMessengerMessage } from "./messenger";
import { getReviewContacts, reviewEmails } from "./move-in-review-contacts";
import { setOutboxChannel } from "./reply-engine/store";
import { companies, contacts, emails, inboxMessages, landlordSmsReceipts, outboxMessages, owners, requestQualifications, requests } from "./schema";
import { createTestDb, type TestDB } from "./test-db";

let db: TestDB;
let cleanup: () => void;
const at = (minute: number) => new Date(Date.UTC(2026, 11, 14, 8, minute)).toISOString();
const phone = "+46701234567";
const message = { contactId: "a", companyId: "c", fromPhone: phone, body: "Hej" };
const mail = { companyId: "c", contactId: "a", direction: "in", fromEmail: "Anna <anna@kund.se>",
  toEmail: "kajsa@stayonsite.se", subject: "Inflyttning", body: "Hej!" };

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb("review-contacts"));
  await db.insert(companies).values([{ id: "c", name: "Kund AB", languages: ["de", "en"] }, { id: "other", name: "Annat AB" }]);
  await db.insert(contacts).values([
    { id: "a", companyId: "c", name: "Anna", phone: "070-123 45 67", email: "info@kund.se; Anna@kund.se" },
    { id: "b", companyId: "c", name: "Bo", email: "bo@kund.se", isPrimary: true },
    { id: "z", companyId: "other", name: "Zara" },
  ]);
  await db.insert(requests).values([
    { id: "r", companyId: "c", contactId: "a" }, { id: "other", companyId: "c", contactId: "a" },
    { id: "broken", companyId: "other", contactId: "b" },
  ]);
});
afterEach(() => cleanup());

it("visar bara företagets kontakter och prioriterar uppdragets språk", async () => {
  expect(await getReviewContacts("missing", db)).toBeNull();
  expect(await getReviewContacts("broken", db)).toMatchObject({ language: "sv", requestContactId: null, contacts: [{ id: "z" }] });
  expect(await getReviewContacts("r", db)).toMatchObject({ companyId: "c", requestContactId: "a", language: "en", contacts: [
    { id: "b", email: "bo@kund.se", phone: null, lastChannel: null },
    { id: "a", email: "info@kund.se", emails: ["info@kund.se", "anna@kund.se"], phone, lastChannel: null, lastAt: null },
  ] });
  await db.insert(requestQualifications).values({ requestId: "r", companyId: "c", subject: "Test", locale: "pl" });
  expect((await getReviewContacts("r", db))?.language).toBe("pl");
  expect(reviewEmails("text a@kund.se ; A@kund.se, kajsa@stayonsite.se")).toEqual(["a@kund.se"]);
});

it("väljer senaste adress och kanal för just den personen och hoppar över felaktiga kopplingar", async () => {
  await db.insert(owners).values({ id: "o", name: "Uthyrare" });
  await db.insert(emails).values([
    { ...mail, id: "correct", requestId: "r", sentAt: at(2) },
    { ...mail, id: "unrelated", requestId: "other", sentAt: at(3) },
    { ...mail, id: "owner", ownerId: "o", sentAt: at(4) },
    { ...mail, id: "wrong", fromEmail: "bo@kund.se", sentAt: at(5) },
    { ...mail, id: "wrong-co", companyId: "other", sentAt: at(6) },
    { ...mail, id: "colleague", direction: "out", contactId: "b", fromEmail: mail.toEmail, toEmail: "Bo <bo@kund.se>", sentAt: at(7) },
  ]);
  await db.insert(inboxMessages).values([
    { ...message, id: "old", guid: "1", sentAt: at(1) },
    { ...message, id: "other", guid: "2", fromPhone: "+46711111111", sentAt: at(8) },
  ]);
  await db.insert(outboxMessages).values({ id: "queued", contactId: "a", toPhone: phone, body: "Hej", status: "queued", createdAt: at(9) });
  expect((await getReviewContacts("r", db))?.contacts).toMatchObject([
    { id: "b", lastChannel: "email", lastAt: at(7) },
    { id: "a", lastChannel: "email", lastAt: at(2), email: "anna@kund.se" },
  ]);
  await db.insert(inboxMessages).values({ ...message, id: "latest", guid: "3", service: "WhatsApp", sentAt: at(10) });
  expect((await getReviewContacts("r", db))?.contacts[1]).toMatchObject({ lastChannel: "whatsapp", lastAt: at(10), email: "anna@kund.se" });
});

it("skiljer skickade sms från WhatsApp och föreslår inte delade nummer", async () => {
  await db.insert(outboxMessages).values({ id: "sent", contactId: "a", toPhone: phone, body: "Hej", status: "sent", sentAt: at(1) });
  expect((await getReviewContacts("r", db))?.contacts[1].lastChannel).toBe("sms");
  await setOutboxChannel(db, "sent", "whatsapp");
  expect((await getReviewContacts("r", db))?.contacts[1].lastChannel).toBe("whatsapp");
  await db.run(sql`UPDATE crm_outbox_channels SET channel = 'unknown' WHERE outbox_id = 'sent'`);
  expect((await getReviewContacts("r", db))?.contacts[1].lastChannel).toBeNull();
  await db.insert(inboxMessages).values({ ...message, id: "in", guid: "in", sentAt: at(2) });
  await db.insert(owners).values({ id: "o", name: "Uthyrare", phone: "+46 70 123 45 67" });
  expect((await getReviewContacts("r", db))?.contacts[1]).toMatchObject({ phone, lastChannel: null, lastAt: null });
});

it("matchar uppdragsmejl utan kontakt enbart vid entydig adress och hoppar över grupper och okända tjänster", async () => {
  const unlinked = { ...mail, contactId: null, requestId: "r", direction: "out", fromEmail: mail.toEmail };
  await db.insert(emails).values([
    { ...unlinked, id: "linked", toEmail: "Anna <anna@kund.se>", sentAt: at(1) },
    { ...unlinked, id: "ambiguous", toEmail: "anna@kund.se, bo@kund.se", sentAt: at(2) },
    { ...unlinked, id: "no-case", requestId: null, toEmail: "anna@kund.se", sentAt: at(3) },
  ]);
  await db.insert(inboxMessages).values([
    { ...message, id: "group", guid: "grp", service: "SMS", sentAt: at(4) },
    { ...message, id: "other", guid: "other", service: "unknown", sentAt: at(5) },
  ]);
  await db.insert(landlordSmsReceipts).values({ guid: "grp", conversationKind: "group" });
  expect((await getReviewContacts("r", db))?.contacts).toMatchObject([
    { id: "b", lastChannel: null },
    { id: "a", lastChannel: "email", lastAt: at(1), email: "anna@kund.se" },
  ]);
});

it("återskapar bara giltiga Messenger-länkar med loggade meddelanden", async () => {
  const url = "https://www.facebook.com/messages/t/abc123";
  await linkMessengerThread({ url, contactId: "a" }, { db });
  expect((await getReviewContacts("r", db))?.contacts[1].messengerUrl).toBeNull();
  await logMessengerMessage({ url, eventKey: "event", text: "Hej", seenAt: at(1) }, { db });
  await db.run(sql`UPDATE crm_messenger_threads SET url = 'https://fel.example' WHERE thread_id = 'abc123'`);
  expect((await getReviewContacts("r", db))?.contacts[1]).toMatchObject({ lastChannel: "messenger", messengerUrl: url });
  await db.insert(inboxMessages).values({ ...message, id: "out", guid: "out", direction: "out", service: "iMessage", sentAt: at(2) });
  expect((await getReviewContacts("r", db))?.contacts[1]).toMatchObject({ lastChannel: "sms", messengerUrl: url, lastAt: at(2) });
});
