"use client";

import { Fragment, useRef, useState, type ReactNode } from "react";
import { BookOpen, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatFlags, type FormatSpan, type Language } from "@/lib/crm/contracts/types";
import { agreementTextStyle, isKeyHeading, keyLineStyle } from "./AgreementPaper";
import { PdfPages } from "./PdfPages";

// Older text agreements had no explicit styles. Keep their paragraph layout.
function plainDocument(text: string) {
  const sections = text.split(/\r?\n(?:[ \t]*\r?\n)+/).map((part, index) => {
    const [first, ...rest] = part.split(/\r?\n/);
    const heading = rest.length && first.trim() && first.length <= 95 && !/[.!?;]\s*$/.test(first);
    return { index, heading: heading ? first : "", body: heading ? rest.join("\n") : part };
  });
  return (
    <div className="flex flex-col gap-6">
      {sections.map(s => (
        <section key={s.index}>
          {s.heading && <h2 className="mb-2">{s.heading}</h2>}
          <p>{s.body}</p>
        </section>
      ))}
    </div>
  );
}

function formattedDocument(text: string, format: FormatSpan[]) {
  const flags = formatFlags(text, format);
  const parts: ReactNode[] = [];
  // Use the PDF renderer's UTF-16 offsets directly. Never parse markup or
  // reconstruct whitespace, including line endings and literal bullet points.
  let highlight = false;
  for (const match of text.matchAll(/([^\r\n\u2028\u2029]*)(\r\n|[\r\n\u2028\u2029]|$)/g)) {
    const [, line, separator] = match;
    if (!match[0]) break;
    const start = match.index;
    const heading = !!(flags[start] & 4);
    const runs: ReactNode[] = [];
    let end = start;
    while (end < start + line.length) {
      const from = end;
      const style = flags[from];
      while (end < start + line.length && flags[end] === style) end++;
      const value = text.slice(from, end);
      const run = style & 2 ? <em>{value}</em> : value;
      runs.push(style & 1 ? <strong key={from}>{run}</strong> : <Fragment key={from}>{run}</Fragment>);
    }

    parts.push(heading
      ? <h2 key={start} className="inline-block max-w-full align-top">{runs}</h2>
      : highlight && line.trim()
      ? <span key={start} data-agreement-key="" className={"inline-block w-full align-top " + keyLineStyle}>{runs}</span>
      : <Fragment key={start}>{runs}</Fragment>);
    if (separator) parts.push(separator);
    highlight = heading && isKeyHeading(line);
  }
  return parts;
}

export function ReadingText({ text, language, format }: {
  text: string;
  language: Language;
  format?: FormatSpan[];
}) {
  return (
    <article lang={language} className={agreementTextStyle}>
      {format ? formattedDocument(text, format) : plainDocument(text)}
    </article>
  );
}

export function AgreementReader({ file, language, text, format, controls }: {
  file: Blob;
  language: Language;
  text?: string;
  format?: FormatSpan[];
  controls?: React.ReactNode;
}) {
  const [pdf, setPdf] = useState(false);
  const reader = useRef<HTMLDivElement>(null);
  const sv = language === "sv";
  const web = !!text && !pdf;
  return (
    <div ref={reader} className="flex min-w-0 scroll-mt-20 flex-col gap-5">
      {web && <ReadingText text={text} language={language} format={format} />}
      {(controls || text) && <div className="flex flex-wrap items-center gap-2">
        {text && <Button type="button" variant="outline" size="sm" onClick={() => {
          setPdf(!pdf);
          requestAnimationFrame(() => reader.current?.scrollIntoView?.({ block: "start" }));
        }}>
          {pdf ? <BookOpen data-icon="inline-start" /> : <FileText data-icon="inline-start" />}
          {pdf ? (sv ? "Läs som webbsida" : "Read as web page") : (sv ? "Visa PDF" : "View PDF")}
        </Button>}
        {controls}
      </div>}
      {!web && <PdfPages file={file} language={language} />}
    </div>
  );
}
