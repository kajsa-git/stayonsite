'use client';

import Header from '@/components/Header';
import Hero from '@/components/Hero';
import HowItWorksStrip from '@/components/HowItWorksStrip';
import ProjectHousingExamples from '@/components/ProjectHousingExamples';
import TwoTrack from '@/components/TwoTrack';
import CaseStudy from '@/components/CaseStudy';
import CityLinks from '@/components/CityLinks';
import BlogTeasers from '@/components/BlogTeasers';
import References from '@/components/References';
import FAQ from '@/components/FAQ';
import BottomContactBand from '@/components/BottomContactBand';
import Footer from '@/components/Footer';
import MobileStickyFormCTA from '@/components/MobileStickyFormCTA';
import SEO from '@/components/SEO';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTranslation } from '@/hooks/use-translation';
import { COMPANY_FACTS } from '@/data/constants';
import { cities } from '@/data/cities';
import { usePathname } from 'next/navigation';

const Index = () => {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const pathname = usePathname();
  const isCompanyLanding =
    pathname === '/en/corporate-housing-sweden' ||
    pathname === '/pl/zakwaterowanie-firmowe';
  const hreflangs = isCompanyLanding
    ? [
        { lang: 'sv', href: 'https://www.stayonsite.se/for-foretag' },
        { lang: 'en', href: 'https://www.stayonsite.se/en/corporate-housing-sweden' },
        { lang: 'pl', href: 'https://www.stayonsite.se/pl/zakwaterowanie-firmowe' },
        { lang: 'x-default', href: 'https://www.stayonsite.se/for-foretag' }
      ]
    : [
        { lang: 'sv', href: 'https://www.stayonsite.se/' },
        { lang: 'en', href: 'https://www.stayonsite.se/en/corporate-housing-sweden' },
        { lang: 'pl', href: 'https://www.stayonsite.se/pl/zakwaterowanie-firmowe' },
        { lang: 'x-default', href: 'https://www.stayonsite.se/' }
      ];

  const lodgingBusinessSchema = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    'name': 'StayOnSite',
    'legalName': COMPANY_FACTS.legalName,
    'taxID': COMPANY_FACTS.orgNr,
    'vatID': COMPANY_FACTS.vatNumber,
    'image': 'https://www.stayonsite.se/images/og-image.jpg',
    '@id': `${COMPANY_FACTS.url}/#organization`,
    'url': 'https://www.stayonsite.se',
    'telephone': '+46 76-249 84 86',
    'email': 'info@stayonsite.se',
    'founder': {
      '@type': 'Person',
      'name': 'Kajsa Sihlén',
      'jobTitle': 'Grundare & VD',
      'sameAs': ['https://www.linkedin.com/in/kajsa-sihl%C3%A9n-4b16b657/']
    },
    'foundingDate': '2016',
    'priceRange': '$$',
    'address': {
      '@type': 'PostalAddress',
      'addressCountry': 'SE'
    },
    'sameAs': [COMPANY_FACTS.googleBusinessProfile, COMPANY_FACTS.linkedIn],
    'areaServed': [
      ...cities.map((city) => ({ '@type': 'City', 'name': city.name })),
      { '@type': 'Country', 'name': 'Sweden' }
    ],
    'description': language === 'sv'
      ? 'Vi hjälper byggbolag att snabbt hitta boenden på annan ort för deras arbetare med över 10 års erfarenhet'
      : language === 'en'
      ? 'We help construction companies quickly find accommodation in other locations for their workers with over 10 years of experience'
      : 'Pomagamy firmom budowlanym szybko znaleźć zakwaterowanie w innych lokalizacjach dla ich pracowników z ponad 10-letnim doświadczeniem'
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    'name': 'StayOnSite',
    'url': 'https://www.stayonsite.se',
    'potentialAction': {
      '@type': 'SearchAction',
      'target': 'https://www.stayonsite.se/stad/{search_term_string}',
      'query-input': 'required name=search_term_string'
    }
  };

  const structuredData = [lodgingBusinessSchema, websiteSchema];

  return (
    <div className="min-h-screen flex flex-col">
        <SEO
          title={t('seo.home.title')}
          description={t('seo.home.description')}
          structuredData={structuredData}
          hreflangs={hreflangs}
        />
        <Header />
        <main className="flex-grow">
          <Hero />
          <HowItWorksStrip />
          <ProjectHousingExamples />
          <CityLinks />
          <CaseStudy linkToCity />
          <References />
          <FAQ maxItems={5} />
          <BottomContactBand />
          <TwoTrack />
          <BlogTeasers />
        </main>
        <Footer />
        <MobileStickyFormCTA
          targetId="hero-inquiry"
          primaryLabel={t('heroForm.submit')}
          phoneLabel={language === 'en' ? 'Call' : language === 'pl' ? 'Zadzwoń' : 'Ring'}
        />
      </div>
  );
};

export default Index;
