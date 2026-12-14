'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Home } from 'lucide-react';
import { HOME_PATHS } from '@/data/home-paths';
import { getCityBySlug } from '@/data/cities';
import { useLanguage } from '@/contexts/LanguageContext';

const CITIES_LABEL = { sv: 'Städer', en: 'Cities', pl: 'Miasta' } as const;
const HOME_LABEL = { sv: 'Hem', en: 'Home', pl: 'Strona główna' } as const;

const Breadcrumbs = () => {
  const pathname = usePathname();
  const { language } = useLanguage();
  const pathSegments = pathname.split('/').filter(Boolean);
  
  if (pathSegments.length === 0) return null;

  // Stadssidor på alla tre språk: /stad/<ort>, /en/corporate-housing/<ort>, /pl/zakwaterowanie/<ort>
  const [first, second, third] = pathSegments;
  const citySlug =
    first === 'stad' ? second
    : (first === 'en' && second === 'corporate-housing') || (first === 'pl' && second === 'zakwaterowanie') ? third
    : undefined;
  const homeHref = HOME_PATHS[language];

  return (
    <nav className="bg-gray-50 border-b border-gray-200 py-3 mt-20 md:mt-24">
      <div className="container mx-auto px-4">
        <ol className="flex items-center space-x-2 text-sm">
          <li>
            <Link
              href={homeHref}
              className="flex items-center text-gray-600 hover:text-nordic-600 transition-colors"
            >
              <Home className="h-4 w-4 mr-1" />
              {HOME_LABEL[language]}
            </Link>
          </li>
          
          {citySlug && (
            <>
              <li className="flex items-center gap-2">
                <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
                <Link href={`${homeHref}#cities`} className="text-gray-600 hover:text-nordic-600">{CITIES_LABEL[language]}</Link>
              </li>
              <li className="flex items-center gap-2">
                <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
                <span className="text-nordic-600 font-medium" aria-current="page">
                  {getCityBySlug(citySlug)?.name || citySlug}
                </span>
              </li>
            </>
          )}
        </ol>
      </div>
    </nav>
  );
};

export default Breadcrumbs;