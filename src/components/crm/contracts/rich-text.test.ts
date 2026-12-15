import { expect, it } from "vitest";
import { formatFlags, validFormatSpan, type FormatSpan } from "@/lib/crm/contracts/types";
import { leases } from "@/lib/crm/contracts/lease-templates";
import { adjustFormat, clauseHeadings, editorDocument, readDocument } from "./rich-text";
import { leaseText, startLease } from "./lease";
import { parseText, termErrors } from "./term-fields";

it("bevarar svensk text, listnummer, överlappande markeringar och tomma rader vid återöppning", () => {
  const text = "Hyra\n\n• Öppet\n• Stängt\n3. Först\n4. Sist\n7. Annat\n\n<em>Text</em>\n";
  const format: FormatSpan[] = [
    { kind: "heading", from: 0, to: 4 }, { kind: "bold", from: 8, to: 13 }, { kind: "italic", from: 9, to: 12 },
  ];
  const doc = editorDocument(text, format);
  expect(doc.content?.filter(b => b.type === "orderedList").map(b => b.attrs?.start)).toEqual([3, 7]);
  expect(doc.content?.find(b => b.type === "bulletList")?.content).toHaveLength(2);
  const reopened = readDocument(doc);
  expect(reopened.text).toBe(text);
  expect(formatFlags(text, reopened.format)).toEqual(formatFlags(text, format));
});

it.each(["landlord", "tenant"] as const)("bevarar rubriker i %s när hyra fylls i före ett annat stycke", party => {
  const text = leaseText(leases[party], startLease(party), { name: "Anna A", email: "anna@example.com" });
  const marked = clauseHeadings(text);
  expect(marked.length).toBeGreaterThan(12);
  expect(marked.every(span => validFormatSpan(text, span))).toBe(true);
  const changed = text.replace("[[Månadshyra i SEK]]", "15 000");
  const next = adjustFormat(text, changed, marked);
  expect(next).toEqual(clauseHeadings(changed));
  expect(readDocument(editorDocument(changed, next))).toEqual({ text: changed, format: next });
});

it("kontrollerar återstående fält även när utkastet kommer från Windows", () => {
  const blocks = parseText("Hyrestid\r\n[[Startdatum]] – [[Slutdatum]]\r\n\r\nHyra\r\n[[Månadshyra i SEK]]");
  expect(blocks).toHaveLength(2);
  expect(termErrors(blocks)).toEqual({});
  blocks[0].fields[0].value = "2027-01-02";
  blocks[0].fields[1].value = "2027-01-01";
  blocks[1].fields[0].value = "-200";
  expect(Object.keys(termErrors(blocks)).sort()).toEqual(["term-0-1", "term-1-0"]);
  blocks[0].fields[1].value = "2027-02-01";
  blocks[1].fields[0].value = "12 000 exkl. 12 % moms";
  expect(termErrors(blocks)).toEqual({});
});
