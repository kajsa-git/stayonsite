'use client'

import { useLanguage } from '@/contexts/LanguageContext';
import { Phone, Mail, MapPin, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trackPhoneClick, trackWhatsAppClick, trackEmailClick } from '@/lib/gtag';
import Link from 'next/link';
import { HOME_PATHS } from '@/data/home-paths';
import { DATACENTER_PATHS } from '@/data/datacenter';
import { RELOCATION_PATHS, relocationCopy, toRelocationLocale } from '@/data/relocation';
import { CORPORATE_APARTMENT_PATHS, corporateApartmentCopy, toCorporateApartmentLocale } from '@/data/corporate-apartments';
import { OPENAI_PIXEL_ID, OPEN_CONSENT_SETTINGS_EVENT } from '@/lib/openai-pixel';
// Sajtvid länksignal till de viktigaste stadssidorna (rubriken "Företagsboende per stad"
// ger sammanhanget) — utan den rankar startsidan i stället för stadssidan på "företagsboende <stad>".
const popularCities: { slug: string; name: string }[] = [
  { slug: 'stockholm', name: 'Stockholm' },
  { slug: 'goteborg', name: 'Göteborg' },
  { slug: 'boden', name: 'Boden' },
  { slug: 'lulea', name: 'Luleå' },
  { slug: 'gavle', name: 'Gävle' },
  { slug: 'oskarshamn', name: 'Oskarshamn' },
  { slug: 'umea', name: 'Umeå' },
  { slug: 'vasteras', name: 'Västerås' },
];

const cityColumn = {
  sv: { heading: 'Företagsboende per stad', label: (name: string) => name, href: (slug: string) => `/stad/${slug}` },
  en: { heading: 'Corporate housing by city', label: (name: string) => name, href: (slug: string) => `/en/corporate-housing/${slug}` },
  pl: { heading: 'Zakwaterowanie według miasta', label: (name: string) => name, href: (slug: string) => `/pl/zakwaterowanie/${slug}` },
};

const CITIES_LABEL = { sv: 'Städer', en: 'Cities', pl: 'Miasta' } as const;
const CONTACT_LABEL = { sv: 'Kontakt', en: 'Contact', pl: 'Kontakt' } as const;
const PROJECT_LABEL = { sv: 'Projektboende', en: 'Project housing', pl: 'Zakwaterowanie projektowe' } as const;

