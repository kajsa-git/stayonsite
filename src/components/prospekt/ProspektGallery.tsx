"use client";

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

// Högst två rader miniatyrer: resten nås i galleriet. Annars laddar mobilen alla
// bilder direkt (rutnätet hamnar inom webbläsarens förladdningsavstånd).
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
  const [open, setOpen] = useState(false);
  const [startIndex, setStartIndex] = useState(0);
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!api) return;
    setCurrent(api.selectedScrollSnap());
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
    setOpen(true);
  };

  const [hero, ...rest] = images;
  const words = {
    sv: { image: "Bild", open: "Förstora bild", gallery: "Bildgalleri", close: "Stäng", next: "Nästa bild", prev: "Föregående bild" },
    en: { image: "Photo", open: "Enlarge photo", gallery: "Photo gallery", close: "Close", next: "Next photo", prev: "Previous photo" },
    pl: { image: "Zdjęcie", open: "Powiększ zdjęcie", gallery: "Galeria zdjęć", close: "Zamknij", next: "Następne zdjęcie", prev: "Poprzednie zdjęcie" },
  }[lang];
  const altFor = (i: number) => imageAlts?.[i]?.[lang] || (altBase?.trim() ? `${altBase.trim()} (${i + 1}/${images.length})` : `${words.image} ${i + 1}`);
  const buttonLabel = (i: number) => `${words.open} ${i + 1}/${images.length}. ${altFor(i)}`;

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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={hero} alt={altFor(0)} fetchPriority="high" className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
          <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
            <Expand className="h-3.5 w-3.5" />
            {imagesLabel ?? `${images.length} bilder`}
          </span>
        </button>

        {rest.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {rest.slice(0, MAX_THUMBS).map((url, i) => (
              <button
                key={i}
                type="button"
                aria-label={buttonLabel(i + 1)}
                onClick={(event) => openAt(i + 1, event.currentTarget)}
                className="group relative overflow-hidden rounded-xl border bg-nordic-100"
              >
                {i === MAX_THUMBS - 1 && rest.length > MAX_THUMBS && (
                  <span aria-hidden="true" className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 text-lg font-semibold text-white">
                    +{rest.length - MAX_THUMBS}
                  </span>
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url.startsWith("/boenden/") && url.includes("?v=") ? `${url}&w=800` : url}
                  alt={altFor(i + 1)}
                  loading="lazy"
                  decoding="async"
                  className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={words.close} onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus(); }} className="max-w-4xl border-0 bg-transparent p-0 shadow-none [&>button]:text-white [&>button]:opacity-90">
          <DialogTitle className="sr-only">{words.gallery}</DialogTitle>
          <Carousel setApi={setApi} opts={{ startIndex, loop: true }} className="w-full">
            <CarouselContent>
              {images.map((url, i) => (
                <CarouselItem key={i} className="flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={altFor(i)} className="max-h-[80vh] w-auto rounded-lg object-contain" />
                </CarouselItem>
              ))}
            </CarouselContent>
            {images.length > 1 && (
              <>
                <CarouselPrevious aria-label={words.prev} className="left-2 border-0 bg-white/90 text-nordic-900 hover:bg-white" />
                <CarouselNext aria-label={words.next} className="right-2 border-0 bg-white/90 text-nordic-900 hover:bg-white" />
              </>
            )}
          </Carousel>
          <div className="mt-3 text-center text-sm text-white/90">
            {current + 1} / {images.length}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
