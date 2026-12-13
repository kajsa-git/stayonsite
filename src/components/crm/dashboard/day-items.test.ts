import { expect, it } from "vitest";
import { buildDay } from "./day-items";
import { draftFor } from "./CaseHistory";
import type { QueueData } from "./MyDayView";

const today = "2026-12-13";
const c = { id: "c", name: "Test", contactName: "Lisa Test" };
const a = { id: "a", city: "Boden", requestNumber: 1, companyId: "c", status: "matching", createdAt: "2026-12-02", sent: 1 };
const b = { id: "b", city: "Gävle", requestNumber: 2, companyId: "c", status: "incoming", createdAt: "2026-12-13" };
const queues: QueueData = {
  followUps: [{ ...c, openRequests: [], followUpDate: "2026-12-12" }],
  openWithoutFollowUp: [{ ...c, openRequests: [a] }, { ...c, openRequests: [b] }],
  planned: [{ ...c, openRequests: [{ ...b, id: "d", requestNumber: 3 }], followUpDate: "2026-12-15" }],
  agreements: [], toInvoice: [], chaseLandlords: [], rentalReviews: [], renewals: [],
};

it("keeps the separate company call and several requests navigable in priority order", () => {
  const day = buildDay(queues, [], undefined, today);
  expect(day.today.map(i => i.key)).toEqual(["company:c", "request:b", "request:a"]);
  expect(day.today[0].project).toBeUndefined();
  expect(day.today[1].href).toBe("/crm/work/incoming/c?request=b");
  expect(day.today[2].stale).toBe(true);
  expect(day.later.map(i => i.href)).toEqual(["/crm/company/c?request=d"]);
});

it("keeps rental checks visible today and separate from landlord conversations", () => {
  const review = { source: "rentalReview" as const, propertyId: "p", ownerId: "o", address: "Gatan 1",
    ownerName: "Test", ownerPhone: null, earliestDate: today, earliestTime: null, reason: "Kontrollera" };
  const day = buildDay({ ...queues, rentalReviews: [review] }, [], undefined, today);
  expect(day.today.filter(i => i.section === "rentalReview")).toHaveLength(1);
  expect(day.today.filter(i => i.section === "chaseLandlords")).toHaveLength(0);
});

it("uses the selected contact and city in a draft without copying notes, other projects or prices", () => {
  const item = buildDay(queues, [], undefined, today).today[2];
  for (const mail of [false, true]) {
    const draft = draftFor({ ...item, step: "Intern hyra 17300 kr, annat projekt i Gävle" }, mail);
    expect(draft).toContain("Hej Lisa!");
    expect(draft).toContain("boendeförslaget i Boden");
    expect(draft).not.toMatch(/övriga|Intern|17300|Gävle/);
  }
});
