'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import type { AvailableLanguages } from '@/data/translations';
import { Building2, CheckCircle2, FileCheck2, KeyRound, MapPin, ShieldCheck } from 'lucide-react';

const STEPS: Record<
  AvailableLanguages,
  {
    eyebrow: string;
    heading: string;
    steps: Array<{ num: string; title: string; body: string }>;
    intlBadge?: string;
    intlPoints?: Array<{ title: string; body: string }>;
  }
> = {
  sv: {
    eyebrow: 'Så fungerar det',
    heading: 'Från förfrågan till nycklar i handen — utan administration',
    steps: [
      {
        num: '1',
        title: 'Skicka ort och antal personer',
        body: 'Tar 30 sekunder. Ni behöver inte veta exakt antal bäddar eller rumsfördelning från dag ett.',
      },
      {
        num: '2',
        title: 'Förslag med pris och restid inom 24h',
        body: 'Vi matchar rätt kombination av möblerade villor och lägenheter utifrån arbetsplats och skift.',
      },
      {
        num: '3',
        title: 'Inflyttning och en samlingsfaktura',
        body: 'Avtal, nycklar, Wi-Fi, parkering och löpande bemanningsskiften hanteras mot samma kontakt.',
      },
    ],
  },
  en: {
    eyebrow: 'How it works for international teams',
    heading: 'Furnished staff housing anywhere in Sweden — arranged without local hassle',
    steps: [
      {
        num: '1',
        title: 'Share location & crew size',
        body: 'Tell us the town, project site and team size (3–100+ workers). Takes 30 seconds.',
      },
      {
        num: '2',
        title: 'Photos, commute time & total price in 24h',
        body: 'Review clear photos and fixed monthly terms remotely — no on-site viewing required.',
      },
      {
        num: '3',
        title: 'Move-in ready & one Swedish VAT invoice',
        body: 'One contract with a registered Swedish AB instead of dealing with multiple private landlords.',
      },
    ],
    intlBadge: 'Built for international contractors & procurement teams',
    intlPoints: [
      {
        title: 'Registered Swedish AB (est. 2016)',
        body: 'Org.nr 559213-7102 · English contracts and consolidated VAT invoicing.',
      },
      {
        title: 'Book remotely with confidence',
        body: 'Detailed photos, bed counts, parking specs and verified driving times before you sign.',
      },
      {
        title: 'Strongest outside the big cities',
        body: 'Active supply near Stegra (Boden), SSAB (Luleå), OKG (Oskarshamn), Gävle & Ludvika.',
      },
      {
        title: 'Flexible when headcount changes',
        body: 'Add beds, rotate crews or extend contracts through one dedicated contact person.',
      },
    ],
  },
  pl: {
    eyebrow: 'Jak to działa dla firm pracujących w Szwecji',
    heading: 'Umeblowane kwatery pracownicze w całej Szwecji — bez lokalnych formalności',
    steps: [
      {
        num: '1',
        title: 'Podaj miejscowość i liczbę osób',
        body: 'Wystarczy 30 sekund — miejscowość projektu i wielkość zespołu (od 3 do 100+ pracowników).',
      },
      {
        num: '2',
        title: 'Zdjęcia, czas dojazdu i cena w 24h',
        body: 'Otrzymujesz konkretne oferty z realnymi zdjęciami — rezerwacja zdalna bez konieczności oglądania.',
      },
      {
        num: '3',
        title: 'Gotowe do zamieszkania i jedna faktura',
        body: 'Jedna umowa ze szwedzką spółką AB i jedna zbiorcza faktura zamiast wielu prywatnych właścicieli.',
      },
    ],
    intlBadge: 'Sprawdzone przez polskie i europejskie firmy montażowe',
    intlPoints: [
      {
        title: 'Szwedzka spółka AB od 2016 r.',
        body: 'Org.nr 559213-7102 · Przejrzyste umowy i zbiorcza faktura VAT dla księgowości.',
      },
      {
        title: 'Szybka decyzja na podstawie zdjęć',
        body: 'Dokładna liczba pokoi, łóżek, miejsc parkingowych i czas dojazdu na budowę przed podpisaniem.',
      },
      {
        title: 'Mniejsze miasta przemysłowe',
        body: 'Boden (Stegra), Luleå (SSAB), Oskarshamn (OKG), Karlskrona, Gävle, Ludvika i cała Szwecja.',
      },
      {
        title: 'Elastyczność przy rotacji ekip',
        body: 'Dodatkowe łóżka lub przedłużenie najmu załatwiasz z jednym stałym opiekunem.',
      },
    ],
  },
};

const INTL_ICONS = [ShieldCheck, FileCheck2, MapPin, Building2] as const;

export default function HowItWorksStrip() {
  const { language } = useLanguage();
  const c = STEPS[language] ?? STEPS.sv;

  return (
    <section aria-labelledby="how-it-works-heading" className="border-b border-nordic-200 bg-white py-12 md:py-16">
      <div className="container mx-auto px-6 md:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-accent">{c.eyebrow}</p>
            <h2 id="how-it-works-heading" className="mt-1.5 text-2xl font-bold text-primary md:text-3xl">
              {c.heading}
            </h2>
          </div>

          <ol className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {c.steps.map((step, idx) => (
              <li
                key={step.num}
                className="flex items-start gap-4 rounded-xl border border-nordic-200 bg-nordic-50 p-5"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums text-white ${
                    idx === 2 ? 'bg-accent' : 'bg-primary'
                  }`}
                >
                  {step.num}
                </span>
                <div>
                  <h3 className="text-base font-bold text-primary">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-nordic-600">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>

          {c.intlPoints && (
            <div className="mt-8 rounded-2xl border border-primary/15 bg-primary/[0.03] p-5 md:p-6">
              <div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                <KeyRound className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>{c.intlBadge}</span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {c.intlPoints.map((pt, i) => {
                  const Icon = INTL_ICONS[i] ?? CheckCircle2;
                  return (
                    <div key={pt.title} className="rounded-xl border border-nordic-200 bg-white p-4">
                      <Icon className="h-5 w-5 text-accent mb-2" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-primary">{pt.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-nordic-600">{pt.body}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
