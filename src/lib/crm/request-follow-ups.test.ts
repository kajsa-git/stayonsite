import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { createTestDb, type TestDB } from "./test-db";
import { deleteRequestDeep } from "./cascade-delete";
import { getCompanyDetail } from "./company-detail";
import { companies, contacts, emails, matches, notes, properties, requests } from "./schema";
import { changeDayDismissal, changeRequestFollowUp, getRequestFollowUp, reminderInput, remindRequest } from "./request-follow-ups";
import { listDayRequests } from "./day-requests";
import { dayHistory } from "./day-history";
import { fetchQueueItems } from "./queue";
import { computeQueueCounts } from "./queue-counts";

let db: TestDB;
let cleanup: () => void;
const call = { date: "2099-01-03", time: "09:15", reason: "Ring om ritning" };
const due = { date: "2020-03-04", reason: "Kontrollera parkering" };

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb("request-callback"));
  await db.insert(companies).values({ id: "c", name: "Test", followUpDate: "2020-01-05", followUpReason: "Årlig kontakt" });
  await db.insert(contacts).values({ id: "k", companyId: "c", name: "Testare" });
  await db.insert(requests).values([
    { id: "a", companyId: "c", contactId: "k", requestNumber: 1, city: "Boden", status: "matching" },
    { id: "b", companyId: "c", contactId: "k", requestNumber: 2, city: "Gävle" },
  ]);
});
afterEach(() => cleanup());

