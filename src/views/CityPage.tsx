'use client';

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { LocalizedString } from "@/types/localized";
import { HOME_PATHS } from '@/data/home-paths';
import type { City } from '@/data/cities';
import { RATING_VALUE, displayRating, REVIEW_COUNT } from '@/data/constants';
import { CONTENT_UPDATED, englishCityUpdated } from '@/lib/seo-utils';
import Breadcrumbs from '@/components/Breadcrumbs';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SEO from '@/components/SEO';
import CaseStudy from '@/components/CaseStudy';
import { casesForCity } from '@/data/customer-cases';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  MapPin,
  Phone,
  Mail,
  Train,
  Building,
  Star,
  ArrowRight,
  MessageCircle,
  Clock,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion';
import { getLocalizedKeywords, getLocalizedText } from '@/lib/utils';
import { AvailableLanguages } from '@/data/translations';
import HeroIntentForm from '@/components/HeroIntentForm';
import CityReviews from '@/components/CityReviews';
import Image from 'next/image';
import { cityImage } from '@/data/city-images';
import BottomContactBand from '@/components/BottomContactBand';
import MobileStickyFormCTA from '@/components/MobileStickyFormCTA';
import { trackPhoneClick, trackWhatsAppClick } from '@/lib/gtag';
import CityGuideSections, { CityGuideNavigation } from '@/components/CityGuideSections';
import { RELOCATION_PATHS, relocationCopy } from '@/data/relocation';
import { CORPORATE_APARTMENT_PATHS, corporateApartmentCopy } from '@/data/corporate-apartments';

// Publicerade boenden i staden (samma lista på sv/en/pl).
// Typen dupliceras medvetet — importeras den från crm/city-listings dras
// db-modulen in i klientbunten.
interface CityListingItem {
  slug: string;
  name: string;
  city: string | null;
  postalCode: string | null;
  bedrooms: number | null;
  beds: number | null;
  travel?: { minutes: number; label: string; approximate: boolean } | null;
  imageUrl: string | null;
  imageAlt?: LocalizedString | null;
}

interface CityPageProps {
  citySlug: string;
  locale: 'sv' | 'en' | 'pl';
  city: City;
  nearbyCities: Pick<City, 'slug' | 'name' | 'region'>[];
  listings?: CityListingItem[];
}

interface LocalGuide {
  href: string;
  title: string;
  description: string;
}

const stegraGuide: LocalGuide = {
  href: '/blogg/boende-stegra-boden',
  title: 'Boende för arbete vid Stegra i Boden',
  description: 'Jämför Svartbyn, Sävast och centrala Boden utifrån skift och samåkning.',
};
const railwayGuide: LocalGuide = {
  href: '/blogg/boende-norrbotniabanan-malmbanan',
  title: 'Boende längs Norrbotniabanan och Malmbanan',
  description: 'Så väljer ni bostadsort när arbetslaget flyttar mellan etapper.',
};
const coastalGuide: LocalGuide = {
  href: '/blogg/boende-forsmark-ringhals',
  title: 'Personalboende vid Forsmark och Ringhals',
  description: 'Jämför anläggningarnas logi med ett eget hus för hela arbetslaget.',
};
const datacenterGuide: LocalGuide = {
  href: '/blogg/boende-datacenter-gavle-sandviken',
  title: 'Boende vid datacenterbyggen i Gävle och Sandviken',
  description: 'Jämför lägen för Ersbo, Stackbo och Tuna och dela upp behovet per etapp.',
};

