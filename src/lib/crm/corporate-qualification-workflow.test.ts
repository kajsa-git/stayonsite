import { describe, expect, it } from "vitest";
import {
  applyQualificationSemanticFallbacks,
  qualificationExtractionSchema,
  qualificationIsComplete,
  stripQuotedReply,
  withSubmittedBudget,
} from "./corporate-qualification-workflow";

function parsed(overrides: Record<string, unknown> = {}) {
  return qualificationExtractionSchema.parse({
    companyName: null,
    companyRegistrationNumber: null,
    companyConfirmed: null,
    startDate: "2026-09-15",
    startDateText: null,
    endDate: "2027-03-15",
    durationMonths: 6,
    durationText: "sex månader",
    location: "Solna",
    accommodationType: "lägenhet",
    persons: 3,
    bedrooms: 2,
    beds: 3,
    parkingRequired: true,
    kitchenRequired: true,
    laundryRequired: false,
    budgetMonthly: 30000,
    budgetText: null,
    companyAnswered: false,
    startAnswered: true,
    durationAnswered: true,
    locationAnswered: true,
    accommodationTypeAnswered: true,
    capacityAnswered: true,
    requirementsAnswered: true,
    budgetAnswered: true,
    declined: false,
    summary: "Komplett behov.",
    relevantQuote: null,
    confidence: 0.95,
    ...overrides,
  });
}

describe("corporate qualification workflow", () => {
  it("räknar en budget från webbformuläret utan att skriva om belopp eller valuta", () => {
    const request = { notes: "Budget per månad: 3 500–4 000 EUR", budgetMax: null };
    const reply = parsed({ budgetAnswered: false, budgetMonthly: null });
    const combined = withSubmittedBudget(reply, request);
    expect(qualificationIsComplete(combined)).toBe(true);
    expect(combined.budgetMonthly).toBeNull();
    expect(combined.budgetText?.replace(/\s/g, " ")).toBe("3 500–4 000 EUR/mån");
    expect(withSubmittedBudget(parsed(), request).budgetMonthly).toBe(30000);
    expect(withSubmittedBudget(reply, { ...request, notes: null })).toBe(reply);
  });

  it("kräver att alla sju frågeområden är besvarade", () => {
    expect(qualificationIsComplete(parsed())).toBe(true);
    expect(qualificationIsComplete(parsed({ budgetAnswered: false, budgetMonthly: null }))).toBe(false);
    expect(qualificationIsComplete(parsed({ requirementsAnswered: false }))).toBe(false);
  });

  it("flyttar aldrig avböjanden eller osäkra svar till matching", () => {
    expect(qualificationIsComplete(parsed({ declined: true }))).toBe(false);
    expect(qualificationIsComplete(parsed({ confidence: 0.79 }))).toBe(false);
  });

  it("räknar befintligt personantal när kunden inte upprepar det", () => {
    expect(qualificationIsComplete(parsed({ persons: null }), 3)).toBe(true);
  });

  it("kräver företagsbekräftelse när företaget inte redan är känt", () => {
    expect(qualificationIsComplete(parsed(), 3, false)).toBe(false);
    expect(qualificationIsComplete(parsed({
      companyName: "Exempel Bygg AB",
      companyRegistrationNumber: "559000-0000",
      companyConfirmed: true,
      companyAnswered: true,
    }), 3, false)).toBe(true);
    expect(qualificationIsComplete(parsed({
      companyConfirmed: false,
      companyAnswered: true,
    }), 3, false)).toBe(false);
    expect(qualificationIsComplete(parsed({
      companyConfirmed: false,
      companyAnswered: true,
    }), 3, true)).toBe(false);
  });

  it("tar bort citerad tidigare tråd före AI-tolkning", () => {
    expect(stripQuotedReply("Start 15 september\nBudget 30 000 kr\n\nOn Mon, Kajsa wrote:\n> Från vilket datum?")).toBe("Start 15 september\nBudget 30 000 kr");
  });

  it("tolkar 'öppen till vilket som' som flexibel och besvarad boendetyp", () => {
    const result = applyQualificationSemanticFallbacks(parsed({
      accommodationType: null,
      accommodationTypeAnswered: false,
    }), "4. Öppen till vilket som");

    expect(result.accommodationTypeAnswered).toBe(true);
    expect(result.accommodationType).toBe("Flexibel – valfri boendetyp");
    expect(qualificationIsComplete(result)).toBe(true);
  });
});
