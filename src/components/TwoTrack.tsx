'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import { ArrowRight, CheckCircle2, Home } from 'lucide-react';
import Link from 'next/link';

const TwoTrack = () => {
  const { t, language } = useLanguage();

  const points =
    language === 'en'
      ? ['0 SEK fee for property owners', '3+ month corporate leases', 'Inspections & contracts handled']
      : language === 'pl'
        ? ['0 SEK prowizji dla właściciela', 'Umowy firmowe na 3+ mies.', 'Obsługa umowy i protokołów']
        : ['0 kr i avgift — du får 100 % av avtalad hyra', 'Tidsbegränsade företagskontrakt (3+ mån)', 'Vi sköter avtal, besiktning & kontakt'];

  return (
    <section aria-labelledby="homeowner-banner-heading" className="border-t border-nordic-200 bg-nordic-100 py-12 md:py-16">
      <div className="container mx-auto px-6 md:px-12">
        <div className="mx-auto max-w-5xl rounded-2xl border border-nordic-200 bg-white p-6 md:p-10 shadow-sm">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>{t('twotrack.homeowner.tagline')}</span>
              </div>
              <h2 id="homeowner-banner-heading" className="font-heading text-2xl md:text-3xl font-bold text-primary">
                {t('twotrack.homeowner.title')}
              </h2>
              <p className="text-base text-nordic-600 leading-relaxed">
                {t('twotrack.homeowner.description')}
              </p>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-sm text-nordic-800">
                {points.map((pt) => (
                  <li key={pt} className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="shrink-0">
              <Link
                href="/for-husagare"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm md:text-base font-semibold text-white shadow-sm transition-colors hover:bg-nordic-800"
              >
                {t('twotrack.homeowner.cta')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TwoTrack;
