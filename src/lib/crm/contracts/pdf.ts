import { createHash } from "node:crypto";
import {
  PDFArray, PDFDict, PDFDocument, PDFFont, PDFHexString, PDFName, PDFObject,
  PDFOperator, PDFOperatorNames, PDFPage, PDFPageLeaf, PDFPageTree, PDFStream,
  PDFString, StandardFonts, beginText, degrees, endText, popGraphicsState, pushGraphicsState,
  rgb, setFillingRgbColor, setFontAndSize, setTextMatrix, showText,
} from "pdf-lib";
import { acceptanceText, maxBytes, maxSigners, type Contract } from "./types";

const invalid = "Välj en läsbar PDF med 1–100 sidor utan lösenord.";
const interactive = "Välj en vanlig PDF utan formulär, aktiva funktioner, bilagor eller tidigare underskrifter. Exportera vid behov ett nytt original som PDF.";
const receipt = PDFName.of("StayOnSiteReceipt");

function key(name: PDFName) {
  return name.decodeText().replace(/#([a-f0-9]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

// Check parsed dictionaries, including nested objects and compressed object
// streams. A byte search alone would miss e.g. escaped PDF names.
const blockedKeys = new Set([
  "AA", "JS", "JavaScript", "AcroForm", "XFA", "ByteRange", "SigFlags", "Perms",
  "EmbeddedFiles", "EF", "RichMediaContent", "3DD", "StayOnSiteReceipt",
]);
const blockedValues = new Set([
  "JavaScript", "Launch", "GoToR", "GoToE", "SubmitForm", "ImportData", "ResetForm",
  "Rendition", "RichMediaExecute", "Movie", "Sound", "RichMedia", "3D", "Screen",
  "EmbeddedFile", "FileAttachment", "Filespec", "Widget", "Sig", "DocTimeStamp",
]);

function checkObject(object: PDFObject) {
  if (object instanceof PDFStream) return checkObject(object.dict);
  if (object instanceof PDFArray) return object.asArray().forEach(checkObject);
  if (!(object instanceof PDFDict)) return;
  for (const [k, child] of object.entries()) {
    const field = key(k);
    if (blockedKeys.has(field)) throw new Error(interactive);
    const value = object.lookup(k);
    if (field === "OpenAction" && !(value instanceof PDFArray)) throw new Error(interactive);
    if (["Type", "Subtype", "FT", "S"].includes(field) && value instanceof PDFName) {
      const action = key(value);
      if (blockedValues.has(action)) throw new Error(interactive);
      if (field === "S" && action === "URI") {
        const url = object.lookup(PDFName.of("URI"));
        if (!(url instanceof PDFString || url instanceof PDFHexString) ||
          !/^(?:https?:\/\/|mailto:|tel:)/i.test(url.decodeText())) throw new Error(interactive);
      }
    }
    // Every indirect reference is inspected separately, never recurse into cycles.
    checkObject(child);
  }
}

// Check counts and parent links before pdf-lib traverses the page tree or
// appends a receipt. A dishonest /Count could otherwise put it between pages.
function checkPages(tree: PDFPageTree, seen = new Set<PDFDict>()): number {
  if (!(tree instanceof PDFPageTree) || seen.has(tree) || seen.size > 500) throw new Error(invalid);
  seen.add(tree);
  const children = tree.Kids();
  let count = 0;
  for (let i = 0; i < children.size(); i++) {
    const child = children.lookup(i);
    if (!(child instanceof PDFPageLeaf || child instanceof PDFPageTree) ||
      seen.has(child) || child.Parent() !== tree) throw new Error(invalid);
    if (child instanceof PDFPageTree) count += checkPages(child, seen);
    else {
      seen.add(child);
      count++;
    }
    if (count > 100) throw new Error(invalid);
  }
  if (!count || count !== tree.Count().asNumber()) throw new Error(invalid);
  return count;
}

async function loadOriginal(bytes: Uint8Array) {
  if (bytes.length > maxBytes || !/^%PDF-(1\.[0-7]|2\.0)\s/.test(Buffer.from(bytes.subarray(0, 10)).toString()) ||
    !/startxref\s+\d+\s+%%EOF\s*$/.test(Buffer.from(bytes.subarray(-128)).toString())) throw new Error(invalid);
  try {
    const doc = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true, parseSpeed: Infinity });
    for (const [, object] of doc.context.enumerateIndirectObjects()) checkObject(object);
    const tree = doc.catalog.Pages();
    if (tree.Parent()) throw new Error(invalid);
    checkPages(tree);
    for (const page of doc.getPages()) {
      const { width, height } = page.getSize();
      if (!(width > 0 && height > 0)) throw new Error(invalid);
    }
    return doc;
  } catch (error) {
    if (error instanceof Error && error.message === interactive) throw error;
    throw new Error(invalid);
  }
}

