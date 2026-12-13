'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Briefcase, CalendarDays, Home, Phone } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BottomContactBand from '@/components/BottomContactBand';
import HeroIntentForm from '@/components/HeroIntentForm';
import MobileStickyFormCTA from '@/components/MobileStickyFormCTA';
import SEO from '@/components/SEO';
import { useLanguage } from '@/contexts/LanguageContext';
import { COMPANY_FACTS } from '@/data/constants';
import {
  RELOCATION_IMAGE,
  RELOCATION_PATHS,
  RELOCATION_SOURCES,
  relocationCopy,
  toRelocationLocale,
} from '@/data/relocation';
import { trackPhoneClick } from '@/lib/gtag';

const needIcons = [Home, Briefcase, CalendarDays];
const cityPrefix = { sv: '/stad/', en: '/en/corporate-housing/' };
const homePaths = { sv: '/', en: '/en/corporate-housing-sweden' };
const primaryButton = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 font-semibold text-white transition hover:bg-[#cc4700] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent';

export default function RelocationBoende() {
  const { language } = useLanguage();
  const locale = toRelocationLocale(language);
  const c = relocationCopy[locale];
  const url = `${COMPANY_FACTS.url}${RELOCATION_PATHS[locale]}`;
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
      areaServed: c.cities.map(city => ({ '@type': 'City', name: city.name })),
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
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'StayOnSite', item: `${COMPANY_FACTS.url}${homePaths[locale]}` },
        { '@type': 'ListItem', position: 2, name: c.nav, item: url },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-white text-nordic-900">
      <SEO structuredData={structuredData} />
      <Header />
      <main>
        <section className="bg-primary pb-14 pt-28 text-white md:pb-16 md:pt-32">
          <div className="container mx-auto px-6 md:px-12">
            <nav aria-label={c.breadcrumb} className="mb-8 flex flex-wrap gap-2 text-sm text-white/70">
              <Link href={homePaths[locale]} className="hover:underline">StayOnSite</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{c.nav}</span>
            </nav>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-x-12 items-start">
              <div className="min-w-0">
                <p className="mb-4 max-w-2xl text-sm font-semibold text-[#ff8547]">{c.eyebrow}</p>
                <h1 className="max-w-4xl font-heading text-3xl font-bold leading-tight md:text-5xl">{c.title}</h1>
                <p className="mt-5 max-w-2xl text-base md:text-lg leading-relaxed text-white/85">{c.intro}</p>
              </div>
              <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
                <HeroIntentForm />
              </div>
              <div className="min-w-0 lg:col-start-1 lg:row-start-2">
                <div className="flex flex-wrap gap-3">
                  <a href="#research-cities" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors">{c.citiesCta}<ArrowRight size={16} aria-hidden="true" /></a>
                  <a href={COMPANY_FACTS.phoneHref} onClick={trackPhoneClick} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors tabular-nums"><Phone size={15} className="text-[#ff8547]" aria-hidden="true" />076-249 84 86</a>
                </div>
                <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/75">{c.fit}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-6 py-16 md:px-12">
          <h2 className="font-heading text-3xl font-semibold">{c.needsTitle}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {c.needs.map((item, index) => {
              const Icon = needIcons[index] ?? Home;
              return (
                <div key={item.title} className="rounded-2xl border border-nordic-100 bg-nordic-50 p-6">
                  <Icon className="mb-4 text-orange-700" aria-hidden="true" />
                  <h3 className="text-xl font-semibold">{item.title}</h3>
                  <p className="mt-3 leading-relaxed text-nordic-700">{item.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="border-y border-nordic-100 bg-nordic-50 py-16">
          <div className="container mx-auto grid items-start gap-10 px-6 md:px-12 lg:grid-cols-2">
            <div>
              <h2 className="font-heading text-3xl font-semibold">{c.audienceTitle}</h2>
              <p className="mt-4 leading-relaxed text-nordic-700">{c.audienceIntro}</p>
              <div className="mt-6 space-y-5">
                {c.audience.map(item => (
                  <div key={item.title}>
                    <h3 className="text-lg font-semibold">{item.title}</h3>
                    <p className="mt-1 leading-relaxed text-nordic-700">{item.text}</p>
                  </div>
                ))}
              </div>
              <p className="mt-8 rounded-2xl border border-nordic-100 bg-white p-5 leading-relaxed text-nordic-700">
                {c.universityNote}{' '}
                <a href={RELOCATION_SOURCES.uppsalaHousingOffice.url} className="text-sm text-nordic-600 underline underline-offset-4">
                  {c.universityNoteSource}: {RELOCATION_SOURCES.uppsalaHousingOffice.publisher}
                </a>
              </p>
            </div>
            <figure className="min-w-0">
              <Image src={RELOCATION_IMAGE.src} alt={c.imageAlt} width={RELOCATION_IMAGE.width} height={RELOCATION_IMAGE.height} sizes="(max-width: 1023px) 100vw, 50vw" className="h-auto w-full rounded-2xl" />
              <figcaption className="mt-3 text-xs leading-relaxed text-nordic-700">{c.imageCaption}</figcaption>
            </figure>
          </div>
        </section>

        <section id="research-cities" className="container mx-auto scroll-mt-24 px-6 py-16 md:px-12">
          <h2 className="max-w-3xl font-heading text-3xl font-semibold">{c.citiesTitle}</h2>
          <p className="mt-4 max-w-3xl leading-relaxed text-nordic-700">{c.citiesIntro}</p>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {c.cities.map(city => (
              <article key={city.slug} className="flex flex-col rounded-2xl border border-nordic-100 bg-white p-6">
                <h3 className="text-2xl font-semibold">{city.name}</h3>
                <p className="mt-3 leading-relaxed text-nordic-700">{city.text}</p>
                <p className="mb-6 mt-3 text-sm leading-relaxed text-nordic-600">{city.areas}</p>
                <Link href={`${cityPrefix[locale]}${city.slug}`} className="mt-auto font-semibold text-nordic-900 underline decoration-[#ff6300] underline-offset-4">
                  {c.cityLinkLabel} {city.name}
                </Link>
              </article>
            ))}
          </div>
          <p className="mt-6 max-w-4xl text-sm leading-relaxed text-nordic-600">{c.citiesDisclaimer}</p>
        </section>

        <section className="border-t border-nordic-100">
          <div className="container mx-auto grid gap-10 px-6 py-16 md:px-12 lg:grid-cols-2">
            <div>
              <h2 className="font-heading text-3xl font-semibold">{c.briefTitle}</h2>
              <p className="mt-4 leading-relaxed text-nordic-700">{c.briefIntro}</p>
              <ul className="mt-6 list-disc space-y-3 pl-5 leading-relaxed text-nordic-700 marker:text-[#ff6300]">
                {c.brief.map(item => <li key={item}>{item}</li>)}
              </ul>
              <p className="mt-6 text-sm leading-relaxed text-nordic-600">{c.availability}</p>
              <div className="mt-6 flex flex-wrap items-center gap-5">
                <a href="#inquiry" className={primaryButton}>{c.cta}</a>
                <a href={COMPANY_FACTS.phoneHref} onClick={trackPhoneClick} className="inline-flex min-h-12 items-center gap-2 font-semibold"><Phone size={17} aria-hidden="true" />{COMPANY_FACTS.phoneDisplay}</a>
              </div>
            </div>
            <div>
              <h2 className="font-heading text-3xl font-semibold">{c.faqTitle}</h2>
              <div className="mt-6 divide-y divide-nordic-100">
                {c.faq.map(item => (
                  <details key={item.q} className="py-5">
                    <summary className="cursor-pointer font-semibold">{item.q}</summary>
                    <p className="mt-3 leading-relaxed text-nordic-700">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>
        <BottomContactBand />
      </main>
      <Footer />
      <MobileStickyFormCTA
        targetId="hero-inquiry"
        primaryLabel={c.cta}
        phoneLabel={locale === 'en' ? 'Call' : 'Ring'}
      />
    </div>
  );
}
