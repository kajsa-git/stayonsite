import { eq, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inboxMessages, landlordSmsReceipts, outboxMessages } from "./schema";
import { createTestDb, type TestDB } from "./test-db";

const state = vi.hoisted(() => ({ db: null as unknown as TestDB, approved: true }));
vi.mock("./db", () => ({ get db() { return state.db; } }));
vi.mock("./auth", () => ({ requireApprovedSession: async () => state.approved ? { user: { id: "test" } } : null }));
import { GET, POST } from "../../../app/api/crm/messages/route";

const phone = "+46701111111";
const incoming = { id: "in", guid: "guid", fromPhone: phone, body: "Hej", sentAt: "2026-10-28T08:00:00Z", isRead: false };
let cleanup: () => void;
beforeEach(async () => {
  state.approved = true;
  ({ db: state.db, cleanup } = await createTestDb("reply-route"));
  await state.db.insert(inboxMessages).values(incoming);
});
afterEach(() => cleanup());

function request(body: object) {
  return new NextRequest("http://localhost/api/crm/messages", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}
function get(query = "thread=1&phone=0701111111") {
  return GET(new NextRequest(`http://localhost/api/crm/messages?${query}`));
}

describe("köa svar på inkommande SMS", () => {
  it("köar ett svar till rätt kontakt och lämnar inkorgen oläst tills agenten rapporterar", async () => {
    const response = await POST(request({ toPhone: "0701111111", body: "Tack!", replyToInboxIds: ["in"] }));
    expect(response.status).toBe(201);
    expect((await state.db.select().from(outboxMessages))[0]).toMatchObject({ status: "queued", replyToInboxIds: ["in"] });
    expect((await state.db.select().from(inboxMessages))[0].isRead).toBe(false);
  });

  it("nekar en koppling till fel telefonnummer", async () => {
    const response = await POST(request({ toPhone: "0702222222", body: "Tack!", replyToInboxIds: ["in"] }));
    expect(response.status).toBe(400);
    expect(await state.db.select().from(outboxMessages)).toHaveLength(0);
  });

  it("stoppar samma text i två öppna fönster även när bara ett av dem har valt ett SMS", async () => {
    const message = { toPhone: phone, body: "Hej!" };
    expect((await POST(request({ ...message, replyToInboxIds: ["in"] }))).status).toBe(201);
    expect((await POST(request(message))).status).toBe(409);
    expect((await POST(request({ ...message, draft: true }))).status).toBe(201);
    expect((await POST(request({ ...message, body: "Ett tillägg" }))).status).toBe(201);
  });

  it("kräver godkänd session både för att läsa tråden och för att svara", async () => {
    state.approved = false;
    expect((await get()).status).toBe(401);
    expect((await POST(request({ toPhone: phone, body: "Hej", replyToInboxIds: ["in"] }))).status).toBe(401);
    expect(await state.db.select().from(outboxMessages)).toHaveLength(0);
  });

  it("nekar utgående meddelanden, andra kanaler och osäkra grupptrådar även tillsammans med giltiga SMS", async () => {
    await state.db.insert(inboxMessages).values([
      { ...incoming, id: "out", guid: "out", direction: "out" },
      { ...incoming, id: "wa", guid: "wa", service: "WhatsApp" },
      { ...incoming, id: "group", guid: "group", service: "iMessage" },
    ]);
    await state.db.insert(landlordSmsReceipts).values({ guid: "group", conversationKind: "unknown" });
    for (const id of ["out", "wa", "group", "missing"]) {
      expect((await POST(request({ toPhone: phone, body: "Hej", replyToInboxIds: ["in", id] }))).status).toBe(400);
    }
    expect(await state.db.select().from(outboxMessages)).toHaveLength(0);
  });

  it("stoppar överlappande svar i kön och under utskick men tillåter ett nytt försök efter fel", async () => {
    await state.db.insert(inboxMessages).values({ ...incoming, id: "more", guid: "more", service: "RCS" });
    await state.db.insert(landlordSmsReceipts).values({ guid: "more", conversationKind: "direct" });
    const reply = (ids: string[]) => POST(request({ toPhone: phone, body: "Hej", replyToInboxIds: ids }));
    const first = await reply(["in"]);
    expect(first.status).toBe(201);
    expect((await reply(["more", "in"])).status).toBe(409);
    const { id } = await first.json();
    await state.db.update(outboxMessages).set({ status: "sending" }).where(eq(outboxMessages.id, id));
    expect((await reply(["in"])).status).toBe(409);
    expect((await reply(["more"])).status).toBe(201);
    await state.db.update(outboxMessages).set({ status: "failed" }).where(eq(outboxMessages.id, id));
    expect((await reply(["in"])).status).toBe(201);
    expect(await state.db.select().from(outboxMessages)).toHaveLength(3);
  });
});

describe("SMS-tråd", () => {
  it("kräver ett giltigt nummer och behåller den gamla utkorgsvyn utan thread", async () => {
    expect((await get("thread=1")).status).toBe(400);
    expect((await get("thread=1&phone=fel")).status).toBe(400);
    expect((await POST(request({ toPhone: phone, body: "Utkast", draft: true }))).status).toBe(201);
    expect(await (await get("phone=0701111111")).json()).toMatchObject([{ body: "Utkast", status: "draft" }]);
    expect(await (await get()).json()).toEqual({ messages: [expect.objectContaining({ inboxId: "in" })] });
  });

  it("visar bara enskilda SMS till valt nummer i tidsordning, med en rad per skickat svar och aktuell status", async () => {
    const other = "+46702222222";
    await state.db.insert(inboxMessages).values([
      { ...incoming, id: "other", guid: "other", fromPhone: other },
      { ...incoming, id: "wa", guid: "wa", service: "WhatsApp" },
      { ...incoming, id: "group", guid: "group", direction: "out" },
      { ...incoming, id: "groupIn", guid: "groupIn", service: "MMS" },
      { ...incoming, id: "mobile", guid: "mobile", direction: "out", body: "Från mobilen", sentAt: "2026-10-28T09:01:00+01:00" },
      { ...incoming, id: "mirror", guid: "mirror", direction: "out", body: "Svar", sentAt: "2026-10-28T08:02:01Z" },
    ]);
    await state.db.insert(landlordSmsReceipts).values([
      { guid: "group", conversationKind: "group" }, { guid: "groupIn", conversationKind: "unknown" },
      { guid: "mobile", conversationKind: "direct" },
    ]);
    await state.db.run(sql`CREATE TABLE crm_outbox_channels (outbox_id TEXT PRIMARY KEY, channel TEXT)`);
    await state.db.run(sql`INSERT INTO crm_outbox_channels VALUES ('wa-out','whatsapp')`);
    const sent = { toPhone: phone, status: "sent", sentAt: "2026-10-28T08:02:00Z" };
    await state.db.insert(outboxMessages).values([
      { ...sent, id: "reply", body: "Svar", deliveredAt: "2026-10-28T08:02:05Z", replyToInboxIds: ["in"] },
      { ...sent, id: "other", body: "Annat nummer", toPhone: other },
      { ...sent, id: "wa-out", body: "WhatsApp" },
      { ...sent, id: "cancelled", body: "Avbrutet", status: "cancelled" },
      { id: "queued", toPhone: phone, body: "Köat", status: "queued", createdAt: "2026-10-28 08:05:00" },
      { id: "sending", toPhone: phone, body: "Skickas", status: "sending", createdAt: "2026-10-28 08:04:00" },
      { id: "failed", toPhone: phone, body: "Fel", status: "failed", createdAt: "2026-10-28 08:03:00", error: "Fel vid utskick" },
    ]);
    expect(await (await get()).json()).toMatchObject({ messages: [
      { direction: "in", body: "Hej", status: null, inboxId: "in", at: "2026-10-28T08:00:00.000Z" },
      { direction: "out", body: "Från mobilen", status: null, at: "2026-10-28T08:01:00.000Z" },
      { direction: "out", body: "Svar", status: "delivered", replyToInboxIds: ["in"] },
      { direction: "out", body: "Fel", status: "failed", error: expect.stringContaining("Meddelanden") },
      { direction: "out", body: "Skickas", status: "sending" },
      { direction: "out", body: "Köat", status: "queued", at: "2026-10-28T08:05:00.000Z" },
    ] });
    expect((await state.db.select().from(inboxMessages).where(eq(inboxMessages.id, "in")))[0].isRead).toBe(false);
  });

  it("behåller ett sent leveransfel utan dubbla rader eller interna felmeddelanden", async () => {
    const sentAt = "2026-10-28T08:03:00Z";
    await state.db.insert(inboxMessages).values({ ...incoming, id: "mirror", guid: "mirror", direction: "out", body: "Svar", sentAt });
    await state.db.insert(outboxMessages).values({ id: "late", body: "Svar", toPhone: phone,
      status: "failed", error: "Privat AppleScript-fel", sentAt, replyToInboxIds: ["in"] });
    const { messages } = await (await get()).json();
    expect(messages).toHaveLength(2);
    expect(messages[1]).toMatchObject({ status: "failed", direction: "out", body: "Svar", replyToInboxIds: ["in"] });
    expect(messages[1].error).not.toContain("AppleScript");
  });

  it("begränsar den sammanslagna tråden till de senaste 50 meddelandena", async () => {
    await state.db.insert(inboxMessages).values(Array.from({ length: 51 }, (_, n) => ({
      ...incoming, id: `m${n}`, guid: `m${n}`, sentAt: new Date(Date.UTC(2026, 9, 28, 8, 1, n)).toISOString(),
    })));
    await state.db.insert(outboxMessages).values({ id: "last", body: "Nyast", toPhone: phone, createdAt: "2026-10-28 08:02:00" });
    const { messages } = await (await get()).json();
    expect(messages).toHaveLength(50);
    expect(messages[0].inboxId).toBe("m2");
    expect(messages[49].body).toBe("Nyast");
  });
});
