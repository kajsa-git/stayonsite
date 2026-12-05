'use client'

import { useLanguage } from '@/contexts/LanguageContext';
import { Phone, Mail, MapPin, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trackPhoneClick, trackWhatsAppClick, trackEmailClick } from '@/lib/gtag';
import Link from 'next/link';
import { DATACENTER_PATHS } from '@/data/datacenter';
import { OPENAI_PIXEL_ID, OPEN_CONSENT_SETTINGS_EVENT } from '@/lib/openai-pixel';
// Sajtvid länksignal till de viktigaste stadssidorna med beskrivande ankartext —
// utan den rankar startsidan i stället för stadssidan på "företagsboende <stad>".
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
  sv: { heading: 'Företagsboende per stad', label: (name: string) => `Företagsboende ${name}`, href: (slug: string) => `/stad/${slug}` },
  en: { heading: 'Corporate housing by city', label: (name: string) => `Corporate housing ${name}`, href: (slug: string) => `/en/corporate-housing/${slug}` },
  pl: { heading: 'Zakwaterowanie według miasta', label: (name: string) => `Zakwaterowanie ${name}`, href: (slug: string) => `/pl/zakwaterowanie/${slug}` },
};

const CITIES_LABEL = { sv: 'Städer', en: 'Cities', pl: 'Miasta' } as const;
const CONTACT_LABEL = { sv: 'Kontakt', en: 'Contact', pl: 'Kontakt' } as const;
const PROJECT_LABEL = { sv: 'Projektboende', en: 'Project housing', pl: 'Zakwaterowanie projektowe' } as const;

const Footer = () => {
  const { t, language } = useLanguage();
  const currentYear = new Date().getFullYear();
  const cityCol = cityColumn[language] ?? cityColumn.sv;
  return <footer id="contact" className="bg-nordic-800 text-white nordic-texture border-t border-nordic-700">
      <div className="container mx-auto px-6 md:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 md:gap-16">
          <div className="space-y-6">
            <p className="text-sm uppercase tracking-[0.4em] text-white/60">StayOnSite</p>
            <p className="text-white/80">
              {t('footer.description')}
            </p>
            <p className="text-white/80">{t('footer.minimumStay')}</p>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="rounded-full bg-[#ff6300] hover:bg-[#e25200] text-white h-11 px-5">
                <a href="tel:+46762498486" onClick={trackPhoneClick}>
                  <Phone size={16} className="mr-2" />
                  {t('nav.call')}
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-full border-white/40 bg-white/10 hover:bg-white/20 text-white h-11 px-5"
              >
                <a href="https://wa.me/46762498486" onClick={trackWhatsAppClick} target="_blank" rel="noreferrer">
                  <MessageCircle size={16} className="mr-2" />
                  {t('hero.ctaWhatsapp')}
                </a>
              </Button>
            </div>
          </div>
          
          <div>
            <h3 className="text-xl font-semibold mb-6 text-white">{t('footer.contact')}</h3>
            <address className="not-italic space-y-6">
              <div className="flex items-center">
                <div className="mr-4 w-10 h-10 rounded-full flex items-center justify-center border border-white/40">
                  <Phone size={18} className="text-[#ff6300]" />
                </div>
                <a href="tel:+46762498486" onClick={trackPhoneClick} className="font-medium hover:text-[#ff6300] transition-colors duration-300">
                  +46 76-249 84 86
                </a>
              </div>
              <div className="flex items-center">
                <div className="mr-4 w-10 h-10 rounded-full flex items-center justify-center border border-white/40">
                  <Mail size={18} className="text-[#ff6300]" />
                </div>
                <a href="mailto:info@stayonsite.se" onClick={trackEmailClick} className="font-medium hover:text-[#ff6300] transition-colors duration-300">
                  info@stayonsite.se
                </a>
              </div>
              <div className="flex items-center">
                <div className="mr-4 w-10 h-10 rounded-full flex items-center justify-center border border-white/40">
                  <MapPin size={18} className="text-[#ff6300]" />
                </div>
                <span className="font-light text-white/80">{t('footer.location')}</span>
              </div>
            </address>
          </div>
          
          <div>
            <h3 className="text-xl font-semibold mb-6 text-white">{t('footer.quickLinks')}</h3>
            <ul className="grid grid-cols-1 gap-4">
              <li>
                <a href="/#references" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  {t('nav.references')}
                </a>
              </li>
              <li>
                <a href="/#cities" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  {CITIES_LABEL[language]}
                </a>
              </li>
              <li>
                <a href="/for-husagare" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  {t('nav.homeowner')}
                </a>
              </li>
              <li>
                <a href="/for-foretag" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  {t('nav.forCompanies')}
                </a>
              </li>
              <li>
                <a href="/projektboende" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  {PROJECT_LABEL[language]}
                </a>
              </li>
              <li>
                <Link href={DATACENTER_PATHS[language]} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  {t('datacenter.nav')}
                </Link>
              </li>
              <li>
                <Link href="/boenden" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  {t('nav.availableHousing')}
                </Link>
              </li>
              <li>
                <a href="/om-oss" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  {t('nav.about') || 'Om oss'}
                </a>
              </li>
              <li>
                <a href="/kontakt" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  {CONTACT_LABEL[language]}
                </a>
              </li>
              <li>
                <a href="/press" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  Press
                </a>
              </li>
              <li>
                <Link href={language === 'en' ? '/en/blog' : '/blogg'} className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  {t('blog.nav')}
                </Link>
              </li>
              {language === 'sv' && (
                <li>
                  <Link href="/blogg/redaktionella-riktlinjer" className="font-light flex items-center hover:text-white transition-colors duration-300">
                    <div className="h-px w-6 bg-white/40 mr-3"></div>
                    Redaktionella riktlinjer
                  </Link>
                </li>
              )}
              <li>
                <a href="/en/corporate-housing-sweden" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  Corporate Housing (EN)
                </a>
              </li>
              <li>
                <a href="/pl/zakwaterowanie-firmowe" className="font-light flex items-center hover:text-white transition-colors duration-300">
                  <div className="h-px w-6 bg-white/40 mr-3"></div>
                  Zakwaterowanie Firmowe (PL)
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xl font-semibold mb-6 text-white">{cityCol.heading}</h3>
            <ul className="grid grid-cols-1 gap-4">
              {popularCities.map((city) => (
                <li key={city.slug}>
                  <a href={cityCol.href(city.slug)} className="font-light flex items-center hover:text-white transition-colors duration-300">
                    <div className="h-px w-6 bg-white/40 mr-3"></div>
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
