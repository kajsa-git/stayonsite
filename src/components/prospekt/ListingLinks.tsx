"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import type { AvailableLanguages } from "@/data/translations";

const COPY: Record<AvailableLanguages, { all: string; more: string; city: (c: string) => string; cityMore: (c: string) => string }> = {
  sv: {
    all: "Alla boenden",
    more: "Se fler boenden",
    city: (c) => `Företagsboende ${c}`,
    cityMore: (c) => `Företagsboende ${c} – priser, områden och FAQ`,
  },
  en: {
    all: "All homes",
    more: "See more homes",
    city: (c) => `Corporate housing in ${c}`,
    cityMore: (c) => `Corporate housing in ${c} – prices, areas and FAQ`,
  },
  pl: {
    all: "Wszystkie mieszkania",
    more: "Zobacz więcej mieszkań",
    city: (c) => `Zakwaterowanie firmowe: ${c}`,
    cityMore: (c) => `Zakwaterowanie firmowe: ${c} – ceny, okolice i FAQ`,
  },
};

export function cityHref(slug: string, language: AvailableLanguages) {
  if (language === "en") return `/en/corporate-housing/${slug}`;
  if (language === "pl") return `/pl/zakwaterowanie/${slug}`;
  return `/stad/${slug}`;
}

const linkClass = "inline-flex items-center gap-1.5 text-sm font-medium text-nordic-600 transition-colors hover:text-nordic-900";

/** Länkarna runt objektet (tillbaka till listan + ortens stadssida) på besökarens språk. */
export function ListingLinks({ city, placement }: { city: { slug: string; name: string } | null; placement: "top" | "bottom" }) {
  const { language } = useLanguage();
  const c = COPY[language];

  if (placement === "top") {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <Link href="/boenden" className={linkClass}>
          <ArrowLeft className="h-4 w-4" />
          {c.all}
        </Link>
        {city && (
          <Link href={cityHref(city.slug, language)} className={linkClass}>
            {c.city(city.name)}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <Link href="/boenden" className={linkClass}>
        {c.more}
        <ArrowRight className="h-4 w-4" />
      </Link>
      {city && (
        <Link href={cityHref(city.slug, language)} className={linkClass}>
          {c.cityMore(city.name)}
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
