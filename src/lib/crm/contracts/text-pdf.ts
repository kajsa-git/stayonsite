import { createHash } from "node:crypto";
import {
  PDFDocument, PDFFont, PDFHexString, PDFName, PDFOperator, PDFOperatorNames, PDFPage, StandardFonts, rgb,
} from "pdf-lib";
import { drawExtended, extraLetters } from "./pdf";
import { formatFlags, maxBytes, validFormatSpan, type FormatSpan, type Language } from "./types";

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
type Line = { display: string; source: string; from: number; to: number };
function glyphForWidth(char: string) {
  const extra = extraLetters.indexOf(char);
  return extra >= 0 ? "AaCcEeLlNnSsZzZz"[extra] : char === "\t" ? "    " : char;
}

function wrap(text: string, font: PDFFont, size: number, advances?: Float64Array): Line[] {
  let offset = 0;
  const lines: Line[] = [];
  const widths = new Map<string, number>();
  const paragraphs = text.split(/(\r\n|[\r\n\u2028\u2029])/);
  for (let p = 0; p < paragraphs.length; p += 2) {
    const paragraph = paragraphs[p];
    let start = 0, boundary = 0, used = 0;
    function emit(end: number, separator = "") {
      const raw = paragraph.slice(start, end);
      lines.push({ display: raw.replace(/\t/g, "    "), source: raw + separator, from: offset + start, to: offset + end });
      start = end;
      used = 0;
    }
    for (let i = 0; i < paragraph.length; i++) {
      const char = paragraph[i];
      if (!advances && !widths.has(char)) widths.set(char, font.widthOfTextAtSize(glyphForWidth(char), size));
      const advance = advances ? advances[offset + i] : widths.get(char)!;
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
    offset += paragraph.length + (paragraphs[p + 1]?.length ?? 0);
  }
  return lines;
}

function beginSource(page: PDFPage, source: string) {
  const actual = PDFHexString.fromText(source);
  page.pushOperators(PDFOperator.of(PDFOperatorNames.BeginMarkedContentSequence,
    [PDFName.of("Span"), `<< /ActualText ${actual} >>`]));
}

function draw(page: PDFPage, lines: Line[], y: number, font: PDFFont, size: number, lineHeight: number) {
  const source = lines.map(l => l.source).join("");
  const printed = lines.map(l => l.display);
  beginSource(page, source);
  if (Array.from(source).some(c => extraLetters.includes(c))) {
    drawExtended(page, printed, font, size, margin, y, lineHeight);
  } else {
    page.drawText(printed.join("\n"), { font, size, lineHeight, x: margin, y, color: ink });
  }
  page.pushOperators(PDFOperator.of(PDFOperatorNames.EndMarkedContent));
}

// Keep the plain renderer byte-for-byte compatible with signed documents.
// Commit to every span, including ordering, overlaps and invisible whitespace.
async function formattedBody(pdf: PDFDocument, text: string, spans: FormatSpan[], body: PDFFont, bold: PDFFont, top: number) {
  const schema = JSON.stringify(spans.map(({ from, to, kind }) => [from, to, kind]));
  const hash = createHash("sha256").update(schema).digest("hex");
  pdf.catalog.set(PDFName.of("StayOnSiteFormatSHA256"), PDFHexString.of(hash));

  const flags = formatFlags(text, spans);
  const fonts = [body, bold, await pdf.embedFont(StandardFonts.HelveticaOblique), await pdf.embedFont(StandardFonts.HelveticaBoldOblique)];
  const fontAt = (i: number) => fonts[(flags[i] & 2) | (flags[i] & 5 ? 1 : 0)];
  const sizeAt = (i: number) => flags[i] & 4 ? 15 : bodySize;
  const widths = new Map<string, number>();
  const advances = new Float64Array(text.length);
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (/[\r\n\u2028\u2029]/.test(char)) continue;
    const key = flags[i] + char;
    if (!widths.has(key)) widths.set(key, fontAt(i).widthOfTextAtSize(glyphForWidth(char), sizeAt(i)));
    advances[i] = widths.get(key)!;
  }

  const lines = wrap(text, body, bodySize, advances);
  const pages: { line: Line; y: number }[][] = [[]];
  let y = top;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const heading = !!(flags[line.from] & 4);
    if (heading) y -= 6;
    // Keep at least one following line with a heading where possible.
    if (y < (heading && i + 1 < lines.length ? 107 : 80)) {
      if (pages.length === 100) throw new TextError(tooLong);
      pages.push([]);
      y = 748;
    }
    pages[pages.length - 1].push({ line, y });
    y -= heading ? 21 : leading;
  }

  function paint(page: PDFPage, pageNumber: number) {
    const rows = pages[pageNumber];
    beginSource(page, rows.map(row => row.line.source).join(""));
    for (const { line, y } of rows) {
      let x = margin;
      for (let i = line.from; i < line.to;) {
        const start = i;
        let advance = 0;
        while (i < line.to && flags[i] === flags[start]) advance += advances[i++];
        const run = text.slice(start, i).replace(/\t/g, "    ");
        const font = fontAt(start);
        const size = sizeAt(start);
        if (Array.from(run).some(c => extraLetters.includes(c))) drawExtended(page, [run], font, size, x, y);
        else page.drawText(run, { font, size, x, y, color: ink });
        x += advance;
      }
    }
    page.pushOperators(PDFOperator.of(PDFOperatorNames.EndMarkedContent));
  }
  return { count: pages.length, paint };
}

