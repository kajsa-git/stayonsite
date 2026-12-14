"use client";

import { useRef, useState } from "react";
import { BookOpen, ChevronDown, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Language } from "@/lib/crm/contracts/types";
import { PdfPages } from "./PdfPages";

// Treat a short first line of a paragraph as its heading. Keep every line,
// including numbering, free text and unknown headings, in the original order.
function ReadingText({ text, language }: { text: string; language: Language }) {
  const sections = text.split(/\r?\n(?:[ \t]*\r?\n)+/).map((part, index) => {
    const [first, ...rest] = part.split(/\r?\n/);
    const heading = rest.length && first.trim() && first.length <= 95 && !/[.!?;]\s*$/.test(first);
    return { index, heading: heading ? first : "", body: heading ? rest.join("\n") : part };
  });
  const headings = sections.filter(s => s.heading);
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
                const section = document.getElementById("clause-" + s.index);
                section?.focus({ preventScroll: true });
                section?.scrollIntoView?.({ block: "start" });
              }}>{s.heading}</button>)}
          </div>
        </details>
      )}
      <div className="flex flex-col gap-6">
        {sections.map(s => (
          <section key={s.index} tabIndex={-1} id={"clause-" + s.index} className="scroll-mt-5 outline-none">
            {s.heading && <h2 className="mb-2 whitespace-pre-wrap text-lg font-semibold leading-snug text-primary sm:text-xl">{s.heading}</h2>}
            <p className="whitespace-pre-wrap text-base leading-7 sm:text-[17px] sm:leading-8">{s.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}

export function AgreementReader({ file, language, text, controls }: {
  file: Blob;
  language: Language;
  text?: string;
  controls?: React.ReactNode;
}) {
  const [pdf, setPdf] = useState(false);
  const reader = useRef<HTMLDivElement>(null);
  const sv = language === "sv";
  const web = !!text && !pdf;
  return (
    <div ref={reader} className="flex min-w-0 scroll-mt-5 flex-col gap-5">
      {web && <ReadingText text={text} language={language} />}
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
