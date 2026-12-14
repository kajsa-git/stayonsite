import {
  PDFDocument, PDFFont, PDFHexString, PDFName, PDFOperator, PDFOperatorNames, PDFPage, StandardFonts, rgb,
} from "pdf-lib";
import { drawExtended, extraLetters } from "./pdf";
import { maxBytes, type Language } from "./types";

const margin = 56;
const width = 595 - 2 * margin;
const bodySize = 11;
const leading = 16;
const ink = rgb(0.08, 0.17, 0.25);
const muted = rgb(0.3, 0.37, 0.43);
const tooLong = "Avtalet får innehålla högst 100 sidor. Korta texten eller ta bort tomma rader.";

class TextError extends Error {}

function checkCharacters(value: string, font: PDFFont) {
  const available = new Set(font.getCharacterSet());
  const missing = new Set<string>();
  for (const char of value) {
    const point = char.codePointAt(0)!;
    if (available.has(point) || extraLetters.includes(char) || "\r\n\t\u2028\u2029".includes(char)) continue;
    const code = "U+" + point.toString(16).padStart(4, "0").toUpperCase();
    missing.add(/[\p{C}\p{Z}]/u.test(char) ? code : `”${char}” (${code})`);
    if (missing.size === 4) break;
  }
  if (missing.size) {
    throw new TextError(`PDF-filen kan inte visa ${[...missing].join(", ")}. Byt ut dessa tecken eller ladda upp en färdig PDF.`);
  }
}

// Each printed line retains its exact source, including explicit line endings.
// Insert visual line breaks at spaces, splitting only words wider than a page.
type Line = { display: string; source: string };
function wrap(text: string, font: PDFFont, size: number): Line[] {
  const lines: Line[] = [];
  const widths = new Map<string, number>();
  const paragraphs = text.split(/(\r\n|[\r\n\u2028\u2029])/);
  for (let p = 0; p < paragraphs.length; p += 2) {
    const paragraph = paragraphs[p];
    let start = 0, boundary = 0, used = 0;
    function emit(end: number, separator = "") {
      const raw = paragraph.slice(start, end);
      lines.push({ display: raw.replace(/\t/g, "    "), source: raw + separator });
      start = end;
      used = 0;
    }
    for (let i = 0; i < paragraph.length; i++) {
      const char = paragraph[i];
      if (!widths.has(char)) {
        const extra = extraLetters.indexOf(char);
        const glyph = extra >= 0 ? "AaCcEeLlNnSsZzZz"[extra] : char === "\t" ? "    " : char;
        widths.set(char, font.widthOfTextAtSize(glyph, size));
      }
      const advance = widths.get(char)!;
      const space = char === " " || char === "\t";
      if (used + advance > width) {
        emit(!space && boundary > start ? boundary : i);
        i = start - 1;
        continue;
      }
      used += advance;
      if (space) boundary = i + 1;
    }
    emit(paragraph.length, paragraphs[p + 1]);
  }
  return lines;
}

function draw(page: PDFPage, lines: Line[], y: number, font: PDFFont, size: number, lineHeight: number) {
  const source = lines.map(l => l.source).join("");
  const printed = lines.map(l => l.display);
  const actual = PDFHexString.fromText(source);
  page.pushOperators(PDFOperator.of(PDFOperatorNames.BeginMarkedContentSequence,
    [PDFName.of("Span"), `<< /ActualText ${actual} >>`]));
  if (Array.from(source).some(c => extraLetters.includes(c))) {
    drawExtended(page, printed, font, size, margin, y, lineHeight);
  } else {
    page.drawText(printed.join("\n"), { font, size, lineHeight, x: margin, y, color: ink });
  }
  page.pushOperators(PDFOperator.of(PDFOperatorNames.EndMarkedContent));
}

export async function textPdf(title: string, text: string, language: Language): Promise<Uint8Array> {
  try {
    if (!title.trim() || title.length > 140 || /[\r\n\u2028\u2029]/.test(title)) {
      throw new TextError("Ange en rubrik på högst 140 tecken på en rad.");
    }
    if (!text.trim()) throw new TextError("Skriv eller klistra in avtalstexten.");
    if (text.length > 40_000) throw new TextError("Avtalstexten får innehålla högst 40 000 tecken.");

    // No implicit creation timestamp. Identical reviewed input produces identical bytes.
    const pdf = await PDFDocument.create({ updateMetadata: false });
    const body = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    checkCharacters(title + text, body);
    pdf.setTitle(title);
    pdf.setLanguage(language);
    pdf.setProducer("StayOnSite");
    const heading = wrap(title, bold, 22);
    const lines = wrap(text, body, bodySize);
    const firstBaseline = 700 - (heading.length - 1) * 26;
    const firstCount = Math.floor((firstBaseline - 80) / leading) + 1;
    const laterCount = Math.floor((748 - 80) / leading) + 1;
    const total = 1 + Math.ceil(Math.max(0, lines.length - firstCount) / laterCount);
    if (total > 100) throw new TextError(tooLong);

    let offset = 0;
    for (let i = 0; i < total; i++) {
      const page = pdf.addPage([595, 842]);
      page.drawRectangle({ x: margin, y: 792, width: 22, height: 3, color: rgb(1, 0.39, 0) });
      page.drawText("StayOnSite", { x: margin + 30, y: 790, font: bold, size: 10, color: ink });
      if (i === 0) draw(page, heading, 736, bold, 22, 26);
      const count = i === 0 ? firstCount : laterCount;
      draw(page, lines.slice(offset, offset + count), i === 0 ? firstBaseline : 748, body, bodySize, leading);
      offset += count;

      page.drawLine({ start: { x: margin, y: 58 }, end: { x: margin + width, y: 58 }, thickness: 0.6, color: rgb(0.83, 0.86, 0.89) });
      const label = `${language === "sv" ? "Sida" : "Page"} ${i + 1} / ${total}`;
      page.drawText(label, { x: margin + width - body.widthOfTextAtSize(label, 9), y: 38, font: body, size: 9, color: muted });
    }

    const bytes = await pdf.save({ objectsPerTick: Infinity });
    if (bytes.length > maxBytes) throw new TextError("PDF-filen får vara högst 5 MB.");
    return bytes;
  } catch (error) {
    if (error instanceof TextError) throw error;
    throw new TextError("Det gick inte att skapa avtalet. Kontrollera texten eller ladda upp en färdig PDF.");
  }
}
