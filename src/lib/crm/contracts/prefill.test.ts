import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { billingPlans, companies, contacts, matches, owners, properties, requests } from "../schema";
import { createTestDb, type TestDB } from "../test-db";
import type { PrefillOption } from "./prefill";

const state = vi.hoisted(() => ({ db: null as unknown as TestDB, approved: true }));
vi.mock("../db", () => ({ get db() { return state.db; } }));
vi.mock("../auth", () => ({ requireApprovedSession: async () => state.approved
  ? { user: { id: "staff", email: "tester@example.org" } } : null }));

import { GET } from "../../../../app/api/crm/contracts/route";

const get = (params: string) => GET(new Request("https://www.stayonsite.se/api/crm/contracts?" + params));
const plan = {
  id: "plan", companyId: "company", propertyId: "house", requestId: "booking", customerNumber: "42",
  accommodation: "DO NOT COPY", reference: "PRIVATE", monthlyAmountMinor: 1234500, vatRate: 12, vatIncluded: false,
  startDate: "2098-01-01", endDate: "2098-04-30", firstBillingMonth: "2098-01", paymentTermsDays: 15,
};
let cleanup: () => void;

async function options(params: string): Promise<PrefillOption[]> {
  const response = await get("prefill=" + params);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  const data = await response.json();
  expect(JSON.stringify(data)).not.toMatch(/PRIVATE|DO NOT COPY|rentIn|rentOut|990011|550022|990033|990044|19800101|800101|portkod/i);
  return data.options;
}

beforeEach(async () => {
  state.approved = true;
  ({ db: state.db, cleanup } = await createTestDb("contract-prefill"));
  const db = state.db;
  await db.insert(owners).values([
    { id: "owner", name: "Åshem AB", contactPerson: "Eva Exempel", ownerType: "foretag", email: "eva@example.org",
      orgNr: "556016-0680", notes: "PRIVATE", followUpNote: "PRIVATE" },
    { id: "other", name: "Andra Ägaren", ownerType: "privatperson", orgNr: "19800101-1234" },
  ]);
  await db.insert(properties).values([
    { id: "house", ownerId: "owner", address: "Testvägen 4", city: "Åmål", postalCode: "662 30", beds: 5,
      bedrooms: 3, squareMeters: 80, propertyType: "hus", furnished: true, linensIncluded: false,
      rentIn: 990011, rentOut: 550022, notes: "PRIVATE", specialNote: "PRIVATE", excludedNote: "PRIVATE" },
    { id: "flat", ownerId: "owner", address: "Annan gata 1", city: "Örebro", propertyType: "lagenhet" },
    { id: "unsafe", ownerId: "other", address: "Testvägen 5, portkod 7654", city: "Åmål" },
  ]);
  await db.insert(companies).values([
    { id: "company", name: "Exempelkunden AB", street: "Postgatan 2", postalCode: "123 45", city: "Postort",
      orgNr: "800101-1234", invoiceEmail: "invoice@example.org", customerNumber: "42" },
    { id: "another", name: "Annan kund" }, { id: "empty", name: "Utan kontakt AB" },
  ]);
  await db.insert(contacts).values([
    { id: "anna", companyId: "company", name: "Anna A", email: "anna@example.org", isPrimary: true },
    { id: "ben", companyId: "company", name: "Ben B", email: "ben@example.org" },
    { id: "foreign", companyId: "another", name: "F C", email: "fc@example.org" },
  ]);
  await db.insert(requests).values({ id: "booking", status: "won", wonPropertyId: "house", companyId: "company",
    contactId: "anna", budgetMax: 990033, monthlyValue: 990044, notes: "PRIVATE" });
  await db.insert(billingPlans).values(plan);
});
afterEach(() => cleanup());

it("requires approval and refuses broad, ambiguous or mixed-party queries", async () => {
  state.approved = false;
  expect((await get("prefill=tenant&q=Anna")).status).toBe(401);
  state.approved = true;
  for (const q of ["prefill=tenant", "prefill=tenant&q=a", "prefill=landlord&contactId=anna",
    "prefill=tenant&ownerId=owner", "prefill=landlord&ownerId=owner&planId=plan",
    "prefill=tenant&properties=1&companyId=company", "ownerId=owner&contactId=anna",
    "prefill=tenant&planId=plan&planId=other", "prefill=tenant&contactId=anna&file=signed"]) {
    expect((await get(q)).status).toBe(400);
  }
  expect(await options("tenant&q=%25%25")).toEqual([]);
});

it("retains old person-only links, resolves each owner's own homes and never includes tenant information", async () => {
  expect(await (await get("ownerId=owner")).json()).toEqual({ person: { name: "Eva Exempel", email: "eva@example.org" } });
  expect(await (await get("contactId=anna")).json()).toEqual({ person: { name: "Anna A", email: "anna@example.org" } });
  expect((await get("contactId=missing")).status).toBe(404);
  const all = await options("landlord&q=åshem");
  expect(all.map(option => option.propertyId)).toEqual(["flat", "house"]);
  expect(JSON.stringify(all)).not.toMatch(/Anna A|Exempelkunden|1234500|2098/);
  expect(await options("landlord&ownerId=other&propertyId=house")).toEqual([]);
  expect(await options("landlord&ownerId=owner&propertyId=house")).toEqual([all[1]]);
  expect(await options("landlord&q=testvägen+åmål")).toEqual(expect.arrayContaining([all[1], expect.objectContaining({ ownerId: "other" })]));
  expect(all[1]).toMatchObject({ name: "Åshem AB", orgNr: "556016-0680", address: "Testvägen 4, 662 30 Åmål" });
  expect((await options("landlord&ownerId=other"))[0]).not.toHaveProperty("address");
});