export async function validatePdf(bytes: Uint8Array): Promise<void> {
  await loadOriginal(bytes);
}

const ink = rgb(0.08, 0.17, 0.25);
const muted = rgb(0.3, 0.37, 0.43);
const rule = rgb(0.83, 0.86, 0.89);
const orange = rgb(1, 0.39, 0);
const left = 44;
const right = 551;
const width = right - left;

function utc(value: string) {
  return new Date(value).toISOString().replace("T", " ").replace("Z", " UTC");
}

// The standard Helvetica glyph set includes these Polish letters, but the
// WinAnsi encoding omits them. Map them to unused character codes 1–16.
export const extraLetters = "ĄąĆćĘęŁłŃńŚśŹźŻż";
const glyphNames = [
  "Aogonek", "aogonek", "Cacute", "cacute", "Eogonek", "eogonek", "Lslash", "lslash",
  "Nacute", "nacute", "Sacute", "sacute", "Zacute", "zacute", "Zdotaccent", "zdotaccent",
];

export function drawExtended(page: PDFPage, lines: string[], font: PDFFont, size: number, x: number, y: number, lineHeight = size + 3) {
  const ctx = page.doc.context;
  const encoding = ctx.obj({ Type: "Encoding", BaseEncoding: "WinAnsiEncoding", Differences: [1, ...glyphNames] });
  const ref = ctx.register(ctx.obj({ Type: "Font", Subtype: "Type1", BaseFont: font.name, Encoding: encoding }));
  const resource = page.node.newFontDictionary(font.name, ref);
  page.pushOperators(pushGraphicsState(), beginText(), setFontAndSize(resource, size), setFillingRgbColor(ink.red, ink.green, ink.blue));
  lines.forEach((line, i) => {
    const hex = Array.from(line, char => {
      const extra = extraLetters.indexOf(char);
      return extra < 0 ? font.encodeText(char).asString() : (extra + 1).toString(16).padStart(2, "0").toUpperCase();
    }).join("");
    page.pushOperators(setTextMatrix(1, 0, 0, 1, x, y - i * lineHeight), showText(PDFHexString.of(hex)));
  });
  page.pushOperators(endText(), popGraphicsState());
}

// Keep the exact UTF-16 string as ActualText. Show missing glyphs using
// unambiguous Unicode escapes, never substituting or discarding a letter.
function field(text: string, font: PDFFont, size: number, maxWidth: number) {
  const available = new Set(font.getCharacterSet());
  const lines = [""];
  let length = 0;
  for (const char of text) {
    const point = char.codePointAt(0)!;
    const extra = extraLetters.indexOf(char);
    const glyph = char === "\\" ? "\\\\" : extra >= 0 || (available.has(point) && point >= 32)
      ? char : "\\u{" + point.toString(16).toUpperCase() + "}";
    const advance = font.widthOfTextAtSize(extra < 0 ? glyph : "AaCcEeLlNnSsZzZz"[extra], size);
    if (length + advance > maxWidth) {
      lines.push("");
      length = 0;
    }
    lines[lines.length - 1] += glyph;
    length += advance;
  }
  return {
    height: lines.length * (size + 3),
    escaped: lines.join("") !== text,
    draw(page: PDFPage, x: number, y: number) {
      const actual = PDFHexString.fromText(text);
      page.pushOperators(PDFOperator.of(PDFOperatorNames.BeginMarkedContentSequence,
        [PDFName.of("Span"), `<< /ActualText ${actual} >>`]));
      if (Array.from(text).some(c => extraLetters.includes(c))) drawExtended(page, lines, font, size, x, y);
      else page.drawText(lines.join("\n"), { x, y, size, lineHeight: size + 3, font, color: ink });
      page.pushOperators(PDFOperator.of(PDFOperatorNames.EndMarkedContent));
    },
  };
}

