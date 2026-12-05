'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useLanguage } from '@/contexts/LanguageContext';
import { type AvailableLanguages } from '@/data/translations';
import { cities, type City } from '@/data/cities';
import { cityImage } from '@/data/city-images';
import { MapPin } from 'lucide-react';

// Orter som visas som bildkort överst (bilder: src/data/city-images.ts); orter utan
// bild visas bara i listan nedan.
const FEATURED: { slug: string; hook: Record<AvailableLanguages, string> }[] = [
  { slug: 'boden', hook: { sv: 'Stegra och Boden Industrial Park', en: 'Stegra and Boden Industrial Park', pl: 'Stegra i Boden Industrial Park' } },
  { slug: 'lulea', hook: { sv: 'SSAB, LKAB och hamnen på Svartön', en: 'SSAB, LKAB and the Svartön port', pl: 'SSAB, LKAB i port Svartön' } },
  { slug: 'kiruna', hook: { sv: 'LKAB och stadsflytten', en: 'LKAB and the town relocation', pl: 'LKAB i przenosiny miasta' } },
  { slug: 'gavle', hook: { sv: 'Hamnen, processindustri och datacenter', en: 'Port, process industry and data centres', pl: 'Port, przemysł i centra danych' } },
  { slug: 'ludvika', hook: { sv: 'Hitachi Energy och nätutbyggnad', en: 'Hitachi Energy and grid expansion', pl: 'Hitachi Energy i rozbudowa sieci' } },
  { slug: 'vasteras', hook: { sv: 'Hitachi Energy och Mälarenergi', en: 'Hitachi Energy and Mälarenergi', pl: 'Hitachi Energy i Mälarenergi' } },
  { slug: 'oskarshamn', hook: { sv: 'OKG i Simpevarp och industrin', en: 'OKG in Simpevarp and local industry', pl: 'OKG w Simpevarp i przemysł' } },
  { slug: 'monsteras', hook: { sv: 'Södra Cell och industriservice', en: 'Södra Cell and industrial services', pl: 'Södra Cell i usługi przemysłowe' } },
];

const translations: Record<AvailableLanguages, { title: string; subtitle: string; notFound: string; allCities: string }> = {
  sv: {
    allCities: 'Alla orter',
    title: 'Företagsboende i hela Sverige',
    subtitle: 'Personalboende och projektboende i Sveriges största städer och industriknutpunkter',
    notFound: 'Hittar du inte din stad? Vi löser boende var som helst i Sverige.',
  },
  en: {
    title: 'Corporate housing across Sweden',
    subtitle: "Staff accommodation and project housing in Sweden's largest cities and industrial hubs",
    notFound: 'Cannot find your city? We arrange housing anywhere in Sweden.',
    allCities: 'All locations',
  },
  pl: {
    title: 'Zakwaterowanie firmowe w całej Szwecji',
    subtitle: 'Noclegi pracownicze i projektowe w największych miastach i węzłach przemysłowych Szwecji',
    notFound: 'Nie możesz znaleźć swojego miasta? Organizujemy zakwaterowanie w dowolnym miejscu w Szwecji.',
    allCities: 'Wszystkie miejscowości',
  },
};

const CityLinks = () => {
  const { language } = useLanguage();
  const t = translations[language];

  const groupedByRegion = useMemo(() => {
    return cities.reduce<Record<string, City[]>>((acc, city) => {
      if (!acc[city.region]) acc[city.region] = [];
      acc[city.region].push(city);
      return acc;
    }, {});
  }, []);

  const sortedRegions = useMemo(
    () => Object.keys(groupedByRegion).sort((a, b) => a.localeCompare(b, 'sv')),
    [groupedByRegion]
  );

  const featured = useMemo(
    () =>
      FEATURED.flatMap(({ slug, hook }) => {
        const city = cities.find((c) => c.slug === slug);
        const image = cityImage(slug);
        return city && image ? [{ city, hook, image }] : [];
      }),
    []
  );

  const cityLink = (slug: string) => {
    if (language === 'en') return `/en/corporate-housing/${slug}`;
    if (language === 'pl') return `/pl/zakwaterowanie/${slug}`;
    return `/stad/${slug}`;
  };

  return (
    <section id="cities" className="scroll-mt-28 py-16 bg-nordic-50 border-t border-nordic-100">
      <div className="container mx-auto px-6 md:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-semibold text-nordic-900 mb-2">
              {t.title}
            </h2>
            <p className="text-sm text-gray-600">{t.subtitle}</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-12">
            {featured.map(({ city, hook, image }) => (
              <Link
                key={city.slug}
                href={cityLink(city.slug)}
                className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-nordic-200 shadow-sm hover:shadow-md transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6300] focus-visible:ring-offset-2"
              >
                <Image
                  src={image}
                  alt=""
                  fill
                  sizes="(max-width: 1023px) 50vw, 240px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3 md:p-4">
                  <h3 className="text-base md:text-lg font-semibold text-white leading-tight">{city.name}</h3>
                  <p className="mt-0.5 text-[11px] md:text-xs text-white/85 leading-snug">{hook[language]}</p>
                </div>
              </Link>
            ))}
          </div>

          <h3 className="text-xs uppercase tracking-widest text-nordic-500 font-semibold mb-4 text-center">
            {t.allCities}
          </h3>
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4">
            {sortedRegions.map((region) => (
              <div
                key={region}
                className="break-inside-avoid mb-4 bg-white rounded-2xl p-4 border border-nordic-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <h4 className="text-[10px] uppercase tracking-widest text-nordic-500 font-semibold mb-2.5">
                  {region}
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {groupedByRegion[region].map((city) => (
                    <Link
                      key={city.slug}
                      href={cityLink(city.slug)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-nordic-50 border border-nordic-200 hover:border-[#ff6300] hover:bg-[#ff6300]/5 transition-colors text-xs text-nordic-900 hover:text-[#ff6300]"
                    >
                      <MapPin className="h-3 w-3" />
                      {city.name}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-8">
            <p className="text-sm text-gray-600">{t.notFound}</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CityLinks;