it("separates free property lookup from both parties and preserves unknown versus false", async () => {
  const homes = await options("tenant&properties=1&q=åmål");
  expect(homes).toEqual([{
    party: "tenant", name: "", person: { name: "", email: "" }, label: "Testvägen 4, 662 30 Åmål",
    propertyId: "house", address: "Testvägen 4, 662 30 Åmål", beds: 5, bedrooms: 3, squareMeters: 80,
    propertyType: "hus", furnished: true, linensIncluded: false,
  }]);
  expect(await options("tenant&properties=1&q=private")).toEqual([]);
});

it("returns a standalone contact and linked leases without prices until a specific lease is chosen", async () => {
  const [base, lease] = await options("tenant&contactId=anna");
  expect(base).toMatchObject({ name: "Exempelkunden AB", person: { name: "Anna A", email: "anna@example.org" },
    invoiceEmail: "invoice@example.org", postalAddress: "Postgatan 2, 123 45 Postort" });
  expect(base).not.toHaveProperty("propertyId");
  expect(lease).toMatchObject({ planId: "plan", startDate: plan.startDate, endDate: plan.endDate, propertyId: "house" });
  expect(lease).not.toHaveProperty("monthlyAmountMinor");
  expect((await options("tenant&q=exempelkunden")).map(o => o.contactId)).toEqual(["anna", "ben", "anna"]);
  expect(await options("tenant&q=testvägen")).toEqual([lease]);
  expect(await options("tenant&contactId=ben")).toHaveLength(1);
  expect(await options("tenant&contactId=ben&planId=plan")).toEqual([]);
  expect(await options("tenant&contactId=foreign&planId=plan")).toEqual([]);
  const priced = await options("tenant&contactId=anna&planId=plan");
  expect(priced).toEqual([{ ...lease, monthlyAmountMinor: 1234500, vatRate: 12, vatIncluded: false, paymentTermsDays: 15 }]);
  expect(JSON.stringify(priced)).not.toMatch(/Eva|Åshem|owner/);
  expect((await options("tenant&companyId=empty"))[0].person).toEqual({ name: "", email: "" });
});

it("revalidates an accepted match, company, status, active period and amount on explicit selection", async () => {
  const query = "tenant&planId=plan";
  await state.db.update(requests).set({ wonPropertyId: "flat" });
  expect(await options(query)).toEqual([]);
  await state.db.insert(matches).values({ id: "match", requestId: "booking", propertyId: "house", status: "accepted",
    promisedRentIn: 990011, offerRentOut: 550022, promisedConditions: "PRIVATE" });
  expect((await options(query))[0].monthlyAmountMinor).toBe(1234500);
  await state.db.update(billingPlans).set({ monthlyAmountMinor: 100_000_000_01 }).where(eq(billingPlans.id, "plan"));
  expect((await options(query))[0]).not.toHaveProperty("monthlyAmountMinor");
  await state.db.update(requests).set({ companyId: "another" });
  expect(await options(query)).toEqual([]);
  await state.db.update(requests).set({ companyId: "company", status: "lost" });
  expect(await options(query)).toEqual([]);
  await state.db.update(requests).set({ status: "invoiced" });
  await state.db.update(billingPlans).set({ active: false });
  expect(await options(query)).toEqual([]);
  await state.db.update(billingPlans).set({ active: true, startDate: "2001-01-01", endDate: "2001-04-30" });
  expect(await options(query)).toEqual([]);
});

it("keeps plans separate when one company has two contact-specific bookings for the same home", async () => {
  await state.db.insert(requests).values({ id: "another-booking", companyId: "company", contactId: "ben",
    status: "invoiced", wonPropertyId: "house" });
  await state.db.insert(billingPlans).values({ ...plan, id: "second", requestId: "another-booking",
    startDate: "2098-05-01", endDate: null, firstBillingMonth: "2098-05", monthlyAmountMinor: 2345600, vatIncluded: true });
  const results = await options("tenant&companyId=company");
  expect(results.map(({ contactId, planId }) => [contactId, planId])).toEqual([
    ["anna", undefined], ["ben", undefined], ["ben", "second"], ["anna", "plan"],
  ]);
  expect(results.every(row => row.monthlyAmountMinor === undefined)).toBe(true);
  expect(await options("tenant&planId=second&contactId=anna")).toEqual([]);
  expect(await options("tenant&planId=second&propertyId=flat")).toEqual([]);
  expect(await options("tenant&planId=second&companyId=another")).toEqual([]);
  const selected = await options("tenant&planId=second");
  expect(selected).toHaveLength(1);
  expect(selected[0]).toMatchObject({ contactId: "ben", monthlyAmountMinor: 2345600, vatIncluded: true });
  expect(selected[0]).not.toHaveProperty("endDate");
  await state.db.update(requests).set({ contactId: "foreign" }).where(eq(requests.id, "another-booking"));
  expect(await options("tenant&planId=second")).toEqual([]);
});

it("offers distinct choices for an unassigned rental and respects an explicit contact selection", async () => {
  await state.db.update(billingPlans).set({ requestId: null });
  const choices = await options("tenant&planId=plan");
  expect(choices.map(option => option.contactId)).toEqual(["anna", "ben"]);
  expect(await options("tenant&planId=plan&contactId=ben")).toEqual([choices[1]]);
  expect(await options("tenant&planId=plan&contactId=foreign")).toEqual([]);
  await state.db.update(companies).set({ customerNumber: "different" }).where(eq(companies.id, "company"));
  expect(await options("tenant&planId=plan")).toEqual([]);
});
