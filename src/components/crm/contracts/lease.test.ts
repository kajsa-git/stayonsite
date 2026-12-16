import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { leases } from "@/lib/crm/contracts/lease-templates";
import type { PrefillOption } from "@/lib/crm/contracts/prefill";
import { hasUnfilledFields } from "@/lib/crm/contracts/types";
import { LeaseFields } from "./LeaseFields";
import { chooseHome, leaseChoices, leaseErrors, leaseFieldError, leaseKeys, leaseText, leaseTitle, startLease, type LeaseKey } from "./lease";
import { documentText, parseText, termErrors } from "./term-fields";

const person = { name: "Åsa Test", email: "asa@example.test" };
const tenant: PrefillOption = {
  party: "tenant", label: "Test AB", name: "Test AB", person, companyId: "c1", contactId: "contact1",
  phone: "+46 70 123 45 67", postalAddress: "Box 1, Gävle", invoiceEmail: "faktura@example.test",
  planId: "r1", propertyId: "p1", address: "Gatan 1, Gävle", propertyType: "hus",
  startDate: "2027-01-01", endDate: "2027-01-31", monthlyAmountMinor: 2590000, vatRate: 12, vatIncluded: false,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("lease prices and source data", () => {
  it.each(["landlord", "tenant"] as const)("separates the %s's name, number and signer", party => {
    const lease = startLease(party, { ...tenant, party, orgNr: "556016-0680", address: undefined });
    expect(lease.answers).toMatchObject({ name: "Test AB", identity: "556016-0680" });
    expect(leaseKeys(lease)).toContain("identity");
    expect(leaseText(leases[party], lease, person)).toContain("\nTest AB\n556016-0680\nBox 1, Gävle\n");
    lease.answers.identity = "19800101-1234";
    const text = leaseText(leases[party], lease, person);
    expect(text).toContain("\nTest AB\n19800101-1234\n");
    expect(text).not.toContain("556016-0680");
    expect(leaseTitle(lease)).toMatch(/ – Test AB$/);
    expect(lease.source?.person.name).toBe("Åsa Test");
  });

  it("keeps a missing identifier as an editable draft placeholder before sending", () => {
    const lease = startLease("landlord", { ...tenant, party: "landlord" });
    Object.assign(lease.answers, { rent: "10000", duration: "open", start: "2027-01-01", residents: "1" });
    const draft = () => ({ title: leaseTitle(lease), content: leaseText(leases.landlord, lease, person), message: "" });
    expect(leaseErrors(lease)).toEqual({});
    expect(draft().content).toContain("\n[[Person- eller organisationsnummer]]\n");
    expect(hasUnfilledFields(draft())).toBe(true);
    lease.answers.identity = "001001-1234";
    expect(hasUnfilledFields(draft())).toBe(false);
  });

  it("only copies the chosen customer plan's period and VAT-labelled amount", () => {
    const lease = startLease("tenant", tenant);
    expect(lease.answers).toMatchObject({
      rent: "25 900 exkl. 12 % moms", duration: "fixed", start: tenant.startDate, end: tenant.endDate,
      contact: "Åsa Test, +46 70 123 45 67", address: "Hus · Gatan 1, Gävle", invoice: tenant.invoiceEmail,
    });
    expect(leaseErrors(lease)).toEqual({});
    expect(leaseText(leases.tenant, lease, person)).toContain("25 900 exkl. 12 % moms");
    const contact = startLease("tenant", { ...tenant, planId: undefined });
    expect(contact.answers.rent).toBeUndefined();
    expect(contact.answers.start).toBeUndefined();
    expect(startLease("tenant", { ...tenant, vatRate: undefined }).answers.rent).toBeUndefined();
    expect(startLease("tenant", { ...tenant, vatIncluded: true, monthlyAmountMinor: 1200050 }).answers.rent)
      .toBe("12 000,5 inkl. 12 % moms");
  });

  it("does not copy plan prices or dates into a landlord agreement", () => {
    expect(() => startLease("landlord", tenant)).toThrow(/motpart/);
    const owner = startLease("landlord", { ...tenant, party: "landlord", allIncluded: false, furnished: false, linensIncluded: false });
    expect(owner.answers).toMatchObject({ hasDeposit: "no", utilities: "extra", furniture: "Omöblerat", linen: "" });
    expect(owner.answers.rent).toBeUndefined();
    expect(owner.answers.start).toBeUndefined();
    const text = leaseText(leases.landlord, owner, person);
    expect(text).toContain("[[Månadshyra i SEK]]");
    expect(text).not.toMatch(/25 900|2027-01|faktura@example/);
  });

  it("discards property-specific terms when switching homes and leaves the customer intact", () => {
    const lease = startLease("tenant", tenant);
    Object.assign(lease.answers, { identity: "PL1234567890", hasDeposit: "yes", deposit: "12000", linen: "paid", residents: "3", excluded: "El" });
    const next = chooseHome(lease, { ...tenant, propertyId: "p2", address: "Gatan 2", planId: "r2", monthlyAmountMinor: 1500000 });
    expect(next.answers).toMatchObject({ name: tenant.name, identity: "PL1234567890", address: "Hus · Gatan 2", invoice: tenant.invoiceEmail });
    expect(next.source?.contactId).toBe(tenant.contactId);
    expect(next.source?.planId).toBeUndefined();
    expect(next.source?.monthlyAmountMinor).toBeUndefined();
    expect(next.answers.rent).toBeUndefined();
    expect(next.answers.hasDeposit).toBeUndefined();
    expect(next.answers.deposit).toBeUndefined();
    expect(next.answers.duration).toBeUndefined();
    expect(leaseText(leases.tenant, next, person)).not.toMatch(/Gatan 1|25 900|15 000|2027-01/);
    expect(chooseHome(lease, { ...tenant, party: "landlord" })).toBe(lease);
  });
});

describe("lease terms and validation", () => {
  it.each(["tenant", "landlord"] as const)("only requires a positive deposit when selected for the %s", party => {
    const lease = startLease(party);
    const text = () => leaseText(leases[party], lease, person);
    expect(lease.answers.hasDeposit).toBe(party === "landlord" ? "no" : undefined);
    expect(leaseKeys(lease)).toContain("hasDeposit");
    expect(leaseChoices("hasDeposit", party === "landlord")).toEqual({ no: "Nej", yes: "Ja" });
    expect(leaseKeys(lease)).not.toContain("deposit");
    lease.answers.hasDeposit = "yes";
    expect(leaseKeys(lease)).toContain("deposit");
    expect(leaseErrors(lease)).toEqual({});
    expect(text()).toContain("Deposition i SEK • [[Deposition i SEK]]");
    lease.answers.deposit = "0,00";
    expect(leaseErrors(lease).deposit).toMatch(/över 0/);
    lease.answers.deposit = "5 000";
    expect(leaseErrors(lease)).toEqual({});
    expect(text()).toContain("Deposition i SEK • 5 000");
    if (party === "tenant") expect(text()).toContain("Depositionen utgör säkerhet");
    lease.answers.hasDeposit = "no";
    expect(text()).toContain("Ingen deposition tas ut.");
    expect(text()).not.toMatch(/5 000|Deposition i SEK •|Depositionen utgör säkerhet/);
    if (party === "landlord") expect(text()).toContain("Hyresvärden ska genomföra inspektion");
  });

  it("keeps an unanswered tenant choice descriptive and rejects a bare yes in reopened fields", () => {
    const text = leaseText(leases.tenant, startLease("tenant"), person);
    expect(text).toContain("[[Ingen deposition eller belopp i SEK]]\nOm deposition tas ut gäller följande.\nDepositionen utgör säkerhet");
    const [block] = parseText(text).filter(b => b.source.startsWith("Deposition\n"));
    block.fields[0].value = "Ja";
    expect(termErrors([block])["term-0-0"]).toBeTruthy();
    for (const value of ["Ingen deposition", "Ingen deposition tas ut.", "2500 SEK"]) {
      block.fields[0].value = value;
      expect(termErrors([block])).toEqual({});
      expect(documentText([block])).toContain(value + "\nOm deposition tas ut gäller följande.\nDepositionen utgör säkerhet");
      expect(documentText([block])).not.toContain("[[");
    }
  });

  it("retains blank placeholders and only validates active fields", () => {
    const lease = startLease("tenant");
    expect(leaseErrors(lease)).toEqual({});
    expect(leaseText(leases.tenant, lease, person)).toContain("[[Startdatum]]");
    Object.assign(lease.answers, { duration: "open", end: "bad", excluded: "[[text]]", residents: "-2", rent: "  " });
    expect(leaseErrors(lease)).toEqual({});
    Object.assign(lease.answers, { duration: "fixed", utilities: "extra", linen: "paid" });
    expect(Object.keys(leaseErrors(lease)).sort()).toEqual(["end", "excluded", "residents"]);
  });

  it("accepts a single day but rejects end dates before the start", () => {
    const lease = startLease("tenant", tenant);
    lease.answers.end = "2026-12-31";
    expect(leaseErrors(lease).end).toMatch(/startdatum/);
    lease.answers.end = lease.answers.start;
    expect(leaseErrors(lease)).toEqual({});
  });

  it("uses only the selected party's notice period and fixed or project terms", () => {
    for (const party of ["tenant", "landlord"] as const) {
      const lease = startLease(party);
      Object.assign(lease.answers, { duration: "open", start: "2027-01-01", end: "2027-10-10" });
      const open = leaseText("{{period}}", lease, person);
      expect(open).toContain(party === "landlord" ? "en (1) månads uppsägningstid" : "tre (3) månaders uppsägningstid");
      expect(open).not.toContain("2027-10-10");
      expect(leaseKeys(lease)).not.toContain("end");
      lease.answers.duration = "fixed";
      expect(leaseText("{{period}}", lease, person)).toContain("2027-10-10.\nIngen uppsägning i förtid utan skriftlig överenskommelse.");
      lease.answers.duration = "project";
      if (party === "landlord") {
        expect(leaseText("{{period}}", lease, person)).toContain("ömsesidig uppsägningstid om tre (3) månader");
        expect(leaseErrors(lease).duration).toBeUndefined();
      } else {
        expect(leaseErrors(lease).duration).toBeTruthy();
        expect(leaseText("{{period}}", lease, person)).not.toContain("ömsesidig uppsägningstid");
      }
    }
  });

  const examples: [LeaseKey, string[], string[]][] = [
    ["start", ["2028-02-29"], ["2027-02-29", "i mars", "0000-01-01"]],
    ["rent", ["25 900 exkl. 12 % moms", "12\u00a0000,50 SEK inkl. moms", "0,01", "4500 kr"], ["0", "-1", "25 90", "12 EUR", "5.323", "gratis"]],
    ["deposit", ["0,01", "15 000 SEK"], ["0", "0 kr", "-1", "nej", "0-200", "12 000 exkl. moms"]],
    ["phone", ["070-123 45 67", "+46 (0)70 123 45 67"], ["123", "ring mig", "0000000000"]],
    ["contact", ["Åsa Test, 070-123 45 67", "John +44 20 1234 5678"], ["Åsa Test", "0701234567", "Åsa, 123"]],
    ["residents", ["1", "12"], ["0", "-2", "1.5", "1e2"]],
    ["invoice", ["billing@example.test"], ["saknas", "a@b", "a@@b.se"]],
    ["address", ["Östra vägen 1"], ["[[Adress]]", "???", "{{name}}"]],
    ["name", ["Åsa Test"], ["...", "123", "Test]]"]],
    ["identity", ["800101-1234", "198001011234", "240101+1234", "556016-0680", "PL1234567890", "1234567-8", "BE 0123.456.789"],
      ["okänt", "123", "0000000000", "[[nummer]]", "Namn, 800101-1234"]],
  ];
  it.each(examples)("validates %s without blocking an empty draft", (key, valid, invalid) => {
    for (const value of ["", "  ", ...valid]) expect(leaseFieldError(key, value), value).toBeUndefined();
    for (const value of invalid) expect(leaseFieldError(key, value), value).toBeTruthy();
  });
});

const props = { selecting: false, options: [], onManual: vi.fn(), onChange: vi.fn(), onChoose: vi.fn() };

it("opens invalid prefilled data, describes errors and shows the plan's price", () => {
  const lease = startLease("tenant", { ...tenant, endDate: "2026-12-31" });
  render(createElement(LeaseFields, { ...props, lease }));
  const end = screen.getByLabelText("Slutdatum");
  expect(end.closest("details")).toHaveAttribute("open");
  expect(end).toHaveAttribute("aria-invalid", "true");
  expect(end).toHaveAccessibleDescription(/före startdatum/);
  expect(screen.getByRole("status")).toHaveTextContent("1 att rätta");
  expect(screen.getByText("25 900 exkl. 12 % moms")).toBeVisible();
});

it("keeps the active search result when only surrounding whitespace changes", async () => {
  const request = vi.fn(async () => Response.json({ options: [tenant] }));
  vi.stubGlobal("fetch", request);
  render(createElement(LeaseFields, { ...props, selecting: true, lease: startLease("tenant") }));
  const search = screen.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "Test" } });
  await screen.findByRole("button", { name: /Test AB/ });
  fireEvent.change(search, { target: { value: " Test " } });
  expect(screen.getByRole("button", { name: /Test AB/ })).toBeVisible();
  expect(request).toHaveBeenCalledOnce();
});
