import { describe, expect, it } from "vitest";
import { translations, type TranslationKey } from "@/data/translations";
import { dealNextStep, dealRequests, dealStepIndex } from "./DealProgress";

const req = (id: string, status: string, moveInChecklist: string[] | null = null, sentMatchCount = 0) =>
  ({ id, requestNumber: 1, city: "Boden", status, moveInChecklist, sentMatchCount });
const t = (key: TranslationKey) => translations.sv[key];

describe("stegraden på företagskortet", () => {
  it("placerar varje status på rätt steg", () => {
    expect(dealStepIndex(req("a", "incoming"))).toBe(0);
    expect(dealStepIndex(req("a", "matching"))).toBe(1);
    expect(dealStepIndex(req("a", "won", []))).toBe(2);
    expect(dealStepIndex(req("a", "invoiced"))).toBe(4);
    expect(dealStepIndex(req("a", "lost"))).toBeNull();
  });

  it("säger vad som är nästa steg", () => {
    const sent = req("a", "matching", null, 1);
    expect(dealStepIndex(sent)).toBe(1);
    expect(dealNextStep(sent, t)).toBe("Inväntar svar från kunden");
    expect(dealNextStep(req("a", "matching"), t)).toMatch(/Hitta boende/);
    expect(dealNextStep(req("a", "won", [], 1), t)).toBe("Skicka avtalet");
  });

  it("visar öppna förfrågningar med den valda först och döljer stängda", () => {
    const rows = dealRequests([req("a", "incoming"), req("b", "won", []), req("c", "lost")], "a");
    expect(rows.map((r) => r.id)).toEqual(["a", "b"]);
    expect(dealRequests([req("a", "incoming"), req("b", "won", [])], null)[0].id).toBe("b");
  });
});
