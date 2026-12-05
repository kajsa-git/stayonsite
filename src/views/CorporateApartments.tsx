'use client';

import Link from 'next/link';
import { ArrowRight, Check, Phone } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import InquiryForm from '@/components/InquiryForm';
import HeroIntentForm from '@/components/HeroIntentForm';
import SEO from '@/components/SEO';
import { useLanguage } from '@/contexts/LanguageContext';
import { COMPANY_FACTS } from '@/data/constants';
import { cities } from '@/data/cities';
import {
  CORPORATE_APARTMENT_CITY_PREFIX,
  CORPORATE_APARTMENT_HOME,
  CORPORATE_APARTMENT_PATHS,
  corporateApartmentCopy,
  toCorporateApartmentLocale,
} from '@/data/corporate-apartments';
import { trackPhoneClick } from '@/lib/gtag';

const primaryButton = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#ff6300] px-6 py-3 font-semibold text-white transition hover:bg-[#e25200] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff6300]';
const textLink = 'font-semibold text-nordic-900 underline decoration-[#ff6300] underline-offset-4';

const sortedCities = [...cities].sort((a, b) => a.name.localeCompare(b.name, 'sv'));

export default function CorporateApartments() {
  const { language } = useLanguage();
  const locale = toCorporateApartmentLocale(language);
  const c = corporateApartmentCopy[locale];
  const url = `${COMPANY_FACTS.url}${CORPORATE_APARTMENT_PATHS[locale]}`;
  const homeHref = CORPORATE_APARTMENT_HOME[locale];
  const cityPrefix = CORPORATE_APARTMENT_CITY_PREFIX[locale];

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      '@id': `${url}#service`,
      url,
      name: c.title,
      description: c.intro,
      serviceType: c.nav,
      audience: c.audience.map(item => ({ '@type': 'BusinessAudience', name: item.title })),
      areaServed: { '@type': 'Country', name: 'Sverige' },
      provider: {
        '@type': 'Organization',
        '@id': `${COMPANY_FACTS.url}/#organization`,
        name: COMPANY_FACTS.name,
        url: COMPANY_FACTS.url,
        telephone: COMPANY_FACTS.phoneDisplay,
        email: COMPANY_FACTS.email,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: c.faq.map(item => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: c.citiesTitle,
      itemListElement: sortedCities.map((city, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: `${c.cityLinkLabel} ${city.name}`,
        url: `${COMPANY_FACTS.url}${cityPrefix}${city.slug}`,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'StayOnSite', item: `${COMPANY_FACTS.url}${homeHref}` },
        { '@type': 'ListItem', position: 2, name: c.nav, item: url },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-white text-nordic-900">
      <SEO structuredData={structuredData} />
      <Header />
      <main>
        <section className="bg-nordic-900 pb-16 pt-32 text-white md:pb-20 md:pt-40">
          <div className="container mx-auto px-6 md:px-12">
            <nav aria-label={c.breadcrumb} className="mb-8 flex flex-wrap gap-2 text-sm text-white/70">
              <Link href={homeHref} className="hover:underline">StayOnSite</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{c.nav}</span>
            </nav>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-x-12">
              <div className="min-w-0">
                <p className="mb-4 max-w-2xl text-sm font-semibold text-orange-300">{c.eyebrow}</p>
                <h1 className="max-w-4xl font-heading text-4xl font-bold leading-tight md:text-5xl xl:text-6xl">{c.title}</h1>
                <p className="mt-6 max-w-3xl text-lg leading-relaxed text-white/85">{c.intro}</p>
              </div>
              <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
                <HeroIntentForm />
              </div>
              <div className="min-w-0 lg:col-start-1 lg:row-start-2">
                <div className="flex flex-wrap gap-4">
                  <a href="#hero-inquiry" className={primaryButton}>{c.cta}<ArrowRight size={18} aria-hidden="true" /></a>
                  <a href="#orter" className="inline-flex min-h-12 items-center rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10">{c.citiesCta}</a>
                </div>
                <p className="mt-6 max-w-2xl text-sm leading-relaxed text-white/65">{c.fit}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="container mx-auto grid gap-10 px-6 py-16 md:px-12 lg:grid-cols-2">
          <div>
            <h2 className="font-heading text-3xl font-semibold">{c.definitionTitle}</h2>
            {c.definition.map(paragraph => (
              <p key={paragraph} className="mt-4 leading-relaxed text-nordic-700">{paragraph}</p>
            ))}
          </div>
          <div className="rounded-2xl border border-nordic-100 bg-nordic-50 p-6 md:p-8">
            <h2 className="font-heading text-2xl font-semibold">{c.includedTitle}</h2>
            <ul className="mt-5 space-y-3">
              {c.included.map(item => (
                <li key={item} className="flex gap-3 leading-relaxed text-nordic-700">
                  <Check className="mt-1 h-5 w-5 flex-none text-orange-700" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm leading-relaxed text-nordic-600">{c.includedNote}</p>
          </div>
        </section>

        <section className="border-y border-nordic-100 bg-nordic-50 py-16">
          <div className="container mx-auto px-6 md:px-12">
            <h2 className="max-w-3xl font-heading text-3xl font-semibold">{c.comparisonTitle}</h2>
            <p className="mt-4 max-w-3xl leading-relaxed text-nordic-700">{c.comparisonIntro}</p>
            <div className="mt-8 overflow-x-auto rounded-2xl border border-nordic-100 bg-white">
              <table className="w-full min-w-[720px] text-left text-sm md:text-base">
                <thead className="bg-nordic-100/60 text-nordic-900">
                  <tr>
                    {c.comparisonHeaders.map(header => (
                      <th key={header} scope="col" className="px-4 py-3 font-semibold">{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-nordic-100">
                  {c.comparison.map((row, index) => (
                    <tr key={row.option} className={index === 0 ? 'bg-orange-50/60' : undefined}>
                      <th scope="row" className="px-4 py-3 font-semibold">{row.option}</th>
                      <td className="px-4 py-3 text-nordic-700">{row.bestFor}</td>
                      <td className="px-4 py-3 text-nordic-700">{row.kitchen}</td>
                      <td className="px-4 py-3 text-nordic-700">{row.stay}</td>
                      <td className="px-4 py-3 text-nordic-700">{row.cost}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {c.comparisonLink && (
              <p className="mt-6">
                <Link href={c.comparisonLink.href} className={textLink}>{c.comparisonLink.label}</Link>
              </p>
            )}
          </div>
        </section>

        <section className="container mx-auto px-6 py-16 md:px-12">
          <h2 className="font-heading text-3xl font-semibold">{c.audienceTitle}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {c.audience.map(item => (
              <div key={item.title} className="rounded-2xl border border-nordic-100 p-6">
                <h3 className="text-lg font-semibold">{item.title}</h3>
                <p className="mt-2 leading-relaxed text-nordic-700">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-nordic-900 py-16 text-white">
          <div className="container mx-auto px-6 md:px-12">
            <h2 className="font-heading text-3xl font-semibold">{c.stepsTitle}</h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {c.steps.map(step => (
                <li key={step.title} className="rounded-2xl border border-white/15 bg-white/5 p-6">
                  <h3 className="text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-white/80">{step.text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <a href="#inquiry" className={primaryButton}>{c.cta}</a>
              <a href={COMPANY_FACTS.phoneHref} onClick={trackPhoneClick} className="inline-flex min-h-12 items-center gap-2 font-semibold"><Phone size={17} aria-hidden="true" />{COMPANY_FACTS.phoneDisplay}</a>
            </div>
          </div>
        </section>

        <section id="orter" className="container mx-auto scroll-mt-24 px-6 py-16 md:px-12">
          <h2 className="max-w-3xl font-heading text-3xl font-semibold">{c.citiesTitle}</h2>
          <p className="mt-4 max-w-3xl leading-relaxed text-nordic-700">{c.citiesIntro}</p>
          <ul className="mt-8 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
            {sortedCities.map(city => (
              <li key={city.slug}>
                <Link href={`${cityPrefix}${city.slug}`} className="text-nordic-800 underline decoration-nordic-200 underline-offset-4 hover:decoration-[#ff6300]">
                  {c.cityLinkLabel} {city.name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm leading-relaxed text-nordic-600">{c.citiesNote}</p>
        </section>

        <section className="border-t border-nordic-100">
          <div className="container mx-auto max-w-4xl px-6 py-16 md:px-12">
            <h2 className="font-heading text-3xl font-semibold">{c.faqTitle}</h2>
            <div className="mt-6 divide-y divide-nordic-100">
              {c.faq.map(item => (
                <details key={item.q} className="py-5">
                  <summary className="cursor-pointer font-semibold">{item.q}</summary>
                  <p className="mt-3 leading-relaxed text-nordic-700">{item.a}</p>
                </details>
              ))}
            </div>
            {c.homeownerText && c.homeownerLink && (
              <p className="mt-8 rounded-2xl border border-nordic-100 bg-nordic-50 p-5 leading-relaxed text-nordic-700">
                {c.homeownerText}{' '}
                <Link href={c.homeownerLink.href} className={textLink}>{c.homeownerLink.label}</Link>
              </p>
            )}
          </div>
        </section>
        <InquiryForm />
      </main>
      <Footer />
    </div>
  );
}
