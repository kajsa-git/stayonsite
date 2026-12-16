import { expect, it } from "vitest";
import { leases } from "@/lib/crm/contracts/lease-templates";
import { leaseTitle, startLease, type Answers } from "./lease";
import { createLeaseDocument, editLeaseDocument, updateLeaseFields, type LeaseDocument } from "./lease-document";
import { adjustFormat, clauseHeadings } from "./rich-text";

function draft() {
  const lease = startLease("landlord");
  lease.answers = { ...lease.answers, identity: "556016-0680", name: "Test AB", duration: "fixed",
    rent: "12000", deposit: "12000", address: "Exempelvägen 4" };
  return createLeaseDocument(leases.landlord, lease, { name: "Test", email: "contact@example.test" });
}

function edit(doc: LeaseDocument, before: string, after: string) {
  const text = doc.text.replace(before, after);
  return editLeaseDocument(doc, text, adjustFormat(doc.text, text, doc.format));
}

function fill(doc: LeaseDocument, changes: Answers) {
  return updateLeaseFields(doc, { ...doc.lease, answers: { ...doc.lease.answers, ...changes } });
}

it("keeps equal amounts separate when editing in either direction and moving paragraphs", () => {
  let doc = edit(draft(), "12000", "12500");
  expect(doc.lease.answers.rent).toBe("12500");
  doc = edit(doc, "Hyresobjekt", "Villkor\nEn egen rad.\n\nHyresobjekt");
  doc = fill(doc, { deposit: "1000", rent: "12700", identity: "123456-7890" });
  expect(doc.text).toContain("Månadshyra i SEK • 12700");
  expect(doc.text).toContain("Deposition i SEK • 1000");
  expect(doc.text).toContain("En egen rad.");
  expect(doc.text).toContain("Test AB\n123456-7890");
});

it("preserves a manually written clause through later field changes and reconnects it on undo", () => {
  const custom = edit(draft(), "Ingen uppsägning", "Uppsägning");
  expect(custom.manual).toContain("period");
  const edited = fill(custom, { rent: "11900" });
  expect(edited.text).toContain("\nUppsägning i förtid");
  const undo = edit(edited, "Uppsägning i förtid", "Ingen uppsägning i förtid");
  expect(undo.manual).toEqual([]);
  expect(fill(undo, { start: "2027-01-02" }).text).toContain("Från och med 2027-01-02");
});

it("keeps the mailing recipient independent from any address written into the contract", () => {
  const edited = edit(draft(), "contact@example.test", "custom@example.test");
  expect(edited.person.email).toBe("contact@example.test");
  expect(edited.manual).toContain("email");
  const changed = updateLeaseFields(edited, edited.lease, { ...edited.person, email: "signer@example.test" });
  expect(changed.text).toContain("custom@example.test");
  expect(changed.text).not.toContain("signer@example.test");
});

it("keeps a blank linked field visible in the draft and allows retyping before blur", () => {
  const blank = edit(draft(), "556016-0680", "");
  expect(blank.lease.answers.identity).toBe("");
  const restored = fill(blank, {});
  expect(restored.text).toContain("Test AB\n[[Person- eller organisationsnummer]]");
  expect(restored.format).toEqual(clauseHeadings(restored.text));
  const retyped = edit(blank, "Test AB\n\n", "Test AB\n850101-1234\n");
  expect(retyped.lease.answers.identity).toBe("850101-1234");
});

it("does not copy arbitrary secrets into the email subject or reapply deleted data", () => {
  const edited = edit(draft(), "Exempelvägen 4", "Exempelvägen 4, portkod 1122");
  expect(leaseTitle(edited.lease)).not.toContain("1122");
  const removed = edit(edited, "Test AB\n556016-0680", "Ny avtalspart");
  expect(removed.lease.answers.identity).toBeUndefined();
  expect(fill(removed, { rent: "10000" }).text).not.toContain("556016-0680");
});
