import { describe, expect, it } from "vitest";
import { isFreemailDomain, quickBriefExtras } from "./contact-intake";

// Freemail-spärren: privata mejlleverantörer ska aldrig skrapas som
// företagsnamn — hela mejladressen används som fallback i stället.
describe("isFreemailDomain", () => {
  it("känner igen vanliga privata leverantörer", () => {
    for (const d of ["gmail.com", "hotmail.se", "outlook.com", "icloud.com", "telia.se", "yahoo.com"]) {
      expect(isFreemailDomain(d), d).toBe(true);
    }
  });

  it("är okänslig för skiftläge och whitespace", () => {
    expect(isFreemailDomain(" Gmail.COM ")).toBe(true);
    expect(isFreemailDomain("HOTMAIL.SE")).toBe(true);
  });

  it("släpper igenom företagsdomäner", () => {
    for (const d of ["victorenergy.se", "nordarmering.se", "sonarp-rental.se", "gmail.se.example.com"]) {
      expect(isFreemailDomain(d), d).toBe(false);
    }
  });
});

describe("quickBriefExtras", () => {
  it("läser inflytt och budget i SEK", () => {
    expect(quickBriefExtras({ fran: "2027-01-15", budget: "40000", budget_valuta: "SEK" }))
      .toEqual({ startDate: "2027-01-15", budgetMin: null, budgetAmount: 40000, budgetCurrency: "SEK" });
  });

  it("behåller EUR som valuta och ignorerar felaktiga datum", () => {
    expect(quickBriefExtras({ fran: "15/1", budget: "3500", budget_valuta: "EUR" }))
      .toEqual({ startDate: null, budgetMin: null, budgetAmount: 3500, budgetCurrency: "EUR" });
  });

  it("lämnar allt tomt när fälten saknas", () => {
    expect(quickBriefExtras({})).toEqual({ startDate: null, budgetMin: null, budgetAmount: null, budgetCurrency: "SEK" });
  });
});
