'use client'

import { Star } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { AvailableLanguages, TranslationKey } from '@/data/translations';

// Samma Google-recensioner som på startsidan (references.testimonialN). Urvalet är de
// som handlar om företagsboende och samarbetet; varje stadssida visar tre av dem.
const POOL = [1, 3, 5, 11, 10, 2, 13] as const;
export const GOOGLE_PROFILE_URL = 'https://www.google.com/search?q=Stayonsite+AB';

const COPY: Record<AvailableLanguages, { eyebrow: string; title: string; more: string; translated?: string }> = {
  sv: { eyebrow: 'Omdömen på Google', title: 'Vad kunderna säger om samarbetet', more: 'Läs alla omdömen på Google' },
  en: { eyebrow: 'Reviews on Google', title: 'What clients say about working with us', more: 'Read all reviews on Google', translated: 'Translated from Swedish.' },
  pl: { eyebrow: 'Opinie w Google', title: 'Co klienci mówią o współpracy', more: 'Zobacz wszystkie opinie w Google', translated: 'Przetłumaczone ze szwedzkiego.' },
};

export function pickReviews(slug: string, count = 3): number[] {
  let hash = 0;
  for (const ch of slug) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const start = hash % POOL.length;
  return Array.from({ length: Math.min(count, POOL.length) }, (_, i) => POOL[(start + i) % POOL.length]);
}

export default function CityReviews({ slug }: { slug: string }) {
  const { t, language } = useLanguage();
  const c = COPY[language];
  const reviews = pickReviews(slug).map((n) => ({
    quote: t(`references.testimonial${n}.quote` as TranslationKey),
    author: t(`references.testimonial${n}.author` as TranslationKey),
  }));

  return (
    <section aria-labelledby="city-reviews-title" className="border-t border-nordic-100 bg-nordic-50 py-12 md:py-16">
      <div className="container mx-auto px-6 md:px-8">
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-orange-700">{c.eyebrow}</p>
          <h2 id="city-reviews-title" className="mt-2 text-2xl font-semibold text-nordic-900 md:text-3xl">{c.title}</h2>
          {c.translated && <p className="mt-1 text-xs text-nordic-500">{c.translated}</p>}
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {reviews.map((review) => (
              <figure key={review.author} className="flex flex-col rounded-2xl border border-nordic-200 bg-white p-6 shadow-sm">
                <div className="flex gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} size={14} className="fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <blockquote className="mt-3 flex-1 text-nordic-800 leading-relaxed">“{review.quote}”</blockquote>
                <figcaption className="mt-4 text-sm font-semibold text-nordic-900">{review.author}</figcaption>
              </figure>
            ))}
          </div>
          <a
            href={GOOGLE_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex text-sm font-semibold text-nordic-700 underline-offset-4 hover:text-accent hover:underline"
          >
            {c.more} →
          </a>
        </div>
      </div>
    </section>
  );
}
