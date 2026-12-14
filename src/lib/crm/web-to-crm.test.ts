import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb, type TestDB } from "./test-db";
import { todayStockholm } from "./date";
import { listDayRequests } from "./day-requests";
import { companies, contacts, owners, properties, requests } from "./schema";
import { POST } from "../../../app/api/contact/route";
import { requestBudgetLabel } from "@/lib/monthly-budget";

// Exercise the route's actual validation and CRM writes, with no external delivery.
const state = vi.hoisted(() => ({ db: null as unknown as TestDB }));
vi.mock("./db", () => ({ get db() { return state.db; } }));
vi.mock("./search-index", () => ({
  indexCompany: vi.fn(), indexContact: vi.fn(), indexOwner: vi.fn(), indexRequest: vi.fn(),
}));
vi.mock("next/server", async importOriginal => ({
  ...await importOriginal<typeof import("next/server")>(), after: vi.fn(),
}));
vi.mock("./agent-notify", () => ({ notifyAgentNewRequest: vi.fn() }));
vi.mock("./safe-fetch", () => ({ safeFetchPublic: vi.fn() }));
vi.mock("resend", () => ({ Resend: class { emails = { send: async () => ({ error: null }) }; } }));
vi.mock("./corporate-qualification-workflow", () => ({
  sendCorporateQualificationEmail: vi.fn().mockResolvedValue({ sent: true }),
}));
vi.mock("./homeowner-automation", () => ({
  isHomeownerLeadForm: (type: string) => type === "homeowner",
  shouldQueueHomeownerLeadIntakeSms: () => false, queueHomeownerLeadIntakeSms: vi.fn(),
}));
vi.mock("@/lib/meta-conversions", () => ({ sendMetaLeadEvent: vi.fn().mockResolvedValue(undefined) }));

let cleanup: () => void;
beforeEach(async () => {
  ({ db: state.db, cleanup } = await createTestDb("web-to-crm"));
});
afterEach(() => cleanup());

const contact = { email: "test@example.com", phone: "0701234567" };
const brief = {
  ...contact, contactName: "Anna Test", legalCompany: "Exempel Bygg AB", invoiceReference: "",
  projectLocations: "Boden", people: "8", moveInDate: "2027-01-15", endDate: "2027-07-31",
  maximumCommuteMinutes: "30 min", parking: "Två bilar", roomPreference: "Enkelrum",
  includedServices: "Internet", rotation: "", budget: "7 000–8 000 kr/person/mån", message: "",
};

async function submit(formType: string, fields: Record<string, string>, status = 200) {
  const response = await POST(new NextRequest("https://example.com/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ formType, fields, locale: "sv", page: "/", startedAt: Date.now(),
      continueToIntake: formType === "homeowner" }),
  }));
  expect(response.status).toBe(status);
  if (status === 200) expect(await response.json()).toMatchObject({ success: true, crm: "mapped" });
}