const LOCAL_GUIDES: Record<string, LocalGuide[]> = {
  boden: [
    stegraGuide,
    railwayGuide,
    {
      href: '/blogg/lagenhetshotell-eller-foretagsbostad-2026',
      title: 'Lägenhetshotell eller företagsbostad?',
      description: 'Jämför alternativen utifrån hyresperiod, rumsfördelning och service.',
    },
  ],
  lulea: [
    {
      href: '/blogg/personalboende-ssab-lulea',
      title: 'Personalboende vid SSAB i Luleå',
      description: 'Planera rum och servicebilar på Svartön när startdatum och bemanning kan ändras.',
    },
    {
      href: '/blogg/foretagsbostader-lulea-planering-projekt-2027',
      title: 'Boende vid ombyggnaden av Luleå C',
      description: 'Så planerar ni inflyttning och vinterparkering inför uppdrag vid stationen.',
    },
  ],
  umea: [railwayGuide],
  gallivare: [railwayGuide],
  skelleftea: [railwayGuide],
  sandviken: [datacenterGuide],
  oskarshamn: [
    {
      href: '/blogg/personalboende-okg-oskarshamn-guide',
      title: 'Personalboende vid OKG inför 2027',
      description: 'Checklista för skift, restid, parkering och ansvar vid arbete i Simpevarp.',
    },
    {
      href: '/blogg/boende-figeholm-okg-clab',
      title: 'Boende i Figeholm för OKG och Clab',
      description: 'Jämför Figeholm och Oskarshamn utifrån resväg till Simpevarp, skift och lagets storlek.',
    },
    {
      href: '/blogg/boende-karnkraftverk-revision-projekt',
      title: 'Boende vid kärnkraftverk',
      description: 'Så hänger revisionsdatum, inpassering och inflyttning ihop när ni planerar boendet.',
    },
  ],
  osthammar: [
    coastalGuide,
    {
      href: '/blogg/boende-karnkraftverk-revision-projekt',
      title: 'Boende vid kärnkraftverk',
      description: 'Så hänger revisionsdatum, inpassering och inflyttning ihop när ni planerar boendet.',
    },
  ],
  varberg: [
    coastalGuide,
    {
      href: '/blogg/boende-karnkraftverk-revision-projekt',
      title: 'Boende vid kärnkraftverk',
      description: 'Så hänger revisionsdatum, inpassering och inflyttning ihop när ni planerar boendet.',
    },
  ],
  smedjebacken: [
    {
      href: '/blogg/personalboende-dalarna-falun-borlange-ludvika',
      title: 'Personalboende i Dalarna',
      description: 'Jämför Falun, Borlänge och Ludvika utifrån arbetsplats och aktuell projekttidplan.',
    },
  ],
  gavle: [
    {
      href: '/blogg/foretagsbostader-gavle-rattscentrum-nyhamn-guide-2026',
      title: 'Företagsbostäder i Gävle: pågående projekt',
      description: 'Rättscentrum, Nyhamn och dubbelspåret Gävle–Kringlan, och vad de betyder för boendeplaneringen.',
    },
    {
      href: '/blogg/boende-norrsundet-foretag',
      title: 'Boende i Norrsundet för företag',
      description: 'Läs om personalboende i Norrsundet och vad ni bör stämma av inför er förfrågan.',
    },
    datacenterGuide,
  ],
  falun: [
    {
      href: '/blogg/personalboende-dalarna-falun-borlange-ludvika',
      title: 'Personalboende i Dalarna',
      description: 'Jämför Falun, Borlänge och Ludvika utifrån arbetsplats och aktuell projekttidplan.',
    },
  ],
  borlange: [
    {
      href: '/blogg/personalboende-dalarna-falun-borlange-ludvika',
      title: 'Personalboende i Dalarna',
      description: 'Jämför Falun, Borlänge och Ludvika utifrån arbetsplats och aktuell projekttidplan.',
    },
  ],
  ludvika: [
    {
      href: '/blogg/personalboende-dalarna-falun-borlange-ludvika',
      title: 'Personalboende i Dalarna',
      description: 'Jämför Falun, Borlänge och Ludvika utifrån arbetsplats och aktuell projekttidplan.',
    },
  ],
};

