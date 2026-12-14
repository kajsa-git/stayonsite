import { eq, sql } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { deleteRequestDeep } from "./cascade-delete";
import { GmailAuthError } from "./gmail";
import { reportMessageStatus } from "./message-status";
import { MOVE_IN_REVIEW_KEY } from "./move-checklists";
import { hasReviewLink, reviewDraft, REVIEW_URL } from "./move-in-review";
import { reviewStatuses } from "./move-in-review-status";
import { applyRequestUpdate } from "./request-update";
import { companies, contacts, emails, moveInReviews, outboxMessages, requests } from "./schema";
import { sendMoveInReview } from "./send-move-in-review";
import { createTestDb, type TestDB } from "./test-db";

let db: TestDB;
let cleanup: () => void;
const checklist = ["contract", "keys", "cleaned", "condition_note", "customer_info"];
const base = { contactId: "anna", requestContactId: "anna", body: "Hej Anna!\n" + REVIEW_URL };
const sms = { ...base, channel: "sms", to: "+46701234567" };
const email = { ...base, channel: "email", to: "anna@example.org", subject: "Hur gick inflyttningen?" };
const send = vi.fn(async () => ({ messageId: "gmail", threadId: "thread" }));
const submit = (input: unknown, id = "r") => sendMoveInReview(db, id, "user", input, send);
const status = async () => (await reviewStatuses(db, ["r"])).get("r");
const finish = (id = "r") => applyRequestUpdate(id, { moveInDoneAt: "2026-12-14T12:00:00Z" }, {
  db, indexRequest: async () => {}, indexProperty: async () => {},
});

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb("review-send"));
  await db.insert(companies).values([{ id: "c", name: "Test AB" }, { id: "other", name: "Annan kund" }]);
  await db.insert(contacts).values([
    { id: "anna", companyId: "c", phone: "070-123 45 67", email: "info@example.org; Anna@Example.org" },
    { id: "other", companyId: "other", phone: sms.to, email: email.to },
  ]);
  const row = { companyId: "c", contactId: "anna", startDate: "2026-12-14", status: "won", moveInChecklist: checklist };
  await db.insert(requests).values([
    { ...row, id: "r", endDateOngoing: true }, { ...row, id: "r2", status: "invoiced" },
    { ...row, id: "done", moveInDoneAt: "2026-12-14" }, { ...row, id: "lost", status: "lost" },
    { ...row, id: "manual", moveInChecklist: [...checklist, MOVE_IN_REVIEW_KEY] },
  ]);
  send.mockClear();
});
afterEach(() => cleanup());

