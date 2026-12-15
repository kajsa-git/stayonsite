import { decodePDFRawStream, PDFArray, PDFDocument, PDFHexString, PDFRawStream } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { validatePdf } from "./pdf";
import { textPdf } from "./text-pdf";
import { digest } from "./store";
import { formatFlags, type FormatSpan } from "./types";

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

  it("keeps the legacy hash and distinguishes absent, empty and visually equivalent markup", async () => {
    const text = "Åsa, Örjan och Łukasz";
    const plain = await textPdf("Bostad", text, "sv");
    expect(digest(plain)).toBe("9cd2bb2c5c1c0f665f022529dab69b77b40f3f71705458f34d1a44f7c5697f4f");
    const empty = await textPdf("Bostad", text, "sv", []);
    expect(digest(empty)).not.toBe(digest(plain));
    const span = { from: 0, to: text.length, kind: "heading" } as const;
    const rich = await textPdf("Bostad", text, "sv", [span]);
    const same = await textPdf("Bostad", text, "sv", [{ kind: "heading", to: text.length, from: 0 }]);
    expect(rich).toEqual(same);
    const duplicate = await textPdf("Bostad", text, "sv", [span, span]);
    expect(digest(duplicate)).not.toBe(digest(rich));
    expect(stream(await PDFDocument.load(rich), 0)).toEqual(stream(await PDFDocument.load(duplicate), 0));
  });

  it("draws full-line headings and intersecting bold/italic runs with the original copyable source", async () => {
    const text = "Rubrik\n• abcdef\n\n  Łukasz\t• Åmål";
    const spans: FormatSpan[] = [
      { from: 0, to: 6, kind: "heading" }, { from: 9, to: 13, kind: "bold" }, { from: 11, to: 15, kind: "italic" },
    ];
    const pdf = await textPdf("Avtal", text, "sv", spans);
    await expect(validatePdf(pdf)).resolves.toBeUndefined();
    const page = stream(await PDFDocument.load(pdf), 0);
    expect(source(page)).toBe("Avtal" + text);
    expect(displayLines(page)).toEqual(expect.arrayContaining(["Rubrik", "ab", "cd", "ef"]));
    expect(page).toMatch(/Helvetica-Bold-\d+ 15 Tf/);
    expect(page).toMatch(/Helvetica-Bold-\d+ 11 Tf/);
    expect(page).toMatch(/Helvetica-BoldOblique-\d+ 11 Tf/);
    expect(page).toMatch(/Helvetica-Oblique-\d+ 11 Tf/);
    expect([...formatFlags(text, spans).slice(9, 15)]).toEqual([1, 1, 3, 3, 2, 2]);
  });

  it("wraps marked text over pages with no source loss and enforces the page limit", async () => {
    const text = "W".repeat(40_000);
    const doc = await PDFDocument.load(await textPdf("Avtal", text, "sv", [
      { from: 0, to: 39_999, kind: "bold" }, { from: 20, to: text.length, kind: "italic" },
    ]));
    const pages = doc.getPages().map((_, i) => stream(doc, i));
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.map(source).join("")).toBe("Avtal" + text);
    expect(pages.flatMap((page, i) => displayLines(page).slice(i === 0 ? 2 : 1, -1)).join("")).toBe(text);
    await expect(textPdf("Avtal", "rad\n".repeat(4300), "sv", [])).rejects.toThrow("100 sidor");
  });

  it("ignores invalid browser ranges while rejecting partial lines on PDF creation", async () => {
    const invalid: FormatSpan[] = [
      { from: 0, to: 2, kind: "italic" }, { from: 2, to: 3, kind: "bold" },
      { from: -1, to: 4, kind: "bold" }, { from: 3, to: 8, kind: "heading" },
    ];
    expect([...formatFlags("a😀b", invalid)]).toEqual([0, 0, 0, 0]);
    await expect(textPdf("Avtal", "A\nB", "sv", [{ from: 0, to: 3, kind: "heading" }])).rejects.toThrow("formateringen");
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
