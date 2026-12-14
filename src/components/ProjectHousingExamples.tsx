'use client'

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getCustomerCase } from '@/data/customer-cases';
import { useLanguage } from '@/contexts/LanguageContext';
import { cityHref } from '@/components/prospekt/ListingLinks';

const examples = [
  { key: 'boden', path: '/boenden/foretagsboende-boden-8-sovrum' },
  { key: 'gavle', path: '/boenden/foretagsboende-gavle-5-sovrum' },
  { key: 'valbo', path: '/boenden/foretagsboende-valbo-3-sovrum' },
] as const;

export default function ProjectHousingExamples({ project = false }: { project?: boolean }) {
  const { t, language } = useLanguage();
  const item = getCustomerCase(project ? 'oskarshamn-okg' : 'saffle-solcellspark');
  return (
    <section id="boendeexempel" aria-labelledby="example-heading" className="scroll-mt-24 border-b border-nordic-100 bg-nordic-50 py-12 md:py-16">
      <div className="container mx-auto grid items-center gap-10 px-6 md:px-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 id="example-heading" className="text-3xl font-bold text-nordic-900">
            {t(project ? 'housingExamples.planning' : 'housingExamples.housing')}
          </h2>
          {project && (
            <p className="mt-4 leading-relaxed text-nordic-800">
              {t('housingExamples.single')} {t('housingExamples.split')}
            </p>
          )}
          <ul className="mt-5 divide-y divide-nordic-200 border-y border-nordic-200">
            {examples.map(({ key, path }) => (
              <li key={key}>
                <Link href={path} prefetch={false} className="flex items-center justify-between gap-3 py-3 font-semibold text-nordic-900 hover:underline">
                  {t(`housingExamples.${key}`)}
                  <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-orange-700" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-nordic-700">{t('housingExamples.confirm')}</p>
          <a href="#hero-inquiry" className="mt-4 inline-block font-semibold text-orange-800 underline underline-offset-4">
            {t('housingExamples.check')}
          </a>
        </div>
        {item && (
          <article className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <img src={item.image.src} srcSet={item.image.srcSet} alt={item.image.alt[language]}
              loading="lazy" sizes="(min-width: 1024px) 42vw, 90vw" className="aspect-[3/1] w-full object-cover" />
            <div className="p-6 md:p-8">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-700">{t('case.tagline')}</p>
              <h3 className="mt-2 text-2xl font-bold text-nordic-900">{item.title[language]}</h3>
              <p className="mt-3 leading-relaxed text-nordic-700">{t(project ? 'housingExamples.caseOkg' : 'housingExamples.caseSaffle')}</p>
              <Link href={`${cityHref(item.citySlug, language)}#case`} className="mt-4 inline-flex items-center gap-2 font-semibold text-nordic-900 hover:underline">
                {t('housingExamples.caseLink')} <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
