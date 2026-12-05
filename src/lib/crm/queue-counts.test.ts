import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { computeQueueCounts } from "./queue-counts";
import { dueLandlordReminders, ensureLandlordReminderSchema, saveManualLandlordReminder } from "./landlord-day-queue";
import { companies, inboxMessages, outboxMessages, ownerOutreach, owners, properties, requests } from "./schema";
import { createTestDb, type TestDB } from "./test-db";

let db: TestDB;
let cleanup: () => void;

const TODAY = "2026-07-15"; // injicerad svensk kalenderdag; horisont = 2026-07-22

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb("crm-qcounts"));
  await db.insert(companies).values([
    { id: "cA", name: "A", followUpDate: "2026-07-15" }, // förfaller idag → followUps
    { id: "cB", name: "B" }, // followUpDate null
  ]);
  await db.insert(requests).values([
    // cB: öppen utan återkomst → openWithoutFollowUp
    { id: "r-open", companyId: "cB", status: "incoming" },
    // cB: won utan signerat avtal → agreements + inflytt 2026-07-16 inom horisonten → moveSchedule
    { id: "r-won", companyId: "cB", status: "won", startDate: "2026-07-16" },
    // cB: won med signerat avtal → toInvoice
    { id: "r-won-signed", companyId: "cB", status: "won", moveInChecklist: ["contract"] },
    // cB: invoiced med slutdatum i förlängningsfönstret → renewals + avflytt inom horisonten → moveSchedule
    { id: "r-inv", companyId: "cB", status: "invoiced", startDate: "2026-06-01", endDate: "2026-07-20", moveInDoneAt: "2026-06-01 10:00:00" },
  ]);
  await db.insert(owners).values([{ id: "o1", name: "Uthyraren" }]);
  await db.insert(properties).values([{ id: "p1", ownerId: "o1", address: "Gatan 1", city: "Boden" }]);
  await db.insert(ownerOutreach).values([
    { id: "or1", propertyId: "p1", ownerId: "o1", status: "kontaktad", nextFollowUpDate: "2026-07-14" },
  ]);
  await db.insert(inboxMessages).values([
    { id: "in1", guid: "g1", fromPhone: "+46701111111", body: "Hej", direction: "in", sentAt: "2026-07-15T08:00:00Z", isRead: false },
  ]);
  await db.insert(outboxMessages).values([
    { id: "out1", toPhone: "+46702222222", body: "Utkast", status: "draft" },
  ]);
});

afterEach(() => cleanup());

describe("computeQueueCounts", () => {
  it("räknar alla köer från injicerad kalenderdag", async () => {
    const c = await computeQueueCounts({ db, today: TODAY });
    expect(c).toEqual({
      followUps: 1,
      openWithoutFollowUp: 1,
      agreements: 1,
      toInvoice: 1,
      chaseLandlords: 0,
      moveSchedule: 2, // r-won inflytt 07-16 + r-inv avflytt 07-20, båda ≤ 2026-07-22
      replies: 1,
      drafts: 1,
      renewals: 1,
    });
  });

  it("räknar inte förlängning när kortet avfärdats", async () => {
    await db.update(requests).set({ renewalDismissedAt: "2026-07-14 10:00:00" }).where(eq(requests.id, "r-inv"));
    const c = await computeQueueCounts({ db, today: TODAY });
    expect(c.renewals).toBe(0);
  });

  it("skiljer egna återkomster från äldre eller väntande kort", async () => {
    await ensureLandlordReminderSchema(db);
    await saveManualLandlordReminder(db, "round", "or1", "2026-07-14", "kajsa");
    await db.update(owners).set({ followUpDate: TODAY, followUpTime: "16:30" }).where(eq(owners.id, "o1"));
    const list = await dueLandlordReminders(db, TODAY, "kajsa");
    expect(list.map(({ kind, reminderId }) => [kind, reminderId])).toEqual([["manual", "or1"], ["waiting", "o1"]]);
    expect((await computeQueueCounts({ db, today: TODAY, actorId: "kajsa" })).chaseLandlords).toBe(1);
    expect((await computeQueueCounts({ db, today: TODAY, actorId: "another" })).chaseLandlords).toBe(0);
    await db.update(ownerOutreach).set({ nextFollowUpDate: "2026-07-13" }).where(eq(ownerOutreach.id, "or1"));
    expect((await computeQueueCounts({ db, today: TODAY, actorId: "kajsa" })).chaseLandlords).toBe(0);
    expect((await dueLandlordReminders(db, TODAY, "kajsa")).map((row) => row.kind)).toEqual(["waiting", "waiting"]);
  });

  it("räknar nya webbintag där någon behöver granska men inte när kontakten väntar", async () => {
    await db.insert(owners).values([{ id: "o2", name: "Ny", followUpDate: TODAY, followUpReason: "Ny husägare från webb" }]);
    await db.update(owners).set({ followUpDate: TODAY, followUpReason: "Nytt bostadsintag från webb" }).where(eq(owners.id, "o1"));
    await db.update(ownerOutreach).set({ nextFollowUpReason: "Nytt bostadsintag: granska uppgifter och bilder" }).where(eq(ownerOutreach.id, "or1"));
    await db.update(properties).set({ contentReviewStatus: "needs_review" }).where(eq(properties.id, "p1"));
    expect((await dueLandlordReminders(db, TODAY)).map(({ kind, reminderId }) => [kind, reminderId]))
      .toEqual([["action", "or1"], ["action", "o2"]]);
    expect((await computeQueueCounts({ db, today: TODAY })).chaseLandlords).toBe(2);

    await db.update(properties).set({ contentReviewStatus: "checking" }).where(eq(properties.id, "p1"));
    expect((await computeQueueCounts({ db, today: TODAY })).chaseLandlords).toBe(1);
    await db.update(properties).set({ contentReviewStatus: "approved", published: true }).where(eq(properties.id, "p1"));
    expect((await computeQueueCounts({ db, today: TODAY })).chaseLandlords).toBe(1);
  });

  it("räknar en uttryckligen bokad återkomst även om gamla anledningen var webbintag", async () => {
    await ensureLandlordReminderSchema(db);
    await db.update(owners).set({ followUpDate: TODAY, followUpReason: "Ny husägare från webb" }).where(eq(owners.id, "o1"));
    await saveManualLandlordReminder(db, "owner", "o1", TODAY, "kajsa");
    expect((await dueLandlordReminders(db, TODAY, "kajsa")).find((row) => row.reminderId === "o1")?.kind).toBe("manual");
    await saveManualLandlordReminder(db, "owner", "o1", null);
    expect((await dueLandlordReminders(db, TODAY, "kajsa")).find((row) => row.reminderId === "o1")?.kind).toBe("action");
  });
});
