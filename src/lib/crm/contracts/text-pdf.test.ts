import { decodePDFRawStream, PDFArray, PDFDocument, PDFHexString, PDFRawStream } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { validatePdf } from "./pdf";
import { textPdf } from "./text-pdf";

function stream(doc: PDFDocument, page: number) {
  const streams = doc.getPage(page).node.Contents() as PDFArray;
  return streams.asArray().map(ref => {
    const raw = doc.context.lookup(ref) as PDFRawStream;
    return Buffer.from(decodePDFRawStream(raw).decode()).toString("latin1");
  }).join("");
}

function displayLines(content: string) {
  return Array.from(content.matchAll(/<([0-9A-F]*)> Tj/g), m => Buffer.from(m[1], "hex").toString("latin1"));
}

function source(content: string) {
  return Array.from(content.matchAll(/\/ActualText <([0-9A-F]+)>/g), m => PDFHexString.of(m[1]).decodeText()).join("");
}

describe("avtal från egen text", () => {
  it("bevarar svensk text, indrag, stycken och originaltext för kopiering", async () => {
    const title = "Boende i Åmål";
    const text = "Första raden\r\n\r\n  Andra stycket\n\tÖvrigt 123 kr\n\nSista raden";
    const bytes = await textPdf(title, text, "sv");
    await expect(validatePdf(bytes)).resolves.toBeUndefined();
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getTitle()).toBe(title);
    const page = stream(doc, 0);
    expect(displayLines(page)).toEqual([
      "StayOnSite", title, "Första raden", "", "  Andra stycket", "    Övrigt 123 kr", "", "Sista raden", "Sida 1 / 1",
    ]);
    expect(source(page)).toBe(title + text);
  });

  it("radbryter vid ord, visar sidnummer och behåller polska namn", async () => {
    const title = "Housing in Umeå";
    const text = "Projektboende i Sverige för företagskunder. ".repeat(110) + "\nŁukasz Łódź • €";
    const doc = await PDFDocument.load(await textPdf(title, text, "en"));
    const pages = doc.getPages().map((_, i) => stream(doc, i));
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.map(source).join("")).toBe(title + text);
    expect(displayLines(pages[0])).toContain(title);
    expect(displayLines(pages[1])).not.toContain(title);
    for (const [i, page] of pages.entries()) {
      expect(displayLines(page)).toContain(`Page ${i + 1} / ${pages.length}`);
    }
    const first = displayLines(pages[0]).slice(2, -1);
    expect(first.every(line => line.endsWith(" "))).toBe(true);
  });

  it("bryter mycket långa ord utan att tappa eller lägga till tecken", async () => {
    const text = "W".repeat(40_000);
    const doc = await PDFDocument.load(await textPdf("Rubrik", text, "sv"));
    const pages = doc.getPages().map((_, i) => stream(doc, i));
    expect(pages.map(source).join("")).toBe("Rubrik" + text);
    const displayed = pages.flatMap((page, i) => displayLines(page).slice(i === 0 ? 2 : 1, -1));
    expect(displayed.join("")).toBe(text);
    expect(Math.max(...displayed.map(line => line.length))).toBeLessThan(48);
  });

  it("ger samma PDF-innehåll för samma indata", async () => {
    const first = await textPdf("Bostad", "Åsa, Örjan och Łukasz", "sv");
    const second = await textPdf("Bostad", "Åsa, Örjan och Łukasz", "sv");
    expect(first).toEqual(second);
  });

  it.each([
    ["", "Skriv eller klistra"],
    ["  \n ", "Skriv eller klistra"],
    ["a".repeat(40_001), "40 000"],
    ["rad\n".repeat(4300), "100 sidor"],
    ["Text med ✓", "✓"],
    ["Text med \u200b", "U+200B"],
    ["📝", "U+1F4DD"],
  ])("avvisar ogiltiga avtal med läsbart fel %#", async (text, error) => {
    await expect(textPdf("Avtal", text, "sv")).rejects.toThrow(error);
  });

  it("visar även fel för tecken som saknas i rubriken", async () => {
    await expect(textPdf("Avtal √", "Test", "sv")).rejects.toThrow("√");
  });
});
