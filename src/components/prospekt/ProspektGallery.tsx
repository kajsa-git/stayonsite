"use client";

import { galleryTranslations } from "@/data/gallery-translations";
import type { LocalizedString, Locale } from "@/types/localized";
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import { Expand } from "lucide-react";

// Visa två rader först så att mobilen inte förladdar alla bilder före ett klick.
const MAX_THUMBS = 6;

export function ProspektGallery({
  images,
  imageAlts,
  lang = "sv",
  imagesLabel,
  fullBleed = false,
  altBase,
}: {
  images: string[];
  imageAlts?: (LocalizedString | null)[];
  lang?: Locale;
  imagesLabel?: string;
  fullBleed?: boolean;
  /** Objektets namn — ger beskrivande alt-texter ("Villa i Figeholm (2/9)"). */
  altBase?: string;
}) {
  const opener = useRef<HTMLButtonElement | null>(null);
  const firstExtra = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState(false);
  const [startIndex, setStartIndex] = useState(0);
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (expanded) firstExtra.current?.scrollIntoView({ block: "nearest" });
  }, [expanded]);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setCurrent(api.selectedScrollSnap());
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  if (images.length === 0) return null;

  const openAt = (i: number, button: HTMLButtonElement) => {
    opener.current = button;
    setStartIndex(i);
    setCurrent(i);
    setOpen(true);
  };

  const [hero, ...rest] = images;
  const thumbnails = expanded ? rest : rest.slice(0, MAX_THUMBS);
  const hiddenCount = rest.length - thumbnails.length;
  const t = (key: keyof typeof galleryTranslations.sv) => galleryTranslations[lang][key];
  const altFor = (i: number) => imageAlts?.[i]?.[lang] || (altBase?.trim() ? `${altBase.trim()} (${i + 1}/${images.length})` : `${t("gallery.image")} ${i + 1}`);
  const buttonLabel = (i: number) => `${t("gallery.open")} ${i + 1}/${images.length}. ${altFor(i)}`;

  return (
    <>
      <div className="space-y-3">
        <button
          type="button"
          aria-label={buttonLabel(0)}
          onClick={(event) => openAt(0, event.currentTarget)}
          className={`group relative block w-full overflow-hidden bg-nordic-100 ${
            fullBleed ? "-mx-5 rounded-none" : "rounded-2xl border"
          }`}
        >
          <img src={hero} alt={altFor(0)} fetchPriority="high" className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
          <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
            <Expand className="h-3.5 w-3.5" />
            {imagesLabel ?? `${images.length} ${t("gallery.photos")}`}
          </span>
        </button>

        {rest.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {thumbnails.map((url, i) => {
              const showMore = hiddenCount > 0 && i === thumbnails.length - 1;
              return (
                <button
                  key={i}
                  ref={i === MAX_THUMBS ? firstExtra : undefined}
                  type="button"
                  aria-label={showMore ? `${t("gallery.showAll")} (${images.length})` : buttonLabel(i + 1)}
                  onClick={(event) => showMore ? setExpanded(true) : openAt(i + 1, event.currentTarget)}
                  className="group relative overflow-hidden rounded-xl border bg-nordic-100"
                >
                  {showMore && (
                    <span aria-hidden="true" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 bg-black/60 px-1 text-white">
                      <span className="text-xl font-semibold">+{hiddenCount}</span>
                      <span className="text-xs font-medium sm:text-sm">{t("gallery.showAll")}</span>
                    </span>
                  )}
                  <img
                    src={url.startsWith("/boenden/") && url.includes("?v=") ? `${url}&w=800` : url}
                    alt={altFor(i + 1)}
                    loading="lazy"
                    decoding="async"
                    className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          closeLabel={t("gallery.close")}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus(); }}
          className="max-w-4xl border-0 bg-transparent p-0 shadow-none [&>button]:rounded-full [&>button]:bg-black/60 [&>button]:p-3 [&>button]:text-white [&>button]:opacity-100"
        >
          <DialogTitle className="sr-only">{t("gallery.title")}</DialogTitle>
          <Carousel setApi={setApi} opts={{ startIndex, loop: true }} tabIndex={0} className="w-full min-w-0">
            <CarouselContent>
              {images.map((url, i) => (
                <CarouselItem key={i} className="flex items-center justify-center">
                  {(Math.abs(i - current) <= 1 || Math.abs(i - current) === images.length - 1) && (
                    <img src={url} alt={altFor(i)} className="max-h-[80vh] w-auto rounded-lg object-contain" />
                  )}
                </CarouselItem>
              ))}
            </CarouselContent>
            {images.length > 1 && (
              <>
                <CarouselPrevious aria-label={t("gallery.prev")} className="left-2 h-11 w-11 border-0 bg-white/90 text-nordic-900 shadow-md hover:bg-white" />
                <CarouselNext aria-label={t("gallery.next")} className="right-2 h-11 w-11 border-0 bg-white/90 text-nordic-900 shadow-md hover:bg-white" />
              </>
            )}
          </Carousel>
          <div aria-live="polite" aria-atomic="true" className="mt-3 text-center text-sm text-white/90">
            {current + 1} / {images.length}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