const Footer = () => {
  const { t, language } = useLanguage();
  const homeHref = HOME_PATHS[language];
  const currentYear = new Date().getFullYear();
  const cityCol = cityColumn[language] ?? cityColumn.sv;
  return <footer id="contact" className="bg-primary text-white border-t border-white/10">
      <div className="container mx-auto px-6 md:px-8 py-14 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 md:gap-12">
          <div className="space-y-5">
            <img src="/stayonsite-logo-white.png" alt="StayOnSite" className="h-7 w-auto" />
            <p className="text-sm leading-relaxed text-white/80">
              {t('footer.description')}
            </p>
            <p className="text-sm font-medium text-white/90">{t('footer.minimumStay')}</p>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="rounded-lg bg-accent hover:bg-[#cc4700] text-white font-semibold h-11 px-5">
                <a href="tel:+46762498486" onClick={trackPhoneClick}>
                  <Phone size={16} className="mr-2" />
                  {t('nav.call')}
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-lg border-white/30 bg-white/10 hover:bg-white/20 text-white h-11 px-5"
              >
                <a href="https://wa.me/46762498486" onClick={trackWhatsAppClick} target="_blank" rel="noreferrer">
                  <MessageCircle size={16} className="mr-2" />
                  {t('hero.ctaWhatsapp')}
                </a>
              </Button>
            </div>
          </div>
          
          <div>
            <h3 className="text-base font-semibold uppercase tracking-wider mb-5 text-white/90">{t('footer.contact')}</h3>
            <address className="not-italic space-y-4 text-sm">
              <div className="flex items-center">
                <div className="mr-3.5 w-9 h-9 rounded-lg flex items-center justify-center bg-white/10 border border-white/15">
                  <Phone size={16} className="text-[#ff8547]" />
                </div>
                <a href="tel:+46762498486" onClick={trackPhoneClick} className="font-semibold tabular-nums hover:text-[#ff8547] transition-colors">
                  +46 76-249 84 86
                </a>
              </div>
              <div className="flex items-center">
                <div className="mr-3.5 w-9 h-9 rounded-lg flex items-center justify-center bg-white/10 border border-white/15">
                  <Mail size={16} className="text-[#ff8547]" />
                </div>
                <a href="mailto:info@stayonsite.se" onClick={trackEmailClick} className="font-semibold hover:text-[#ff8547] transition-colors">
                  info@stayonsite.se
                </a>
              </div>
              <div className="flex items-center">
                <div className="mr-3.5 w-9 h-9 rounded-lg flex items-center justify-center bg-white/10 border border-white/15">
                  <MapPin size={16} className="text-[#ff8547]" />
                </div>
                <span className="text-white/80">{t('footer.location')}</span>
              </div>
            </address>
          </div>
          
          <div>
            <h3 className="text-base font-semibold uppercase tracking-wider mb-5 text-white/90">{t('footer.quickLinks')}</h3>
            <ul className="grid grid-cols-1 gap-2.5 text-sm text-white/80">
              <li>
                <a href={`${homeHref}#references`} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  {t('nav.references')}
                </a>
              </li>
              <li>
                <a href={`${homeHref}#cities`} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  {CITIES_LABEL[language]}
                </a>
              </li>
              <li>
                <Link prefetch={false} href="/for-husagare" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  {t('nav.homeowner')}
                </Link>
              </li>
              <li>
                <a href={language === 'sv' ? '/for-foretag' : homeHref} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  {t('nav.forCompanies')}
                </a>
              </li>
              <li>
                <a href={language === 'sv' ? '/projektboende' : `${homeHref}#boendeexempel`} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  {PROJECT_LABEL[language]}
                </a>
              </li>
              <li>
                <Link href={CORPORATE_APARTMENT_PATHS[toCorporateApartmentLocale(language)]} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  {corporateApartmentCopy[toCorporateApartmentLocale(language)].nav}
                </Link>
              </li>
              <li>
                <Link href={DATACENTER_PATHS[language]} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  {t('datacenter.nav')}
                </Link>
              </li>
              {language !== 'pl' && (
                <li>
                  <Link href={RELOCATION_PATHS[toRelocationLocale(language)]} className="font-light flex items-center hover:text-white transition-colors duration-300">
                    {relocationCopy[toRelocationLocale(language)].nav}
                  </Link>
                </li>
              )}
              <li>
                <Link href="/boenden" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  {t('nav.availableHousing')}
                </Link>
              </li>
              <li>
                <a href={language === 'en' ? '/en/about' : '/om-oss'} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  {t('nav.about') || 'Om oss'}
                </a>
              </li>
              <li>
                <a href={language === 'sv' ? '/kontakt' : `${homeHref}#inquiry`} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  {CONTACT_LABEL[language]}
                </a>
              </li>
              <li>
                <a href="/press" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  Press
                </a>
              </li>
              <li>
                <Link href={language === 'en' ? '/en/blog' : '/blogg'} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  {t('blog.nav')}
                </Link>
              </li>
              {language === 'sv' && (
                <li>
                  <Link href="/blogg/redaktionella-riktlinjer" className="font-light flex items-center hover:text-white transition-colors duration-300">
                    Redaktionella riktlinjer
                  </Link>
                </li>
              )}
              <li>
                <a href={HOME_PATHS.en} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  Corporate Housing in Sweden (EN)
                </a>
              </li>
              <li>
                <a href="/pl/zakwaterowanie-firmowe" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  Zakwaterowanie Firmowe (PL)
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-base font-semibold uppercase tracking-wider mb-5 text-white/90">{cityCol.heading}</h3>
            <ul className="grid grid-cols-1 gap-2.5 text-sm text-white/80">
              {popularCities.map((city) => (
                <li key={city.slug}>
                  <a href={cityCol.href(city.slug)} className="font-light flex items-center hover:text-white transition-colors duration-300">
                    {cityCol.label(city.name)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        
        <div className="mt-16 pt-8 text-center border-t border-white/10">
          <p className="font-light text-white/50">&copy; {currentYear} StayOnSite AB · Org.nr 559213-7102. {t('footer.rights')}.</p>
          <p className="font-light text-white/40 mt-2">{t('footer.care')}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
            <a href="/integritetspolicy" className="inline-flex min-h-11 items-center text-white/70 underline hover:text-white">
              {t('cookie.privacy')}
            </a>
            {OPENAI_PIXEL_ID && (
              <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_SETTINGS_EVENT))} className="inline-flex min-h-11 items-center text-white/70 underline hover:text-white">
                {t('cookie.settings')}
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>;
};
export default Footer;
