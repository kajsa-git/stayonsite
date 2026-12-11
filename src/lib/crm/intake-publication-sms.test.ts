import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "../../../app/api/crm/messages/agent/route";
import { createTestDb, type TestDB } from "./test-db";
import { claimIntakePublicationSms, intakePublicationId } from "./intake-publication-sms";
import { applyPropertyUpdate } from "./property-write";
import { autoPublishReviewedProperty } from "./property-content-review";
import { propertyContentHash } from "./property-content-policy";
import { emails, inboxMessages, outboxMessages, owners, properties, propertyImages, propertyIntakeNotifications } from "./schema";

const state = vi.hoisted(() => ({ db: null as unknown as TestDB }));
vi.mock("./db", () => ({ get db() { return state.db; } }));
vi.mock("./search-index", () => ({ indexProperty: vi.fn(async () => {}), indexOwner: vi.fn(async () => {}) }));
vi.mock("./schedule-property-review", () => ({ schedulePropertyReview: vi.fn() }));

const phone = "+46701234567";
const slug = "hus-i-valbo";
const url = "www.stayonsite.se/boenden/" + slug;
let cleanup: () => void;

beforeEach(async () => {
  ({ db: state.db, cleanup } = await createTestDb("intake-publication"));
  vi.stubEnv("CRM_AGENT_TOKEN", "test-token");
  await state.db.insert(owners).values({ id: "owner", name: "Anna Andersson", email: "anna@example.test", phone });
  const [p] = await state.db.insert(properties).values({ id: "property", slug, ownerId: "owner", publishConsentAt: "2026-12-11",
    city: "Valbo", postalCode: "818 92", beds: 4, publicName: "Hus i Valbo", publicDescription: "Möblerat hus i Valbo med fyra bäddar och eget kök. Det finns tvättmaskin i huset och parkering vid entrén.", contentReviewStatus: "approved" }).returning();
  const picture = { id: "image", propertyId: p.id, key: "image.jpg" };
  await state.db.insert(propertyImages).values(picture);
  await state.db.update(properties).set({ contentReviewHash: propertyContentHash(p, [picture]) }).where(eq(properties.id, p.id));
  await state.db.insert(propertyIntakeNotifications).values({ propertyId: p.id, ownerPhone: "070-123 45 67", createdAt: "2026-12-11", lastActivityAt: "2026-12-11" });
});
afterEach(() => { cleanup(); vi.unstubAllEnvs(); });

const change = (patch: Record<string, unknown>) => applyPropertyUpdate("property", patch);
async function poll(query = "") {
  const response = await GET(new NextRequest("https://example.test/api/crm/messages/agent" + query, { headers: { authorization: "Bearer test-token" } }));
  expect(response.status).toBe(200);
  return await response.json() as { id: string; toPhone: string; body: string }[];
}

it.each(["manual", "auto"])("claims one SMS with the current public URL after %s publication", async (mode) => {
  if (mode === "auto") await autoPublishReviewedProperty("property");
  else expect((await change({ published: true })).ok).toBe(true);
  await autoPublishReviewedProperty("property");
  expect(await poll("?channel=whatsapp")).toEqual([]);
  const [sms] = await poll();
  expect(sms).toMatchObject({ id: intakePublicationId("property"), toPhone: phone, status: "sending" });
  expect(sms.body).toContain("Hej Anna!");
  expect(sms.body).toContain(url);
  expect(sms.body).toContain("svara här om du vill ändra något");
  expect(sms.body).toContain("när vi får en förfrågan som passar din bostad");
  await change({ published: false });
  await change({ published: true });
  await state.db.update(outboxMessages).set({ createdAt: "2020-01-01" });
  expect(await poll()).toEqual([]);
  expect(await state.db.select().from(outboxMessages)).toHaveLength(1);
});

it("waits for consent, website publication, and approval of the exact images", async () => {
  await change({ prospektPublished: true });
  expect(await poll()).toEqual([]);
  await change({ published: true });
  await state.db.update(properties).set({ publishConsentAt: null });
  expect(await poll()).toEqual([]);
  await state.db.update(properties).set({ publishConsentAt: "2026-12-11", published: false });
  expect(await poll()).toEqual([]);
  await state.db.update(properties).set({ published: true });
  await state.db.update(propertyImages).set({ key: "replacement.jpg" });
  expect(await poll()).toEqual([]);
  await state.db.update(propertyImages).set({ key: "image.jpg" });
  expect(await poll()).toHaveLength(1);
});

it.each(["outbox", "phone", "mail"])("suppresses a link previously sent to this landlord through %s", async (channel) => {
  const body = "Länk: https://stayonsite.se/boenden/property?visning=1";
  if (channel === "outbox") await state.db.insert(outboxMessages).values({ id: "old", toPhone: phone, body, status: "sent" });
  if (channel === "phone") await state.db.insert(inboxMessages).values({ id: "sms", guid: "sms", direction: "out", body, fromPhone: phone, sentAt: "2026-12-11" });
  if (channel === "mail") await state.db.insert(emails).values({ id: "mail", direction: "out", subject: "Huset", body: "", html: body, fromEmail: "kajsa@example.test", toEmail: "anna@example.test", sentAt: "2026-12-11" });
  await change({ published: true });
  expect(await poll()).toEqual([]);
  expect((await state.db.select().from(outboxMessages).where(eq(outboxMessages.id, intakePublicationId("property"))))[0].status).toBe("cancelled");
});

it("ignores another house and another recipient, and waits while a manual draft exists", async () => {
  await state.db.insert(outboxMessages).values([
    { id: "other-home", toPhone: phone, body: url + "-2", status: "sent" },
    { id: "other-person", toPhone: "+46709876543", body: url, status: "sent" },
    { id: "manual", toPhone: phone, body: url, status: "draft" },
  ]);
  await change({ published: true });
  expect(await poll()).toEqual([]);
  await state.db.update(outboxMessages).set({ status: "cancelled" }).where(eq(outboxMessages.id, "manual"));
  expect(await poll()).toHaveLength(1);
});

it("does not backfill public listings, message non-intake owners or send to an outdated number", async () => {
  await state.db.update(properties).set({ published: true });
  await autoPublishReviewedProperty("property");
  expect(await state.db.select().from(outboxMessages)).toHaveLength(0);
  await change({ published: false });
  await change({ published: true });
  await state.db.update(owners).set({ phone: "+46709876543" });
  expect(await claimIntakePublicationSms(state.db, 10)).toEqual([]);
  await state.db.delete(outboxMessages);
  await state.db.delete(propertyIntakeNotifications);
  await change({ published: false });
  await change({ published: true });
  expect(await state.db.select().from(outboxMessages)).toHaveLength(0);
});
