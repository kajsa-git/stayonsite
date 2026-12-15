"use client";

import { Fragment, useId, useRef, useState, type ReactNode } from "react";
import { BookOpen, ChevronDown, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatFlags, type FormatSpan, type Language } from "@/lib/crm/contracts/types";
import { PdfPages } from "./PdfPages";

// Older text agreements had no explicit styles. Keep their paragraph layout.
function plainDocument(text: string, prefix: string) {
  const sections = text.split(/\r?\n(?:[ \t]*\r?\n)+/).map((part, index) => {
    const [first, ...rest] = part.split(/\r?\n/);
    const heading = rest.length && first.trim() && first.length <= 95 && !/[.!?;]\s*$/.test(first);
    return { index, heading: heading ? first : "", body: heading ? rest.join("\n") : part };
  });
  return {
    headings: sections.filter(s => s.heading),
    content: (
      <div className="flex flex-col gap-6">
        {sections.map(s => (
          <section key={s.index} tabIndex={-1} id={prefix + s.index} className="scroll-mt-20 outline-none">
            {s.heading && <h2 className="mb-2 whitespace-pre-wrap text-lg font-semibold leading-snug text-primary sm:text-xl">{s.heading}</h2>}
            <p className="whitespace-pre-wrap text-base leading-7 sm:text-[17px] sm:leading-8">{s.body}</p>
          </section>
        ))}
      </div>
    ),
  };
}

function formattedDocument(text: string, format: FormatSpan[], prefix: string) {
  const flags = formatFlags(text, format);
  const headings: { index: number; heading: string }[] = [];
  const parts: ReactNode[] = [];
  // Use the PDF renderer's UTF-16 offsets directly. Never parse markup or
  // reconstruct whitespace, including line endings and literal bullet points.
  let start = 0;
  while (start < text.length) {
    const heading = flags[start] & 4;
    const runs: ReactNode[] = [];
    let end = start;
    do {
      const from = end;
      const style = flags[from];
      while (end < text.length && flags[end] === style) end++;
      const value = text.slice(from, end);
      const run = style & 2 ? <em>{value}</em> : value;
      runs.push(style & 1 ? <strong key={from}>{run}</strong> : <Fragment key={from}>{run}</Fragment>);
    } while (end < text.length && (flags[end] & 4) === heading);

    if (heading) {
      headings.push({ index: start, heading: text.slice(start, end) });
      parts.push(
        <h2 key={start} tabIndex={-1} id={prefix + start}
          className="inline scroll-mt-20 text-lg font-bold leading-snug text-primary outline-none sm:text-xl">{runs}</h2>,
      );
    } else {
      parts.push(<Fragment key={start}>{runs}</Fragment>);
    }
    start = end;
  }
  return {
    headings,
    content: <div className="whitespace-pre-wrap text-base leading-7 sm:text-[17px] sm:leading-8">{parts}</div>,
  };
}

export function ReadingText({ text, language, format }: {
  text: string;
  language: Language;
  format?: FormatSpan[];
}) {
  const prefix = useId() + "-clause-";
  const { headings, content } = format ? formattedDocument(text, format, prefix) : plainDocument(text, prefix);
  return (
    <article lang={language} className="min-w-0 text-foreground [overflow-wrap:anywhere]">
      {headings.length >= 3 && (
        <details className="mb-6 rounded-lg border bg-muted/30 text-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3 font-medium">
            {language === "sv" ? "Hitta i avtalet" : "In this agreement"}<ChevronDown className="size-4" aria-hidden />
          </summary>
          <div className="grid gap-1 border-t p-2 sm:grid-cols-2">
            {headings.map(s => <button key={s.index} type="button" className="rounded px-2 py-2 text-left hover:bg-muted hover:underline"
              onClick={() => {
                const section = document.getElementById(prefix + s.index);
                section?.focus({ preventScroll: true });
                section?.scrollIntoView?.({ block: "start" });
              }}>{s.heading}</button>)}
          </div>
        </details>
      )}
      {content}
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
