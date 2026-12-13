import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb, type TestDB } from "./test-db";

const state = vi.hoisted(() => ({ db: null as unknown as TestDB }));
vi.mock("./db", () => ({ get db() { return state.db; } }));
vi.mock("./gmail", () => ({
  gmailAutomationUserId: vi.fn(async () => "u1"),
  gmailSend: vi.fn(async () => ({ messageId: "m1", threadId: "t1" })),
  gmailGetThread: vi.fn(),
  gmailSearchThreadIds: vi.fn(),
  gmailThreadReplyHeaders: vi.fn(),
}));
import { sendCorporateQualificationEmail } from "./corporate-qualification-workflow";
import { todayStockholm } from "./date";
import { companies, requests, requestFollowUps } from "./schema";

let cleanup: () => void;
beforeEach(async () => {
  ({ db: state.db, cleanup } = await createTestDb("qualification-followup"));
  await state.db.insert(companies).values({ id: "c1", name: "Bygg AB", followUpDate: todayStockholm(), followUpReason: "Ny webbförfrågan #7" });
  await state.db.insert(requests).values({ id: "r1", requestNumber: 7, companyId: "c1", city: "Uppsala", persons: 2 });
});
afterEach(() => cleanup());

function send(formType: "hero-intent" | "project-brief") {
  return sendCorporateQualificationEmail({
    submission: { formType, locale: "sv", fields: { ort: "Uppsala", antal_personer: "2", email: "sam@bygg.se", phone: "0701234567" } },
    crmResult: { company: { id: "c1", name: "Bygg AB" }, contact: null, request: { id: "r1", requestNumber: 7, city: "Uppsala", persons: 2 } },
  });
}

describe("kvalificeringsmejlets återkomst", () => {
  it("låter en ny förfrågan ligga kvar i Återkomster idag så att den kan ringas direkt", async () => {
    expect(await send("hero-intent")).toMatchObject({ sent: true, provider: "gmail" });

    const [c] = await state.db.select().from(requestFollowUps).where(eq(requestFollowUps.requestId, "r1"));
    expect(c.followUpDate).toBe(todayStockholm());
    expect(c.followUpTime).toMatch(/^\d{2}:\d{2}$/);
    expect(c.followUpReason).toBe("Ny förfrågan #7 – ring direkt (kvalificeringsmejl skickat)");
  });

  it("ett inkommet projektbrief ligger också i Återkomster idag", async () => {
    await send("project-brief");

    const [c] = await state.db.select().from(requestFollowUps).where(eq(requestFollowUps.requestId, "r1"));
    expect(c.followUpDate).toBe(todayStockholm());
    expect(c.followUpReason).toBe("Projektbrief inkommet #7 – granska och ring");
  });
});