describe("webbformulär till CRM", () => {
  it.each(["SEK", "EUR"])("sparar båda gränserna och använder bara SEK för matchning (%s)", async (currency) => {
    await submit("hero-intent", { ...contact, ort: "Linköping", antal_personer: "1",
      budget: "3 500 – 4 000", budget_valuta: currency });
    const [request] = await state.db.select().from(requests);
    expect(request.budgetMax).toBe(currency === "SEK" ? 4000 : null);
    expect(request.notes?.replace(/\s/g, " ")).toContain(`Budget per månad: 3 500–4 000 ${currency}`);
    expect(requestBudgetLabel(request)?.replace(/\s/g, " ")).toBe(`3 500–4 000 ${currency === "SEK" ? "kr" : "EUR"}/mån`);
    expect(requestBudgetLabel({ ...request, budgetMax: 6000 })?.replace(/\s/g, " ")).toBe("6 000 kr/mån");
  });

  it("stoppar tvetydiga belopp innan någon förfrågan skapas", async () => {
    for (const budget of ["35004000", "4000-3500", "3500 4000", "3500-", "-5", "0", "35-40-60"]) {
      await submit("hero-intent", { ...contact, ort: "Linköping", antal_personer: "1", budget }, 400);
    }
    expect(await state.db.select().from(requests)).toHaveLength(0);
  });

  it("kopplar snabbformulärets arbetsplats och hyrestid till rätt ärende i Min dag", async () => {
    await submit("hero-intent", { ...contact, ort: "Luleå", antal_personer: "8", company: "Exempel Bygg AB",
      fran: "2027-01-15", hyrestid: "3–6 mån", arbetsplats: "Luleå hamn" });
    const [request] = await state.db.select().from(requests);
    expect(request).toMatchObject({ city: "Luleå", persons: 8, startDate: "2027-01-15",
      addressQuery: "Luleå hamn", projectDurationMonths: null, endDate: null });
    expect(request.notes).toContain("Hyresperiod: 3–6 mån");
    expect(request.notes).toContain("Arbetsplats: Luleå hamn");
    const [person] = await state.db.select().from(contacts);
    const today = todayStockholm();
    expect(await listDayRequests(state.db, today)).toMatchObject([{
      id: request.id, contactId: person.id, group: "followUps", status: "incoming",
      reminder: { source: "intake", requestId: request.id, followUpDate: today },
    }]);
  });

  it("skiljer två bostadsintressen på samma ort från samma kontakt", async () => {
    const fields = { ...contact, ort: "Gävle", antal_personer: "5", company: "Exempel Bygg AB" };
    const homes = ["Hus (stayonsite.se/boenden/hus-gavle)", "Lägenhet (stayonsite.se/boenden/lgh-gavle)"];
    for (const objekt of homes) await submit("hero-intent", { ...fields, objekt });
    const [person] = await state.db.select().from(contacts);
    const rows = await state.db.select().from(requests);
    expect(rows).toHaveLength(2);
    for (const home of homes) {
      const row = rows.find(r => r.notes?.includes("Gäller boende: " + home));
      expect(row?.contactId).toBe(person.id);
    }
    const queue = await listDayRequests(state.db, todayStockholm());
    expect(queue.map(r => r.reminder?.requestId).sort()).toEqual(rows.map(r => r.id).sort());
  });

  it("använder projektbriefens bolag och datum utan att feltolka fritextbudgeten", async () => {
    await submit("project-brief", brief);
    const [request] = await state.db.select().from(requests);
    expect(request).toMatchObject({ startDate: brief.moveInDate, endDate: brief.endDate, budgetMax: null });
    expect(request.notes).toContain(brief.budget);
    expect(request.notes).not.toContain("Budget per månad:");
    expect(await state.db.select().from(companies)).toMatchObject([{ id: request.companyId, name: brief.legalCompany }]);
    expect(await state.db.select().from(contacts)).toMatchObject([{ id: request.contactId, name: brief.contactName }]);
  });

  it("behåller ett motstridigt slutdatum i underlaget och lämnar slutdatumet öppet", async () => {
    await submit("project-brief", { ...brief, endDate: "2027-01-01" });
    const [request] = await state.db.select().from(requests);
    expect(request).toMatchObject({ startDate: brief.moveInDate, endDate: null });
    expect(request.notes).toContain("Preliminärt slutdatum: 2027-01-01");
  });

  it("tar med alla uppgifter från en husägares ortssida utan att skapa en bostad", async () => {
    await submit("homeowner", { ...contact, name: "Anna Test", bedrooms: "3", city: "Boden" });
    const [owner] = await state.db.select().from(owners);
    expect(owner).toMatchObject({ name: "Anna Test", email: contact.email, phone: "+46701234567",
      followUpDate: todayStockholm() });
    expect(owner.notes).toContain("Sovrum: 3");
    expect(owner.notes).toContain("Ort: Boden");
    expect(await state.db.select().from(properties)).toHaveLength(0);
    expect(await state.db.select().from(requests)).toHaveLength(0);
  });

  it("accepterar det äldre telefonformuläret men låter inte felaktiga fullständiga svar falla tillbaka på det", async () => {
    const short = { phone: contact.phone, city: "Boden" };
    await submit("homeowner", { ...short, name: "Anna Test", email: "fel", bedrooms: "3" }, 400);
    expect(await state.db.select().from(owners)).toHaveLength(0);
    await submit("homeowner", short);
    expect(await state.db.select().from(owners)).toMatchObject([{ phone: "+46701234567" }]);
  });
});