it("har en enda verifierad, fristående länk i varje språk och kanal", () => {
  for (const language of ["sv", "en", "pl"] as const) {
    for (const channel of ["sms", "email", "whatsapp", "messenger"] as const) {
      const { body, subject } = reviewDraft(null, language, channel);
      expect(hasReviewLink(body)).toBe(true);
      expect(body.split(REVIEW_URL)).toHaveLength(2);
      expect(body).not.toMatch(/null|undefined|\[/);
      expect(subject.length).toBeGreaterThan(0);
    }
  }
  expect(hasReviewLink(REVIEW_URL + "-fel")).toBe(false);
});

it("stoppar felaktiga mottagare, inaktuella uppdrag och ofullständiga texter innan utskick", async () => {
  for (const input of [
    { ...sms, contactId: "other" }, { ...sms, requestContactId: null }, { ...sms, to: "+46709999999" },
    { ...email, to: "okand@example.org" }, { ...email, to: "anna@example.org,info@example.org" },
    { ...email, subject: "" }, { ...email, subject: "Hej\r\nBcc: other@example.org" },
    { ...sms, body: "Saknar länk" }, { ...sms, body: "a".repeat(1600) + "\n" + REVIEW_URL },
    { ...sms, channel: "whatsapp" }, { ...sms, ownerId: "o" }, null,
  ]) expect((await submit(input)).ok).toBe(false);
  for (const id of ["done", "lost", "missing", "manual"]) expect((await submit(email, id)).ok).toBe(false);
  expect(send).not.toHaveBeenCalled();
  expect(await db.$count(outboxMessages)).toBe(0);
  expect(await db.$count(moveInReviews)).toBe(0);
  expect((await finish("manual")).ok).toBe(true);
});

it("köar bara ett sms, inväntar Macen och räknar bara rätt inflyttning", async () => {
  expect(await submit(sms)).toMatchObject({ ok: true, status: "queued" });
  expect(await submit(sms)).toMatchObject({ ok: false, status: 409 });
  expect(await submit(email)).toMatchObject({ ok: false, status: 409 });
  expect(send).not.toHaveBeenCalled();
  const rows = await db.select().from(outboxMessages);
  expect(rows).toMatchObject([{ source: "move_in_review:r", body: sms.body, contactId: "anna", ownerId: null, replyToInboxIds: null }]);
  expect(await status()).toMatchObject({ status: "queued", to: sms.to });
  expect((await finish()).ok).toBe(false);
  await reportMessageStatus(rows[0].id, { ok: true }, { db });
  expect(await status()).toMatchObject({ status: "sent", channel: "sms" });
  expect((await finish("r2")).ok).toBe(false);
  await reportMessageStatus(rows[0].id, { ok: false }, { db });
  expect((await finish()).ok).toBe(false);
  expect((await submit(sms)).ok).toBe(true);
  const [retry] = await db.select().from(outboxMessages).where(eq(outboxMessages.status, "queued"));
  await reportMessageStatus(retry.id, { ok: true }, { db });
  expect((await finish()).ok).toBe(true);
});

it("loggar bara ett bekräftat mejl och behåller den manuella klarmarkeringen", async () => {
  expect(await submit(email)).toMatchObject({ ok: true, status: "sent", logged: true });
  expect(send).toHaveBeenCalledWith("user", expect.objectContaining({ to: email.to, subject: email.subject, text: email.body }));
  expect(await db.select().from(emails)).toMatchObject([{ requestId: "r", contactId: "anna", companyId: "c",
    direction: "out", gmailMessageId: "gmail", gmailThreadId: "thread", body: email.body, toEmail: email.to }]);
  expect(await status()).toMatchObject({ status: "sent", channel: "email", to: email.to });
  expect((await submit(email)).ok).toBe(false);
  expect(send).toHaveBeenCalledOnce();
  const [request] = await db.select().from(requests).where(eq(requests.id, "r"));
  expect(request.moveInDoneAt).toBeNull();
  expect(request.moveInChecklist).toEqual(checklist);
  expect((await finish()).ok).toBe(true);
});

it("reserverar även under pågående Gmail-anrop och hanterar osäkert resultat separat", async () => {
  send.mockImplementationOnce(async () => {
    expect(await submit(sms)).toMatchObject({ ok: false, status: 409 });
    throw new Error("Nätverksavbrott");
  });
  expect(await submit(email)).toMatchObject({ ok: false, status: 502 });
  const uncertain = await status();
  expect(uncertain?.status).toBe("uncertain");
  expect((await finish()).ok).toBe(false);
  expect((await submit(email)).ok).toBe(false);
  expect((await submit({ ...email, retryOf: "fel" })).ok).toBe(false);
  expect((await submit({ ...email, retryOf: uncertain?.retryOf })).ok).toBe(true);
  expect(send).toHaveBeenCalledTimes(2);
});

it("tillåter nytt försök vid nekad inloggning och förhindrar dublett vid loggningsfel", async () => {
  send.mockRejectedValueOnce(new GmailAuthError("Logga in igen"));
  expect(await submit(email)).toMatchObject({ ok: false, status: 403 });
  expect(await status()).toMatchObject({ status: "failed" });
  expect(await db.$count(emails)).toBe(0);
  await db.run(sql`CREATE TRIGGER stop_log BEFORE INSERT ON crm_emails BEGIN SELECT RAISE(FAIL, 'test'); END`);
  expect(await submit(email)).toMatchObject({ ok: true, status: "sent", logged: false });
  expect((await submit(sms)).ok).toBe(false);
  expect((await finish()).ok).toBe(true);
});

it("klarar tidigare scheman och avbryter köade sms för borttagna uppdrag", async () => {
  await db.run(sql`DROP TABLE crm_move_in_reviews`);
  expect((await submit(sms)).ok).toBe(true);
  await db.transaction((tx) => deleteRequestDeep(tx, "r"));
  expect(await db.$count(moveInReviews)).toBe(0);
  expect(await db.select().from(outboxMessages)).toMatchObject([{ status: "cancelled" }]);
});