export async function textPdf(title: string, text: string, language: Language, format?: FormatSpan[]): Promise<Uint8Array> {
  try {
    if (!title.trim() || title.length > 140 || /[\r\n\u2028\u2029]/.test(title)) {
      throw new TextError("Ange en rubrik på högst 140 tecken på en rad.");
    }
    if (!text.trim()) throw new TextError("Skriv eller klistra in avtalstexten.");
    if (text.length > 40_000) throw new TextError("Avtalstexten får innehålla högst 40 000 tecken.");

    if (format !== undefined && (!Array.isArray(format) || format.length > 1000 ||
        format.some(span => !validFormatSpan(text, span)))) {
      throw new TextError("Kontrollera formateringen. Markera en hel rad för en rubrik och använd högst 1 000 markeringar.");
    }

    // No implicit creation timestamp. Identical reviewed input produces identical bytes.
    const pdf = await PDFDocument.create({ updateMetadata: false });
    const body = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    checkCharacters(title + text, body);
    pdf.setTitle(title);
    pdf.setLanguage(language);
    pdf.setProducer("StayOnSite");
    const heading = wrap(title, bold, 22);
    const firstBaseline = 700 - (heading.length - 1) * 26;
    const rich = format !== undefined ? await formattedBody(pdf, text, format, body, bold, firstBaseline) : undefined;
    const lines = rich ? [] : wrap(text, body, bodySize);
    const firstCount = Math.floor((firstBaseline - 80) / leading) + 1;
    const laterCount = Math.floor((748 - 80) / leading) + 1;
    const total = rich?.count ?? 1 + Math.ceil(Math.max(0, lines.length - firstCount) / laterCount);
    if (total > 100) throw new TextError(tooLong);

    let offset = 0;
    for (let i = 0; i < total; i++) {
      const page = pdf.addPage([595, 842]);
      page.drawRectangle({ x: margin, y: 792, width: 22, height: 3, color: rgb(1, 0.39, 0) });
      page.drawText("StayOnSite", { x: margin + 30, y: 790, font: bold, size: 10, color: ink });
      if (i === 0) draw(page, heading, 736, bold, 22, 26);
      const count = i === 0 ? firstCount : laterCount;
      if (rich) rich.paint(page, i);
      else draw(page, lines.slice(offset, offset + count), i === 0 ? firstBaseline : 748, body, bodySize, leading);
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