describe("uppföljning per förfrågan", () => {
  it("döljer bara vald obokad uppgift i Min dag och kan ångras med rätt revision", async () => {
    await db.run(sql.raw("DROP TABLE crm_request_day_dismissals"));
    const result = await changeDayDismissal(db, "a", { action: "dismiss", status: "matching" });
    expect(result).toMatchObject({ status: 200, companyId: "c", dismissalRevision: expect.any(String) });
    if (result.status !== 200 || !result.dismissalRevision) throw new Error("Saknar revision");
    const revision = result.dismissalRevision;
    expect(await listDayRequests(db, "2026-03-01")).toMatchObject([
      { id: "a", status: "matching", group: "dismissed", reminder: null, dismissalRevision: revision },
      { id: "b", status: "incoming", group: "openWithoutFollowUp", reminder: null },
    ]);
    expect(await fetchQueueItems("matching", { db })).toEqual([]);
    expect(await fetchQueueItems("incoming", { db })).toMatchObject([{ requestId: "b" }]);
    expect(await computeQueueCounts({ db })).toMatchObject({ openWithoutFollowUp: 1, followUps: 1 });
    expect((await changeDayDismissal(db, "a", { action: "restore", revision: "gammal" })).status).toBe(409);
    const card = await getCompanyDetail("c", { db });
    expect(card).toMatchObject({ followUpDate: "2020-01-05", followUpReason: "Årlig kontakt" });
    expect(card?.requests.find(r => r.id === "a")).toMatchObject({ status: "matching", dismissalRevision: revision });
    expect(await changeDayDismissal(db, "a", { action: "restore", revision })).toMatchObject({
      status: 200, dismissalRevision: null,
    });
    expect(await fetchQueueItems("matching", { db })).toMatchObject([{ requestId: "a" }]);
    expect(await computeQueueCounts({ db })).toMatchObject({ openWithoutFollowUp: 2, followUps: 1 });
  });

  it("nekar borttagning om statusen har ändrats eller en återkomst redan bokats", async () => {
    expect((await changeDayDismissal(db, "a", { action: "dismiss", status: "incoming" })).status).toBe(409);
    await remindRequest(db, "b", call);
    expect((await changeDayDismissal(db, "b", { action: "dismiss", status: "incoming" })).status).toBe(409);
    expect(await listDayRequests(db, "2026-03-01")).toMatchObject([
      { id: "a", group: "openWithoutFollowUp" },
      { id: "b", group: "planned", reminder: { followUpDate: call.date } },
    ]);
  });

  it("låter ett nytt steg i förfrågan visas i Min dag igen", async () => {
    expect((await changeDayDismissal(db, "b", { action: "dismiss", status: "incoming" })).status).toBe(200);
    await db.update(requests).set({ status: "matching" }).where(eq(requests.id, "b"));
    expect(await fetchQueueItems("matching", { db })).toHaveLength(2);
    expect((await changeDayDismissal(db, "b", { action: "dismiss", status: "matching" })).status).toBe(200);
    await db.update(requests).set({ status: "won" }).where(eq(requests.id, "b"));
    expect(await fetchQueueItems("agreement", { db })).toMatchObject([{ requestId: "b" }]);
  });

  it("visar dolda uppgifter igen vid både manuell och automatisk bokning", async () => {
    expect((await changeDayDismissal(db, "a", { action: "dismiss", status: "matching" })).status).toBe(200);
    expect((await changeDayDismissal(db, "b", { action: "dismiss", status: "incoming" })).status).toBe(200);
    expect(await computeQueueCounts({ db })).toMatchObject({ openWithoutFollowUp: 0, followUps: 1 });
    expect((await changeRequestFollowUp(db, "a", call, null)).status).toBe(200);
    await remindRequest(db, "b", due, "offer");
    expect(await listDayRequests(db, "2026-03-01")).toMatchObject([
      { id: "a", group: "planned", reminder: { source: "manual" } },
      { id: "b", group: "followUps", reminder: { source: "offer" } },
    ]);
    expect((await getCompanyDetail("c", { db }))?.requests.map(r => r.dismissalRevision)).toEqual([null, null]);
  });

  it("stöder en befintlig databas och visar företag och enskilda projekt oberoende av varandra", async () => {
    await db.run(sql.raw("DROP TABLE crm_request_follow_ups"));
    await db.insert(properties).values({ id: "p", city: "Boden" });
    await db.insert(matches).values({ id: "m", requestId: "a", propertyId: "p", status: "sent" });
    await remindRequest(db, "a", call);
    expect(await listDayRequests(db, "2026-03-01")).toMatchObject([
      { id: "a", sent: 1, group: "planned", reminder: { followUpTime: "09:15" } },
      { id: "b", sent: 0, group: "openWithoutFollowUp", reminder: null },
    ]);
    expect(await fetchQueueItems("incoming", { db })).toMatchObject([{ requestId: "b" }]);
    await remindRequest(db, "b", due);
    expect(await fetchQueueItems("followups", { db })).toMatchObject([{ requestId: null }, { requestId: "b" }]);
    expect(await computeQueueCounts({ db })).toMatchObject({ openWithoutFollowUp: 0, followUps: 2 });
    expect(await db.select().from(companies)).toMatchObject([{ followUpDate: "2020-01-05", followUpReason: "Årlig kontakt" }]);
  });

  it("skyddar mot gamla flikar och låter en tidigare bokad tid vara kvar", async () => {
    const first = await changeRequestFollowUp(db, "a", due, null);
    expect(first.status).toBe(200);
    await remindRequest(db, "a", call, "offer");
    expect(await getRequestFollowUp(db, "a")).toEqual(first.reminder);
    expect((await changeRequestFollowUp(db, "a", call, null)).status).toBe(409);
    const changed = await changeRequestFollowUp(db, "a", call, first.reminder!.revision);
    await remindRequest(db, "a", due, "offer");
    expect((await changeRequestFollowUp(db, "a", null, first.reminder!.revision)).status).toBe(409);
    expect(await getRequestFollowUp(db, "a")).toEqual(changed.reminder);
    expect((await changeRequestFollowUp(db, "a", null, changed.reminder!.revision)).status).toBe(200);
    expect(await getRequestFollowUp(db, "a")).toBeNull();
    expect((await changeRequestFollowUp(db, "saknas", due, null)).status).toBe(404);
  });

  it("ersätter en automatisk webbuppgift efter första förslaget och skjuter inte upp den igen", async () => {
    await remindRequest(db, "a", due);
    await remindRequest(db, "a", { ...due, reason: "Granska projektbrief" }, "qualification");
    await remindRequest(db, "a", call, "offer");
    await remindRequest(db, "a", { ...call, date: "2099-01-11" }, "offer");
    expect(await getRequestFollowUp(db, "a")).toMatchObject({ source: "offer", followUpDate: call.date });
  });

  it("behåller avtals- och fakturastegen vid en förfallen återkomst", async () => {
    await remindRequest(db, "a", due);
    await db.update(requests).set({ status: "won" }).where(eq(requests.id, "a"));
    expect(await fetchQueueItems("agreement", { db })).toMatchObject([{ requestId: "a" }]);
    await db.update(requests).set({ moveInChecklist: ["contract"] }).where(eq(requests.id, "a"));
    expect(await fetchQueueItems("won", { db })).toMatchObject([{ requestId: "a" }]);
    expect(await computeQueueCounts({ db })).toMatchObject({ followUps: 1, toInvoice: 1, openWithoutFollowUp: 1, agreements: 0 });
  });

  it("tar bort bara den raderade förfrågans tid och bokar inte avslutade projekt", async () => {
    await remindRequest(db, "a", due);
    await remindRequest(db, "b", call);
    await db.transaction(tx => deleteRequestDeep(tx, "a"));
    expect(await getRequestFollowUp(db, "a")).toBeNull();
    await db.update(requests).set({ status: "lost" }).where(eq(requests.id, "b"));
    const b = await getRequestFollowUp(db, "b");
    expect(b?.followUpDate).toBe(call.date);
    expect((await changeRequestFollowUp(db, "b", due, b!.revision)).status).toBe(409);
    expect(await listDayRequests(db, "2026-03-01")).toEqual([]);
  });

  it("validerar datum, klockslag och skäl", () => {
    for (const bad of [{ date: "2027-02-29" }, { time: "25:61" }, { reason: "  " }]) {
      expect(reminderInput.safeParse({ ...call, ...bad }).success).toBe(false);
    }
  });

  it("avgränsar mejl till rätt projekt, markerar delad historik och kortar citat", async () => {
    const mail = { companyId: "c", contactId: "k", direction: "in", subject: "Projekt", fromEmail: "a@example.invalid",
      toEmail: "b@example.invalid", sentAt: "2026-05-01T10:00:00Z" };
    await db.insert(emails).values([
      { ...mail, id: "m1", requestId: "a", body: "En fråga\nOn Monday someone wrote:\nGammalt svar" },
      { ...mail, id: "m2", requestId: "b", body: "Annat projekt" },
    ]);
    await db.insert(notes).values({ id: "n", companyId: "c", channel: "phone", content: "Företag", createdAt: "2026-05-01 09:00:00" });
    expect(await dayHistory(db, "request", "a")).toMatchObject([
      { text: "En fråga", shared: false }, { text: "Företag", shared: true },
    ]);
  });
});
