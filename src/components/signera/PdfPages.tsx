"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist";
import pdfjsPackage from "pdfjs-dist/package.json";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type Language = "sv" | "en";
const labels = {
  sv: {
    page: (number: number, total: number) => `Sida ${number} av ${total}`,
    loading: "Visar PDF…",
    error: "Det gick inte att visa hela avtalet här. Försök igen eller välj Hämta PDF för att läsa det.",
    retry: "Försök igen",
    noText: "Sidan saknar läsbar text för skärmläsare.",
  },
  en: {
    page: (number: number, total: number) => `Page ${number} of ${total}`,
    loading: "Loading PDF…",
    error: "We couldn’t display the entire agreement here. Try again or choose Download PDF to read it.",
    retry: "Try again",
    noText: "This page has no text available for screen readers.",
  },
};

function Unavailable({ language, retry }: { language: Language; retry: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertDescription>{labels[language].error}</AlertDescription>
      <Button type="button" className="mt-3" variant="outline" onClick={retry}>{labels[language].retry}</Button>
    </Alert>
  );
}

type PageProps = {
  pdf: PDFDocumentProxy;
  number: number;
  language: Language;
  ratio: number;
};

function Page({ pdf, number, language, ratio }: PageProps) {
  const frame = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [aspectRatio, setAspectRatio] = useState(ratio);
  const [visible, setVisible] = useState(number === 1);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [text, setText] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const ui = labels[language];

  // Keep the measured space in the document when releasing an offscreen canvas.
  useEffect(() => {
    const element = frame.current!;
    const show = (next: boolean) => {
      setVisible(next);
      if (!next) setStatus(current => current === "ready" ? "loading" : current);
    };
    if (!window.IntersectionObserver) {
      const check = () => {
        const bounds = element.getBoundingClientRect();
        show(bounds.bottom >= -480 && bounds.top <= window.innerHeight + 480);
      };
      check();
      window.addEventListener("scroll", check, { passive: true });
      window.addEventListener("resize", check);
      return () => {
        window.removeEventListener("scroll", check);
        window.removeEventListener("resize", check);
      };
    }
    const observer = new IntersectionObserver(entries => show(entries[entries.length - 1].isIntersecting), {
      rootMargin: "480px 0px",
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const target = canvas.current;
    if (!visible || !target) return;
    let active = true;
    let page: PDFPageProxy | undefined;
    let task: RenderTask | undefined;
    async function draw(surface: HTMLCanvasElement) {
      page = await pdf.getPage(number);
      if (!active) return;
      const { width, height } = page.getViewport({ scale: 1 });
      setAspectRatio(width / height);
      // Render above the CSS resolution for pinch zoom, with a bounded bitmap.
      const pixels = Math.max(1200, surface.clientWidth * Math.max(2, window.devicePixelRatio));
      const scale = Math.min(pixels / width, 4000 / Math.max(width, height), Math.sqrt(4_000_000 / (width * height)));
      const viewport = page.getViewport({ scale });
      surface.width = Math.ceil(viewport.width);
      surface.height = Math.ceil(viewport.height);
      task = page.render({ canvas: surface, viewport });
      try {
        await task.promise;
      } finally {
        task = undefined;
      }
      if (!active) return;
      setStatus("ready");
      // A scan may have no text. Extraction must never hide a successfully rendered page.
      const content = await page.getTextContent().catch(() => null);
      if (active) setText(content?.items.map(item => "str" in item ? item.str : "").join(" ").trim() ?? "");
    }
    draw(target).catch(() => { if (active) setStatus("failed"); });
    return () => {
      active = false;
      task?.cancel();
      page?.cleanup();
      target.width = target.height = 0;
    };
  }, [pdf, number, visible, attempt]);

  return (
    <figure ref={frame} className="min-w-0">
      <figcaption className="mb-2 text-sm font-medium text-muted-foreground">
        <h3 className="text-sm font-medium">{ui.page(number, pdf.numPages)}</h3>
      </figcaption>
      {status === "failed" ? (
        <Unavailable language={language} retry={() => { setStatus("loading"); setAttempt(value => value + 1); }} />
      ) : (
        <div className="relative overflow-hidden rounded-sm border bg-white shadow-sm" style={{ aspectRatio }}>
          {visible && <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />}
          {status === "loading" && visible && (
            <p className="absolute inset-0 grid place-items-center bg-muted text-sm text-muted-foreground">{ui.loading}</p>
          )}
          {text !== undefined && <p className="sr-only">{text || ui.noText}</p>}
        </div>
      )}
    </figure>
  );
}

type Loaded = { file: Blob; pdf: PDFDocumentProxy; ratio: number } | { file: Blob; failed: true };

export function PdfPages({ file, language }: { file: Blob; language: Language }) {
  const [loaded, setLoaded] = useState<Loaded>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let task: PDFDocumentLoadingTask | undefined;
    async function open() {
      const base = `${window.location.origin}/avtal-pdf/${pdfjsPackage.version}/`;
      const path = base + "pdf.min.mjs";
      const pdfjs = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ path) as typeof import("pdfjs-dist");
      if (!active) return;
      pdfjs.GlobalWorkerOptions.workerSrc = base + "pdf.worker.min.mjs";
      const data = await file.arrayBuffer();
      if (!active) return;
      task = pdfjs.getDocument({
        data,
        cMapUrl: base + "cmaps/",
        standardFontDataUrl: base + "standard_fonts/",
        iccUrl: base + "iccs/",
        wasmUrl: base + "wasm/",
        stopAtErrors: true,
        canvasMaxAreaInBytes: 16 * 1024 * 1024,
      });
      const pdf = await task.promise;
      if (!active) return;
      const first = await pdf.getPage(1);
      const { width, height } = first.getViewport({ scale: 1 });
      if (active) setLoaded({ file, pdf, ratio: width / height });
    }
    open().catch(() => {
      if (!active) return;
      void task?.destroy().catch(() => {});
      task = undefined;
      setLoaded({ file, failed: true });
    });
    return () => {
      active = false;
      void task?.destroy().catch(() => {});
    };
  }, [file, attempt]);

  if (loaded?.file !== file) return <p role="status" className="py-8 text-center text-sm text-muted-foreground">{labels[language].loading}</p>;
  if ("failed" in loaded) return <Unavailable language={language} retry={() => { setLoaded(undefined); setAttempt(value => value + 1); }} />;
  const { pdf, ratio } = loaded;
  return (
    <div className="flex min-w-0 flex-col gap-6" lang={language}>
      {Array.from({ length: pdf.numPages }, (_, index) => (
        <Page key={index} pdf={pdf} number={index + 1} language={language} ratio={ratio} />
      ))}
    </div>
  );
}