export async function signedPdf(bytes: Uint8Array, contract: Contract): Promise<Uint8Array> {
  if (contract.status !== "completed" || !contract.completedAt || !contract.signers.length ||
    contract.signers.length > maxSigners || contract.signers.some(s => !s.signedAt) ||
    createHash("sha256").update(bytes).digest("hex") !== contract.sha256) {
    throw new Error("Avtalet är ofullständigt eller stämmer inte med originalet.");
  }

  const doc = await loadOriginal(bytes);
  const sv = contract.language === "sv";
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const mono = await doc.embedFont(StandardFonts.Courier);
  const title = field(contract.title, bold, 13, width);
  const rows = contract.signers.map(s => ({
    name: field(s.name, bold, 11, width - 32),
    email: field(s.email, regular, 10, width - 32),
    time: utc(s.signedAt!),
  }));
  const escaped = title.escaped || rows.some(row => row.name.escaped || row.email.escaped);
  doc.catalog.set(receipt, PDFHexString.fromText(contract.id));
  doc.setModificationDate(new Date(contract.completedAt));
  const pages: PDFPage[] = [];

  function header() {
    const page = doc.addPage([595, 842]);
    // A scanned agreement may set inherited page attributes at the root.
    page.setRotation(degrees(0));
    page.setCropBox(0, 0, 595, 842);
    pages.push(page);
    const text = (value: string, y: number, size = 10, font = regular, color = ink) =>
      page.drawText(value, { x: left, y, font, size, color });
    page.drawRectangle({ x: left, y: 799, width: 35, height: 4, color: orange });
    text("StayOnSite", 776, 15, bold);
    const complete = (sv ? "Klart " : "Completed ") + utc(contract.completedAt!);
    page.drawText(complete, { x: right - regular.widthOfTextAtSize(complete, 10), y: 777, font: regular, size: 10, color: muted });
    text(sv ? "Signeringsintyg" : "Signing record", 729, 27, bold);
    if (pages.length === 1) title.draw(page, left, 700);
    const y = pages.length === 1 ? 700 - title.height : 700;
    text((sv ? "Avtals-ID  " : "Agreement ID  ") + contract.id, y - 5, 10, regular, muted);
    text(sv ? "Originalets kontrollsumma (SHA-256)" : "Original document checksum (SHA-256)", y - 35, 10, bold);
    text(contract.sha256, y - 52, 11, mono);
    text(sv ? "Jämför med den separata originalfilen. Kopian med detta intyg har en annan kontrollsumma."
      : "Compare with the separate original file. This copy includes the signing record and has a different checksum.", y - 68, 9, regular, muted);
    text(sv ? "Personlig länk och engångskod via mejl" : "Personal link and one-time code by email", y - 101, 12, bold);
    text(acceptanceText(contract.language), y - 120, 10);
    text((sv ? "Underskrifter" : "Signatures") + `  (${rows.length})`, y - 157, 13, bold);
    return { page, y: y - 172 };
  }

  let { page, y } = header();
  for (const [index, row] of rows.entries()) {
    const height = row.name.height + row.email.height + 35;
    if (y - height < 82) ({ page, y } = header());
    page.drawLine({ start: { x: left, y }, end: { x: right, y }, thickness: 0.7, color: rule });
    page.drawText(String(index + 1).padStart(2, "0"), { x: left, y: y - 19, font: bold, size: 10, color: muted });
    row.name.draw(page, left + 32, y - 19);
    row.email.draw(page, left + 32, y - 19 - row.name.height);
    y -= height;
    page.drawText((sv ? "Signerad  " : "Signed  ") + row.time, { x: left + 32, y: y + 9, font: regular, size: 9, color: muted });
  }

  pages.forEach((sheet, index) => {
    if (escaped) sheet.drawText(sv ? "Tecken som saknas i typsnittet visas med Unicode-kod, t.ex. \\u{410}."
      : "Characters missing from the font are shown as Unicode codes, e.g. \\u{410}.",
    { x: left, y: 63, size: 9, font: regular, color: muted });
    sheet.drawLine({ start: { x: left, y: 50 }, end: { x: right, y: 50 }, thickness: 0.7, color: rule });
    sheet.drawText("StayOnSite", { x: left, y: 31, font: bold, size: 9, color: muted });
    sheet.drawText(`${index + 1} / ${pages.length}`, { x: right - 25, y: 31, font: regular, size: 9, color: muted });
  });
  return doc.save({ updateFieldAppearances: false, objectsPerTick: Infinity });
}