const CityPage = ({ citySlug, locale, city, nearbyCities, listings }: CityPageProps) => {
  const { language, setLanguage, t } = useLanguage();

  useEffect(() => {
    setLanguage(locale);
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [citySlug, locale, setLanguage]);

  if (!city) {
    notFound();
  }

  const translate = (sv: string, en: string, pl: string) => {
    if (language === 'en') return en;
    if (language === 'pl') return pl;
    return sv;
  };

  // Polska: 1 → one, 2–4 (ej 12–14) → few, övrigt → many.
  const plPlural = (n: number, one: string, few: string, many: string) => {
    if (n === 1) return one;
    const d = n % 10, dd = n % 100;
    return d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? few : many;
  };

  const cityHref = (slug: string) =>
    translate(`/stad/${slug}`, `/en/corporate-housing/${slug}`, `/pl/zakwaterowanie/${slug}`);

  const heroHeading = getLocalizedText(city.heroHook, language);
  const heroDescription = getLocalizedText(city.intro, language);
  const heroImage = cityImage(city.slug);
  const localizedKeywords = getLocalizedKeywords(city.keywords, language);
  const localGuides = LOCAL_GUIDES[city.slug] ?? [];
  
  // Construct canonical and hreflang URLs
  const baseUrl = 'https://www.stayonsite.se';
  const svUrl = `${baseUrl}/stad/${city.slug}`;
  const enUrl = `${baseUrl}/en/corporate-housing/${city.slug}`;
  const plUrl = `${baseUrl}/pl/zakwaterowanie/${city.slug}`;
  
  let canonicalUrl = svUrl;
  if (language === 'en') canonicalUrl = enUrl;
  if (language === 'pl') canonicalUrl = plUrl;

  const hreflangs = [
    { lang: 'sv', href: svUrl },
    { lang: 'en', href: enUrl },
    { lang: 'pl', href: plUrl },
    { lang: 'x-default', href: svUrl }
  ];

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `StayOnSite ${city.name}`,
    description: heroDescription,
    provider: {
      '@type': 'Organization',
      name: 'StayOnSite',
      telephone: '+46762498486',
      url: 'https://www.stayonsite.se'
    },
    areaServed: {
      '@type': 'City',
      name: city.name,
      geo: {
        '@type': 'GeoCoordinates',
        latitude: city.coordinates[0],
        longitude: city.coordinates[1]
      },
      containedIn: {
        '@type': 'State',
        name: city.region
      }
    },
    serviceType: translate(
      `Personalboende i ${city.name}`,
      `Corporate housing in ${city.name}`,
      `Zakwaterowanie w ${city.name}`
    ),
    availableChannel: {
      '@type': 'ServiceChannel',
      servicePhone: {
        '@type': 'ContactPoint',
        telephone: '+46762498486',
        contactType: 'sales'
      }
    },
  };

  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: `StayOnSite ${city.name}`,
    description: heroDescription,
    telephone: '+46762498486',
    url: canonicalUrl,
    address: {
      '@type': 'PostalAddress',
      addressLocality: city.name,
      addressRegion: city.region,
      addressCountry: 'SE'
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: city.coordinates[0],
      longitude: city.coordinates[1]
    },
    ...(city.pageContent?.showRating !== false ? {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: RATING_VALUE,
        reviewCount: REVIEW_COUNT
      }
    } : {})
  };

  // Pris-intent: fångar "företagsbostäder {stad} pris" / "vad kostar..." (hög köpintention).
  // Etablerad siffra (från 5 900 kr/mån — matchar annonserna).
  const pricingFaq = {
    question: {
      sv: `Vad kostar företagsbostäder i ${city.name}?`,
      en: `What does corporate housing in ${city.name} cost?`,
      pl: `Ile kosztuje zakwaterowanie firmowe w ${city.name}?`,
    },
    answer: {
      sv: `Företagsbostäder och personalboende i ${city.name} kostar från 5 900 kr per månad. Priset beror på antal personer, standard och hur länge ni hyr — men alltid betydligt billigare än hotell. Ni får en offert inom 24 timmar.`,
      en: `Corporate housing and worker accommodation in ${city.name} starts from SEK 5,900 per month. The price depends on the number of people, standard and length of stay — but is always significantly cheaper than hotels. You receive a quote within 24 hours.`,
      pl: `Zakwaterowanie firmowe i pracownicze w ${city.name} kosztuje od 5 900 SEK miesięcznie. Cena zależy od liczby osób, standardu i długości najmu — ale zawsze znacznie taniej niż hotel. Ofertę otrzymasz w 24 godziny.`,
    },
  };
  // Varianttäckning: "personalbostäder {stad}" rankar strax utanför sida 1 (GSC)
  // utan att termen förekommer på sidan — FAQ:n ger den naturlig on-page-förekomst.
  const staffHousingFaq = {
    question: {
      sv: `Har ni personalbostäder i ${city.name} för längre projekt?`,
      en: `Do you offer staff housing in ${city.name} for longer projects?`,
      pl: `Czy oferujecie kwatery pracownicze w ${city.name} na dłuższe projekty?`,
    },
    answer: {
      sv: `Ja, våra personalbostäder i ${city.name} hyrs ut möblerade och är anpassade för längre uppdrag — från enskilda företagslägenheter till hela hus för team. Avtal från tre månader och uppåt, med en kontaktperson under hela projektet.`,
      en: `Yes, our staff housing in ${city.name} is rented furnished and suited to longer assignments — from individual corporate apartments to entire houses for teams. Contracts from three months and up, with one contact person throughout the project.`,
      pl: `Tak, nasze kwatery pracownicze w ${city.name} wynajmujemy umeblowane, dostosowane do dłuższych zleceń — od pojedynczych mieszkań firmowych po całe domy dla ekip. Umowy od trzech miesięcy wzwyż, z jednym opiekunem przez cały projekt.`,
    },
  };
  // Boendetyps-varianter: korttidsboende/långtidsboende/longstay/lägenhetshotell
  // söks med stad men saknar on-page-förekomst i mallen.
  const stayTypeFaq = {
    question: {
      sv: `Erbjuder ni korttidsboende och longstay i ${city.name}?`,
      en: `Do you offer short-term and long-stay housing in ${city.name}?`,
      pl: `Czy oferujecie zakwaterowanie krótko- i długoterminowe w ${city.name}?`,
    },
    answer: {
      sv: `Ja. Vi ordnar korttidsboende från tre månader och långtidsboende — longstay-avtal som löper över ett år eller mer — i ${city.name}. Boendena är ett alternativ till lägenhetshotell: möblerat och med slutstädning, men oftast till lägre månadskostnad eftersom ni hyr hela bostaden.`,
      en: `Yes. We arrange short-term housing from three months and long-stay contracts running a year or more in ${city.name}. Our housing is an alternative to aparthotels: furnished with final cleaning, but usually at a lower monthly cost since you rent the whole home.`,
      pl: `Tak. Organizujemy zakwaterowanie krótkoterminowe od trzech miesięcy oraz umowy długoterminowe na rok lub dłużej w ${city.name}. Nasze mieszkania to alternatywa dla aparthoteli: umeblowane, ze sprzątaniem końcowym, zwykle przy niższym miesięcznym koszcie, bo wynajmujecie całe mieszkanie.`,
    },
  };
  const faqItems = city.pageContent?.faq ?? [pricingFaq, staffHousingFaq, stayTypeFaq, ...city.faq];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: language,
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: getLocalizedText(item.question, language),
      acceptedAnswer: {
        '@type': 'Answer',
        text: getLocalizedText(item.answer, language)
      }
    }))
  };

  const homeUrl = baseUrl + HOME_PATHS[language];
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: translate('Hem', 'Home', 'Strona główna'),
        item: homeUrl
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: translate('Städer', 'Cities', 'Miasta'),
        item: `${homeUrl}#cities`
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: city.name,
        item: canonicalUrl
      }
    ]
  };

  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: heroHeading,
    url: canonicalUrl,
    inLanguage: language,
    dateModified: language === 'en' ? englishCityUpdated(city) : city.pageContent?.updatedAt ?? CONTENT_UPDATED,
    isPartOf: {
      '@type': 'WebSite',
      name: 'StayOnSite',
      url: 'https://www.stayonsite.se',
    },
  };

  const structuredData = [serviceSchema, organizationSchema, breadcrumbSchema, faqSchema, webPageSchema];

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title={translate(
          `Personalboende & Lägenhetshotell ${city.name} | StayOnSite`,
          `Corporate Housing & Aparthotel ${city.name} | StayOnSite`,
          `Zakwaterowanie Firmowe & Aparthotel ${city.name} | StayOnSite`
        )}
        description={heroDescription}
        keywords={`${localizedKeywords.join(', ')}, StayOnSite`}
        canonical={canonicalUrl}
        structuredData={structuredData}
        hreflangs={hreflangs}
      />
      <Header />
      <Breadcrumbs />

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-primary text-white min-h-[600px] flex items-center">
           {/* Ortens foto bakom en mörk toning så att texten och formuläret läses bra. */}
           {heroImage ? (
             <>
               {/* Mobilens hero är hög och smal: bilden beskärs på höjden, så den behöver full bredd från källan. */}
               <Image src={heroImage} alt="" fill priority fetchPriority="high" sizes="(max-width: 1023px) 1400px, 100vw" className="object-cover z-0" />
               <div className="absolute inset-0 bg-primary/70 lg:bg-transparent lg:bg-gradient-to-r lg:from-primary/90 lg:via-primary/70 lg:to-primary/35 z-0" />
               <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-transparent to-transparent z-0" />
             </>
           ) : (
             <>
               <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/95 to-primary/90 z-0" />
               <div className="absolute inset-0 opacity-20 bg-[url('/images/hero-nordic-high-res.webp')] bg-cover bg-center mix-blend-overlay z-0"></div>
               <div className="absolute inset-0 opacity-40 bg-gradient-to-t from-primary via-transparent to-transparent z-0"></div>
             </>
           )}
           
           {/* Glow Effect */}
           <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-accent opacity-10 blur-[150px] rounded-full pointer-events-none" />

          <div className="container mx-auto px-6 md:px-12 relative z-10 py-10 md:py-16">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-x-12 items-start">
              <div className="min-w-0">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-wrap items-center gap-4 mb-5"
                >
                  <Badge variant="outline" className="border-white/20 text-white bg-white/10 backdrop-blur-xl px-5 py-1.5 text-xs tracking-[0.2em] font-bold uppercase transition-all hover:bg-white/20">
                     {city.region}
                  </Badge>
                  <span className="hidden md:block w-px h-4 bg-white/20"></span>
                  <span className="text-xs uppercase tracking-[0.25em] text-white/70 font-bold">
                    {translate(
                      `Företagsbostäder & personalbostäder`,
                      `Worker & crew accommodation`,
                      `Noclegi pracownicze i montażowe`
                    )}
                  </span>
                </motion.div>

                <h1
                  className="font-display text-4xl md:text-5xl xl:text-6xl font-bold leading-[1.1] mb-5 tracking-tight drop-shadow-2xl"
                >
                  {heroHeading}
                </h1>

                {/* På mobil kortas ingressen så att formuläret syns tidigt; hela texten finns kvar i HTML:en. */}
                <p
                  className="text-lg md:text-xl text-white md:text-white/85 font-light leading-relaxed max-w-3xl line-clamp-3 md:line-clamp-none"
                >
                  {heroDescription}
                </p>
              </div>

              <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
                <HeroIntentForm defaultCity={city.name} />
              </div>

              <div className="min-w-0 lg:col-start-1">
                {city.pageContent?.showRating !== false && (
                <div className="flex flex-wrap items-center gap-3 mb-5 text-white/85 text-sm">
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-[#F4B400] text-[#F4B400]" />
                    ))}
                  </div>
                  <span className="font-semibold text-white">{displayRating(language)}</span>
                  <span>({REVIEW_COUNT} {translate('recensioner', 'reviews', 'recenzji')})</span>
                  <span className="hidden sm:inline text-white/30">·</span>
                  <span className="hidden sm:inline">{translate('Sedan 2016', 'Since 2016', 'Od 2016')}</span>
                </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <Button asChild variant="outline" className="rounded-xl h-12 px-5 text-sm font-semibold border-white/25 bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm">
                    <a href="tel:+46762498486" onClick={trackPhoneClick} className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-[#ff8547]" />
                      {translate('Ring 076-249 84 86', 'Call +46 76-249 84 86', 'Zadzwoń +46 76-249 84 86')}
                    </a>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="rounded-xl h-12 px-5 text-sm font-semibold border-white/25 bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm"
                  >
                    <a href="https://wa.me/46762498486" onClick={trackWhatsAppClick} target="_blank" rel="noreferrer" className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 text-[#ff8547]" />
                      {translate('WhatsApp', 'WhatsApp', 'WhatsApp')}
                    </a>
                  </Button>
                </div>
              </div>

              {city.metrics.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8, duration: 1 }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-10 pt-10 border-t border-white/10 lg:col-span-2"
              >
                {city.metrics.map((metric) => (
                  <div key={`${metric.value}-${metric.label.sv}`} className="group cursor-default">
                     <p className="text-4xl lg:text-5xl font-bold text-white mb-2 tracking-tight group-hover:text-accent transition-colors duration-300">{metric.value}</p>
                     <p className="uppercase text-[10px] tracking-[0.2em] text-white/50 font-bold">
                        {getLocalizedText(metric.label, language)}
                      </p>
                  </div>
                ))}
              </motion.div>
              )}
            </div>
          </div>
        </section>

        {city.guide && <CityGuideNavigation />}

        {/* Projects Section */}
        <section id="why" className="section-spacing scroll-mt-28 bg-white border-t border-nordic-100">
          <div className="container mx-auto px-6 md:px-8">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-12">
                <span className="inline-block text-orange-700 text-sm uppercase tracking-[0.35em] font-heading">
                  {city.pageContent ? getLocalizedText(city.pageContent.projectsLabel, language) : translate('Pågående projekt', 'Active projects', 'Aktywne projekty')}
                </span>
                <h2 className="text-3xl md:text-4xl font-semibold text-nordic-900 mt-3">
                  {city.pageContent ? getLocalizedText(city.pageContent.projectsHeading, language) : translate(
                    `Boende för byggarbetare nära projekten i ${city.name}`,
                    `Worker housing near active projects in ${city.name}`,
                    `Noclegi dla pracowników blisko budów w ${city.name}`
                  )}
                </h2>
              </div>

              <div className="grid md:grid-cols-3 gap-8">
                {city.projects.map((project, index) => (
                  <motion.div
                    key={`${project.name.sv}-${index}`}
                    initial={city.guide ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="h-full border-primary/5 shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-500 rounded-3xl overflow-hidden group">
                      <CardHeader className="bg-primary/5 group-hover:bg-primary transition-colors duration-500">
                        <CardTitle className="flex items-center gap-3 text-lg font-display font-bold group-hover:text-white transition-colors duration-500">
                          <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center text-white shrink-0 group-hover:scale-110 transition-transform">
                            <Building size={20} />
                          </div>
                          {getLocalizedText(project.name, language)}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-8">
                        <p className="text-primary/70 leading-relaxed font-medium">
                          {getLocalizedText(project.description, language)}
                        </p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {casesForCity(citySlug).map((customerCase) => (
          <div key={customerCase.id} className="border-t border-nordic-100">
            <CaseStudy caseItem={customerCase} askAboutCity />
          </div>
        ))}

        {citySlug === 'boden' && (
          <section className="border-t border-nordic-100 bg-nordic-50 py-12">
            <div className="container mx-auto max-w-5xl px-6 md:px-8">
              <h2 className="text-2xl font-semibold text-nordic-900">
                {translate('Ett projekt i Bodenområdet', 'A project in the Boden area', 'Projekt w okolicach Boden')}
              </h2>
              <p className="mt-4 leading-relaxed text-nordic-700">
                {translate(
                  'Trafikverket rustar upp kontaktledningen längs Malmbanan mellan Boden och Gällivare. Projektet pågår och beräknas preliminärt vara klart 2030. För arbetslag med uppdrag längs sträckan kan arbetsplats och skifttider påverka valet av boende.',
                  'Trafikverket, the Swedish Transport Administration, is upgrading the overhead line between Boden and Gällivare on Malmbanan. Work is underway and completion is currently planned for 2030. For teams working along the route, the worksite and shift times can help determine suitable accommodation.',
                  'Szwedzka Administracja Transportu, Trafikverket, modernizuje sieć trakcyjną na Malmbanan między Boden a Gällivare. Prace trwają, a ich zakończenie jest wstępnie planowane na 2030 r. Dla ekip pracujących wzdłuż trasy lokalizacja i godziny zmian mają znaczenie przy wyborze zakwaterowania.'
                )}
              </p>
              <a
                href="https://www.trafikverket.se/vara-projekt/projekt-i-norrbottens-lan/malmbanan-boden--gallivare-kontaktlednings--och-hjalpkraftsupprustning/"
                className="mt-4 inline-block font-semibold text-nordic-900 underline decoration-accent underline-offset-4 hover:text-nordic-700"
              >
                {translate('Läs om projektet hos Trafikverket', 'Read about the project at Trafikverket', 'Przeczytaj o projekcie na stronie Trafikverket')}
              </a>
            </div>
          </section>
        )}

        {language === 'sv' && localGuides.length > 0 && (
          <section className="border-t border-nordic-100 bg-white py-12">
            <div className="container mx-auto px-6 md:px-8">
              <div className="mx-auto max-w-5xl">
                <p className="text-sm font-semibold uppercase tracking-[0.25em] text-orange-700">
                  Lokal projektguide
                </p>
                <div className="mt-4 grid gap-4">
                  {localGuides.map((guide) => (
                    <Link
                      key={guide.href}
                      href={guide.href}
                      className="group flex flex-col justify-between gap-4 rounded-2xl border border-nordic-200 bg-nordic-50 p-6 transition hover:border-accent md:flex-row md:items-center"
                    >
                      <div>
                        <h2 className="text-xl font-semibold text-nordic-900 group-hover:text-accent">
                          {guide.title}
                        </h2>
                        <p className="mt-2 text-gray-600">{guide.description}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-2 font-semibold text-orange-700">
                        Läs guiden
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {language === 'sv' && ['boden', 'lulea', 'oskarshamn', 'saffle', 'gavle', 'monsteras'].includes(citySlug) && (
          <section className="bg-background py-12">
            <div className="container mx-auto flex max-w-5xl flex-col items-start gap-4 px-6 md:px-8">
              <h2 className="font-heading text-2xl font-semibold text-foreground">
                {t('projectChecklist.title')}
              </h2>
              <p className="text-muted-foreground">
                {city.pageContent
                  ? getLocalizedText(city.pageContent.checklistDescription, language)
                  : t('projectChecklist.description')}
              </p>
              <Button asChild variant="outline">
                <Link href="/blogg/checklista-personalboende-boendebrief">
                  {t('projectChecklist.read')}
                </Link>
              </Button>
            </div>
          </section>
        )}

        {/* Neighborhoods */}
        {city.guide ? (
          <CityGuideSections cityName={city.name} guide={city.guide} />
        ) : (
        <section className="section-spacing bg-nordic-50 border-t border-nordic-100">
          <div className="container mx-auto px-6 md:px-8">
            <div className="max-w-6xl mx-auto">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-10">
                <div>
                  <h2 className="text-3xl font-bold text-nordic-900">
                    {translate(
                      `Möblerade personalbostäder i ${city.name}`,
                      `Furnished worker accommodation in ${city.name}`,
                      `Umeblowane kwatery pracownicze w ${city.name}`
                    )}
                  </h2>
                  <p className="text-gray-600 mt-2">
                    {city.pageContent ? getLocalizedText(city.pageContent.neighborhoodsIntro, language) : translate(
                      'Företagslägenheter och hus med kort restid, plats för servicebilar och gemensamma ytor för långa uppdrag.',
                      'Short travel times, parking for vans and shared spaces for long deployments.',
                      'Krótki dojazd, miejsce na auta serwisowe i wspólne przestrzenie przy długich kontraktach.'
                    )}
                  </p>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                {city.neighborhoods.map((area) => (
                  <Card key={area.name.sv} className="h-full">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <MapPin className="h-5 w-5 text-orange-700" />
                        {getLocalizedText(area.name, language)}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-700 leading-relaxed">
                        {getLocalizedText(area.description, language)}
                      </p>
                      <p className="text-sm text-gray-500 mt-3 flex items-center gap-2">
                        <Train className="h-4 w-4" />
                        {getLocalizedText(area.distance, language)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>
        )}

        {/* Lediga boenden just nu — intern länkning stadssida → objektsidor (SEO)
            + levande bevis på utbud. Samma lista på alla språk; boendenamn och objektsidor är svenska. */}
        {listings && listings.length > 0 && (
          <section id="homes" className="section-spacing scroll-mt-28 bg-white border-t border-nordic-100">
            <div className="container mx-auto px-6 md:px-8">
              <div className="max-w-6xl mx-auto">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-10">
                  <div>
                    <h2 className="text-3xl font-bold text-nordic-900">
                      {city.pageContent
                        ? translate(`Publicerade företagsboenden i ${city.name}`, `Published corporate housing in ${city.name}`, `Opublikowane oferty zakwaterowania w ${city.name}`)
                        : translate(`Lediga företagsboenden i ${city.name} just nu`, `Available corporate housing in ${city.name}`, `Dostępne zakwaterowanie firmowe w ${city.name}`)}
                    </h2>
                    <p className="text-gray-600 mt-2">
                      {city.pageContent
                        ? getLocalizedText(city.pageContent.listingNote, language)
                        : listings.length === 1
                          ? translate('Ett publicerat boende redo för inflytt — hör av dig för visning.', 'One published property ready for move-in — get in touch to arrange a viewing.', 'Jeden opublikowany obiekt gotowy do zamieszkania — skontaktuj się z nami, aby umówić oglądanie.')
                          : translate(`${listings.length} publicerade boenden redo för inflytt — hör av dig för visning.`, `${listings.length} published properties ready for move-in — get in touch to arrange a viewing.`, `${listings.length} ${plPlural(listings.length, 'opublikowany obiekt gotowy', 'opublikowane obiekty gotowe', 'opublikowanych obiektów gotowych')} do zamieszkania — skontaktuj się z nami, aby umówić oglądanie.`)}
                    </p>
                  </div>
                  <Link
                    href="/boenden"
                    className="inline-flex items-center gap-1.5 text-orange-700 font-medium mt-4 md:mt-0 hover:underline shrink-0"
                  >
                    {city.pageContent ? translate('Se alla boenden', 'View all properties', 'Zobacz wszystkie obiekty') : translate('Se alla lediga boenden', 'View all available properties', 'Zobacz wszystkie dostępne obiekty')}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  {listings.map((l) => (
                    <Link key={l.slug} href={`/boenden/${l.slug}`} className="group">
                      <Card className="h-full overflow-hidden transition-shadow group-hover:shadow-md">
                        <div className="aspect-[16/10] overflow-hidden bg-nordic-100">
                          {l.imageUrl ? (
                            <img
                              src={l.imageUrl}
                              alt={l.imageAlt?.[language] || l.name}
                              width={640}
                              height={400}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center" aria-hidden="true">
                              <Building className="h-10 w-10 text-nordic-400" />
                            </div>
                          )}
                        </div>
                        <CardHeader>
                          <CardTitle className="flex items-start gap-2 text-lg leading-snug">
                            <Building className="h-5 w-5 text-orange-700 shrink-0 mt-0.5" />
                            {l.name}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="flex flex-wrap gap-2 text-sm text-gray-600">
                            {(l.postalCode || (l.city && l.city !== city.name)) && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-4 w-4" />
                                {[l.postalCode, l.city ?? city.name].filter(Boolean).join(' ')}
                              </span>
                            )}
                            {l.bedrooms != null && <Badge variant="secondary">{l.bedrooms} {translate('sovrum', l.bedrooms === 1 ? 'bedroom' : 'bedrooms', plPlural(l.bedrooms, 'sypialnia', 'sypialnie', 'sypialni'))}</Badge>}
                            {l.beds != null && <Badge variant="secondary">{l.beds} {translate(l.beds === 1 ? 'bädd' : 'bäddar', l.beds === 1 ? 'bed' : 'beds', plPlural(l.beds, 'łóżko', 'łóżka', 'łóżek'))}</Badge>}
                          </div>
                          {l.travel && (
                            <p className="mt-3 text-sm font-medium text-nordic-900">
                              {translate(`${l.travel.approximate ? 'ca ' : ''}${l.travel.minutes} min till ${l.travel.label}`, `${l.travel.approximate ? 'approx. ' : ''}${l.travel.minutes} min to ${l.travel.label}`, `${l.travel.approximate ? 'ok. ' : ''}${l.travel.minutes} min do ${l.travel.label}`)}
                            </p>
                          )}
                          <p className="text-sm text-orange-700 font-medium mt-4 inline-flex items-center gap-1">
                            {translate('Se boendet', 'View property', 'Zobacz obiekt')}
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                          </p>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {city.guide && (!listings || listings.length === 0) && (
          <section id="homes" className="scroll-mt-28 bg-muted/40 py-12">
            <div className="container mx-auto flex max-w-6xl flex-col items-start gap-4 px-6 md:px-8">
              <h2 className="font-heading text-2xl font-semibold text-foreground">
                {t('cityGuide.propertiesHeading')} {city.name}
              </h2>
              <p className="max-w-3xl leading-relaxed text-muted-foreground">{t('cityGuide.emptyProperties')}</p>
              <Button asChild>
                <a href="#inquiry">{t('cityGuide.enquire')}</a>
              </Button>
              {locale === 'sv' && (
                <p className="text-sm text-muted-foreground">
                  Äger du ett hus eller en lägenhet i {city.name}?{' '}
                  <Link href={`/for-husagare/${citySlug}`} className="font-semibold text-nordic-900 underline decoration-[#ff6300] underline-offset-4">
                    Hyr ut den till företag
                  </Link>
                </p>
              )}
            </div>
          </section>
        )}

        {/* Google-omdömen: socialt bevis även på stadssidor utan eget kundcitat */}
        {!city.testimonial && <CityReviews slug={city.slug} />}

        {/* Process */}
        <section className="section-spacing bg-white border-t border-nordic-100">
          <div className="container mx-auto px-6 md:px-8">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-12">
                <span className="inline-block text-orange-700 text-sm uppercase tracking-[0.35em] font-heading">
                  {translate('Så löser vi det', 'How we solve it', 'Jak to organizujemy')}
                </span>
                <h2 className="text-3xl md:text-4xl font-semibold text-nordic-900 mt-3">
                  {translate(
                    `Så ordnar vi ert personalboende i ${city.name}`,
                    `How we arrange worker accommodation in ${city.name}`,
                    `Jak organizujemy noclegi pracownicze w ${city.name}`
                  )}
                </h2>
                <p className="text-gray-600 mt-4 max-w-3xl mx-auto">
                  {city.pageContent ? getLocalizedText(city.pageContent.processIntro, language) : translate(
                    `Ring, mejla eller skicka WhatsApp. Vi svarar oftast inom ett par timmar och tar fram en boendeplan för ${city.name}.`,
                    `Call, email or WhatsApp us. We usually reply within a couple of hours and put together a housing plan for ${city.name}.`,
                    `Zadzwoń, napisz e-mail albo WhatsApp. Zwykle odpowiadamy w ciągu kilku godzin i przygotowujemy plan zakwaterowania w ${city.name}.`
                  )}
                </p>
              </div>

              {city.pageContent && (
                <ul className="mx-auto mb-10 flex max-w-3xl list-disc flex-col gap-3 pl-5 text-muted-foreground">
                  {city.pageContent.inquiryChecklist.map((item) => (
                    <li key={item.sv}>{getLocalizedText(item, language)}</li>
                  ))}
                </ul>
              )}

              <div className="grid md:grid-cols-2 gap-6">
                {(city.pageContent ? city.pageContent.processSteps.map((step) => getLocalizedText(step.title, language)) : [
                  translate('Brief och första samtal', 'Brief and first call', 'Brief i pierwszy kontakt'),
                  translate('24h-boendeplan', '24h housing plan', 'Plan zakwaterowania w 24h'),
                  translate('Kontrakt & inflytt', 'Contracts & move-in', 'Kontrakty i wprowadzenie'),
                  translate('Support under projektet', 'Support during the project', 'Wsparcie w trakcie projektu')
                ]).map((title, index) => (
                  <Card key={title} className="h-full min-w-0">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <div className="size-10 shrink-0 rounded-full bg-[#ff6300]/10 text-orange-700 flex items-center justify-center font-semibold">
                          {index + 1}
                        </div>
                        <CardTitle className="min-w-0 break-words">{title}</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-700">
                        {city.pageContent ? getLocalizedText(city.pageContent.processSteps[index].description, language) : (
                          <>
                        {index === 0 &&
                          translate(
                            'Vi behöver antal platser, datum och krav på parkering eller utrustning.',
                            'We need headcount, dates and any parking/equipment requirements.',
                            'Potrzebujemy liczby miejsc, terminów i ewentualnych wymagań parkingowych lub sprzętowych.'
                          )}
                        {index === 1 &&
                          translate(
                            `Vi skickar en lista med adresser i ${city.name}, planritningar och priser.`,
                            `We send a list of addresses in ${city.name} with layouts and budgets.`,
                            `Wysyłamy listę adresów w ${city.name} z rzutami i cenami.`
                          )}
                        {index === 2 &&
                          translate(
                            'Vi bokar, möblerar och slutstädar innan teamet flyttar in.',
                            'We sign leases, furnish and clean before the crew arrives.',
                            'Podpisujemy umowy, umeblowujemy i sprzątamy przed przyjazdem ekipy.'
                          )}
                        {index === 3 &&
                          translate(
                            'Samma kontaktperson löser extra sängar, byten och frågor under hela uppdraget.',
                            'The same contact handles extra beds, swaps and questions throughout the assignment.',
                            'Ta sama osoba opiekuje się dodatkowymi łóżkami, zmianami i pytaniami przez cały projekt.'
                          )}
                          </>
                        )}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Testimonial */}
        {city.testimonial && (
        <section className="section-spacing bg-gradient-to-br from-nordic-900 to-nordic-700 text-white">
          <div className="container mx-auto px-6 md:px-8">
            <div className="max-w-4xl mx-auto text-center">
              <Star className="h-10 w-10 text-[#ff6300] mx-auto mb-4" />
              <p className="text-2xl md:text-3xl leading-relaxed mb-6">
                “{getLocalizedText(city.testimonial.quote, language)}”
              </p>
              <p className="text-white/80">
                {city.testimonial.author} · {getLocalizedText(city.testimonial.role, language)}, {city.testimonial.company}
              </p>
            </div>
          </div>
        </section>
        )}

        {/* FAQ */}
        <section id="faq" className="section-spacing scroll-mt-28 bg-white border-t border-nordic-100">
          <div className="container mx-auto px-6 md:px-8">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-3xl font-bold text-nordic-900 mb-6">
                {translate(
                  `Vanliga frågor om personalboende i ${city.name}`,
                  `FAQ about worker accommodation in ${city.name}`,
                  `Najczęstsze pytania o noclegi pracownicze w ${city.name}`
                )}
              </h2>
              <Accordion type="single" collapsible>
                {faqItems.map((item, index) => (
                  <AccordionItem value={`faq-${index}`} key={item.question.sv}>
                    <AccordionTrigger className="text-left text-lg">
                      {getLocalizedText(item.question, language)}
                    </AccordionTrigger>
                    <AccordionContent
                      forceMount={city.guide ? true : undefined}
                      className="text-gray-700 leading-relaxed"
                    >
                      {getLocalizedText(item.answer, language)}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <p className="mt-6 text-gray-700">
                <Link href={CORPORATE_APARTMENT_PATHS[locale]} className="font-semibold text-nordic-900 underline decoration-[#ff6300] underline-offset-4">
                  {corporateApartmentCopy[locale].cityPageLink}
                </Link>
              </p>
              {locale !== 'pl' && relocationCopy[locale].cities.some((item) => item.slug === city.slug) && (
                <p className="mt-6 text-gray-700">
                  <Link href={RELOCATION_PATHS[locale]} className="font-semibold text-nordic-900 underline decoration-[#ff6300] underline-offset-4">
                    {translate(
                      `Boende för forskare, ingenjörer och relocation i ${city.name}`,
                      `Housing for researchers, engineers and relocation in ${city.name}`,
                      ''
                    )}
                  </Link>
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Nearby cities */}
        {nearbyCities.length > 0 && (
          <section className="section-spacing bg-nordic-50 border-t border-nordic-100">
            <div className="container mx-auto px-6 md:px-8">
              <div className="max-w-5xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-2xl font-semibold text-nordic-900">
                      {translate('Personalboende i närliggande städer', 'Worker accommodation in nearby cities', 'Noclegi pracownicze w okolicznych miastach')}
                    </h2>
                    <p className="text-gray-600 mt-2">
                      {translate(
                        'Vi synkar kontrakt och kontaktperson så ni får samma service i hela regionen.',
                        'We sync contracts and keep one contact so you get the same service across the region.',
                        'Synchronizujemy umowy i kontakt, abyście mieli tę samą obsługę w całym regionie.'
                      )}
                    </p>
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  {nearbyCities.map((nearCity) => (
                    <Link
                      key={nearCity.slug}
                      href={cityHref(nearCity.slug)}
                      className="flex items-center justify-between rounded-2xl border border-nordic-100 bg-white px-5 py-4 hover:border-[#ff6300]/60 hover:shadow-lg transition"
                    >
                      <div>
                        <p className="text-lg font-semibold text-nordic-900">{nearCity.name}</p>
                        <p className="text-sm text-gray-500">{nearCity.region}</p>
                      </div>
                      <ArrowRight className="h-5 w-5 text-orange-700" />
                    </Link>
                  ))}
                </div>
                <p className="mt-6 text-sm text-gray-600">
                  {translate('Gäller projektet flera orter? Läs om ', 'Does the project span several locations? Read about ', 'Projekt obejmuje kilka miejscowości? Zobacz ')}
                  <Link href={translate('/for-foretag', '/en/corporate-housing-sweden', '/pl/zakwaterowanie-firmowe')} className="font-medium text-orange-700 hover:underline">
                    {translate('företagsbostäder och personalboende i hela Sverige', 'corporate housing across Sweden', 'zakwaterowanie firmowe w całej Szwecji')}
                  </Link>
                  .
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Direktkontakt & länk upp till intresseanmälan */}
        <BottomContactBand />
      </main>

      <Footer />
      <MobileStickyFormCTA
        targetId="hero-inquiry"
        primaryLabel={translate('Skicka förfrågan', 'Send inquiry', 'Wyślij zapytanie')}
        phoneLabel={translate('Ring oss', 'Call us', 'Zadzwoń')}
      />
    </div>
  );
};

export default CityPage;
