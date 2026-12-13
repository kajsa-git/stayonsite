import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb, type TestDB } from "./test-db";

const state = vi.hoisted(() => ({ db: null as unknown as TestDB }));
vi.mock("./db", () => ({ get db() { return state.db; } }));
vi.mock("./search-index", () => ({
  indexCompany: vi.fn(async () => {}),
  indexContact: vi.fn(async () => {}),
  indexOwner: vi.fn(async () => {}),
  indexRequest: vi.fn(async () => {}),
}));
import { mapWebSubmissionToCrm, type WebSubmission } from "./contact-intake";
import { companies, contacts, requests, requestFollowUps } from "./schema";
import { todayStockholm } from "./date";

let cleanup: () => void;
beforeEach(async () => {
  ({ db: state.db, cleanup } = await createTestDb("contact-intake-returning"));
  await state.db.insert(companies).values({ id: "c1", name: "Blocket" });
});
afterEach(() => cleanup());

function quickInquiry(fields: Record<string, string>): WebSubmission {
  return { formType: "hero-intent", locale: "sv", page: "/lp/korttidsboende", fields: { ort: "Västerhaninge", antal_personer: "2", ...fields } };
}

describe("återkommande webbförfrågan", () => {
  it("fyller i telefon och namn som saknas på den befintliga kontakten", async () => {
    await state.db.insert(contacts).values({ id: "k1", companyId: "c1", email: "anna@gmail.com", isPrimary: true });

    await mapWebSubmissionToCrm(quickInquiry({ email: "anna@gmail.com", phone: "070-684 21 62", name: "Anna" }));

    const [k] = await state.db.select().from(contacts).where(eq(contacts.id, "k1"));
    expect(k).toMatchObject({ email: "anna@gmail.com", phone: "+46706842162", name: "Anna" });
    const reqs = await state.db.select().from(requests).where(eq(requests.companyId, "c1"));
    expect(reqs).toHaveLength(1);
    expect(reqs[0].contactId).toBe("k1");
    expect(await state.db.select().from(companies)).toHaveLength(1);
  });

  it("skriver aldrig över uppgifter som redan finns", async () => {
    await state.db.insert(contacts).values({ id: "k1", companyId: "c1", name: "Anna Andersson", email: "anna@gmail.com", phone: "+46701111111", isPrimary: true });

    await mapWebSubmissionToCrm(quickInquiry({ email: "anna@gmail.com", phone: "0702222222", name: "A" }));

    const [k] = await state.db.select().from(contacts).where(eq(contacts.id, "k1"));
    expect(k).toMatchObject({ name: "Anna Andersson", phone: "+46701111111" });
  });

  it("visar dagens nya förfrågan utan att flytta bolagets tidigare bokning", async () => {
    await state.db.update(companies).set({ followUpDate: "2099-01-01", followUpTime: "09:00", followUpReason: "Väntar svar" }).where(eq(companies.id, "c1"));
    await state.db.insert(contacts).values({ id: "k1", companyId: "c1", email: "anna@gmail.com", isPrimary: true });

    await mapWebSubmissionToCrm(quickInquiry({ email: "anna@gmail.com", phone: "0706842162" }));

    const [c] = await state.db.select().from(companies).where(eq(companies.id, "c1"));
    expect(c.followUpDate).toBe("2099-01-01");
    const [reminder] = await state.db.select().from(requestFollowUps).innerJoin(requests, eq(requests.id, requestFollowUps.requestId)).where(eq(requests.companyId, c.id));
    expect(reminder.crm_request_follow_ups.followUpDate).toBe(todayStockholm());
    expect(reminder.crm_request_follow_ups.followUpTime).toMatch(/^\d{2}:\d{2}$/);
    expect(reminder.crm_request_follow_ups.followUpReason).toMatch(/^Ny webbförfrågan #\d+$/);
  });

  it("rör inte en återkomst som redan är försenad", async () => {
    await state.db.update(companies).set({ followUpDate: "2020-01-01", followUpReason: "Ring om avtalet" }).where(eq(companies.id, "c1"));
    await state.db.insert(contacts).values({ id: "k1", companyId: "c1", email: "anna@gmail.com", isPrimary: true });

    await mapWebSubmissionToCrm(quickInquiry({ email: "anna@gmail.com", phone: "0706842162" }));

    const [c] = await state.db.select().from(companies).where(eq(companies.id, "c1"));
    expect(c).toMatchObject({ followUpDate: "2020-01-01", followUpReason: "Ring om avtalet" });
  });

  it("ett nytt bolag hamnar i Återkomster idag", async () => {
    const result = await mapWebSubmissionToCrm(quickInquiry({ email: "ny@gmail.com", phone: "0701234567" }));

    const id = result && "company" in result ? result.company.id : "";
    const [c] = await state.db.select().from(companies).where(eq(companies.id, id));
    expect(c.followUpDate).toBeNull();
    const [reminder] = await state.db.select().from(requestFollowUps).innerJoin(requests, eq(requests.id, requestFollowUps.requestId)).where(eq(requests.companyId, c.id));
    expect(reminder.crm_request_follow_ups.followUpDate).toBe(todayStockholm());
    expect(reminder.crm_request_follow_ups.followUpTime).toMatch(/^\d{2}:\d{2}$/);
    expect(reminder.crm_request_follow_ups.followUpReason).toMatch(/^Ny webbförfrågan #\d+$/);
  });

  it("fyller i mejl när matchningen sker på telefon", async () => {
    await state.db.insert(contacts).values({ id: "k1", companyId: "c1", phone: "+46706842162", isPrimary: true });

    await mapWebSubmissionToCrm(quickInquiry({ email: "anna@gmail.com", phone: "0706842162" }));

    const [k] = await state.db.select().from(contacts).where(eq(contacts.id, "k1"));
    expect(k.email).toBe("anna@gmail.com");
  });
});
