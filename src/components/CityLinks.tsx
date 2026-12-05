'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useLanguage } from '@/contexts/LanguageContext';
import { type AvailableLanguages } from '@/data/translations';
import { cities } from '@/data/cities';
import { cityImage } from '@/data/city-images';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { searchCities } from '@/lib/city-search';
import { PREFILL_CITY_EVENT } from '@/components/HeroIntentForm';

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
  { slug: 'osthammar', hook: { sv: 'Forsmark och SKB:s slutförvar', en: 'Forsmark and the SKB repository', pl: 'Forsmark i składowisko SKB' } },
  { slug: 'varberg', hook: { sv: 'Ringhals revisioner och avveckling', en: 'Ringhals outages and decommissioning', pl: 'Remonty i likwidacja Ringhals' } },
  { slug: 'monsteras', hook: { sv: 'Södra Cell och industriservice', en: 'Södra Cell and industrial services', pl: 'Södra Cell i usługi przemysłowe' } },
];

const translations: Record<AvailableLanguages, {
  title: string;
  subtitle: string;
  allCities: string;
  searchLabel: string;
  searchPlaceholder: string;
  nearby: (place: string) => string;
  noPage: (place: string) => string;
  askFor: (place: string) => string;
}> = {
  sv: {
    title: 'Företagsboende i hela Sverige',
    subtitle: 'Personalboende och projektboende i Sveriges största städer och industriknutpunkter',
    allCities: 'Alla orter',
    searchLabel: 'Sök ort',
    searchPlaceholder: 'Sök ort, t.ex. Avesta eller Luleå',
    nearby: (place) => `sidan för ${place}`,
    noPage: (place) => `Vi har ingen egen sida för ${place} ännu, men vi ordnar boende i hela Sverige.`,
    askFor: (place) => `Skicka förfrågan för ${place}`,
  },
  en: {
    title: 'Corporate housing across Sweden',
    subtitle: "Staff accommodation and project housing in Sweden's largest cities and industrial hubs",
    allCities: 'All locations',
    searchLabel: 'Search location',
    searchPlaceholder: 'Search a town, e.g. Avesta or Luleå',
    nearby: (place) => `see ${place}`,
    noPage: (place) => `We don't have a page for ${place} yet, but we arrange housing anywhere in Sweden.`,
    askFor: (place) => `Send a request for ${place}`,
  },
  pl: {
    title: 'Zakwaterowanie firmowe w całej Szwecji',
    subtitle: 'Noclegi pracownicze i projektowe w największych miastach i węzłach przemysłowych Szwecji',
    allCities: 'Wszystkie miejscowości',
    searchLabel: 'Szukaj miejscowości',
    searchPlaceholder: 'Szukaj miejscowości, np. Avesta lub Luleå',
    nearby: (place) => `zobacz ${place}`,
    noPage: (place) => `Nie mamy jeszcze strony dla ${place}, ale organizujemy zakwaterowanie w całej Szwecji.`,
    askFor: (place) => `Wyślij zapytanie dla ${place}`,
  },
};

const CityLinks = () => {
  const { language } = useLanguage();
  const t = translations[language];
  const router = useRouter();
  const [query, setQuery] = useState('');
  const hits = useMemo(() => searchCities(query), [query]);
  const trimmed = query.trim();

  const allCities = useMemo(() => [...cities].sort((a, b) => a.name.localeCompare(b.name, 'sv')), []);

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

  // Ort utan egen sida: fyll i orten i snabbformuläret och gå dit.
  const askForPlace = () => {
    window.dispatchEvent(new CustomEvent(PREFILL_CITY_EVENT, { detail: trimmed }));
    const form = document.getElementById('hero-inquiry') ?? document.getElementById('inquiry');
    if (form) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else router.push('/#hero-inquiry');
  };

  return (
    <section id="cities" className="scroll-mt-28 py-16 bg-nordic-50 border-t border-nordic-100">
      <div className="container mx-auto px-6 md:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-semibold text-nordic-900 mb-2">
              {t.title}
            </h2>
            <p className="text-sm text-gray-600">{t.subtitle}</p>
          </div>

          {/* Ortssök: stadssidor + närliggande orter (Avesta → Horndal) */}
          <form
            role="search"
            className="relative mx-auto mb-10 max-w-xl"
            onSubmit={(e) => {
              e.preventDefault();
              if (hits[0]) router.push(cityLink(hits[0].city.slug));
              else if (trimmed.length >= 2) askForPlace();
            }}
          >
            <label htmlFor="city-search" className="sr-only">{t.searchLabel}</label>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-nordic-400" aria-hidden="true" />
            <input
              id="city-search"
              type="search"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-describedby={trimmed.length >= 2 ? 'city-search-results' : undefined}
              className="h-14 w-full rounded-2xl border border-nordic-200 bg-white pl-12 pr-4 text-base text-nordic-900 shadow-sm placeholder:text-nordic-400 focus:border-[#ff6300] focus:outline-none focus:ring-2 focus:ring-[#ff6300]/30"
            />
            {trimmed.length >= 2 && (
              <div id="city-search-results" aria-live="polite" className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-nordic-200 bg-white text-left shadow-xl">
                {hits.length > 0 ? (
                  <ul>
                    {hits.map(({ city, via }) => (
                      <li key={city.slug}>
                        <Link
                          href={cityLink(city.slug)}
                          className="flex items-center gap-3 px-4 py-3 text-sm text-nordic-900 hover:bg-nordic-50 focus:bg-nordic-50 focus:outline-none"
                        >
                          <MapPin className="h-4 w-4 shrink-0 text-orange-700" />
                          <span className="font-medium">{via ?? city.name}</span>
                          <span className="text-nordic-500">{via ? t.nearby(city.name) : city.region}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="space-y-3 p-4 text-sm text-nordic-700">
                    <p>{t.noPage(trimmed)}</p>
                    <button
                      type="button"
                      onClick={askForPlace}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#ff6300] px-4 py-2.5 font-semibold text-white hover:bg-[#e55a00]"
                    >
                      {t.askFor(trimmed)} <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </form>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-10">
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

          {/* Alla stadssidor som lätta textlänkar: håller kvar startsidans interna länkar
              till varje stadssida (SEO) utan en tung länsruta per region. */}
          <nav aria-labelledby="all-cities-title" className="text-center">
            <h3 id="all-cities-title" className="mb-3 text-xs font-semibold uppercase tracking-widest text-nordic-500">
              {t.allCities}
            </h3>
            <ul className="flex flex-wrap justify-center gap-x-1 gap-y-1.5 text-sm leading-relaxed">
              {allCities.map((city, i) => (
                <li key={city.slug} className="text-nordic-700">
                  <Link href={cityLink(city.slug)} className="rounded px-1 hover:text-[#ff6300] hover:underline underline-offset-4">
                    {city.name}
                  </Link>
                  {i < allCities.length - 1 && <span aria-hidden="true" className="text-nordic-300"> ·</span>}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
};

export default CityLinks;
