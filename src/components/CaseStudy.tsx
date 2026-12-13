'use client'

import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';
import { motion } from 'framer-motion';
import { trackPhoneClick, trackWhatsAppClick, trackEmailClick } from '@/lib/gtag';
import { ArrowRight, Mail, MessageCircle, Phone } from 'lucide-react';
import { Button } from './ui/button';
import { cities } from '@/data/cities';
import { FEATURED_CASE_ID, getCustomerCase, type CustomerCase } from '@/data/customer-cases';
import { getLocalizedText } from '@/lib/utils';

interface CaseStudyProps {
  /** Vilket case som visas. Utan värde: startsidans utvalda case. */
  caseItem?: CustomerCase;
  /** Länka vidare till ortens stadssida (startsidan; inte på stadssidan själv). */
  linkToCity?: boolean;
  /** På stadssidan: kontaktkortet frågar om boende på just den orten, inte "annan ort". */
  askAboutCity?: boolean;
}

const cityHref = (slug: string, language: string) => {
  if (language === 'en') return `/en/corporate-housing/${slug}`;
  if (language === 'pl') return `/pl/zakwaterowanie/${slug}`;
  return `/stad/${slug}`;
};

const CaseStudy = ({ caseItem, linkToCity = false, askAboutCity = false }: CaseStudyProps) => {
  const { t, language } = useLanguage();
  const item = caseItem ?? getCustomerCase(FEATURED_CASE_ID);
  if (!item) return null;

  const text = (value: Parameters<typeof getLocalizedText>[0]) => getLocalizedText(value, language);
  const cityName = cities.find((c) => c.slug === item.citySlug)?.name;
  const cityLinkLabel =
    language === 'en'
      ? `Corporate housing in ${cityName}`
      : language === 'pl'
        ? `Zakwaterowanie w ${cityName}`
        : `Boende i ${cityName}`;
  const contactQuestion =
    askAboutCity && cityName
      ? language === 'en'
        ? `Need accommodation in ${cityName}?`
        : language === 'pl'
          ? `Potrzebujesz zakwaterowania w ${cityName}?`
          : `Behöver du boende i ${cityName}?`
      : t('case.cta.question');

  return (
    <section id="case" className="section-spacing scroll-mt-28 bg-white">
      <div className="container mx-auto px-6 md:px-12">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1fr,400px] items-stretch">
          {/* Case Content Side */}
          {/* Ingen fade-in här: caset ska synas i den statiska HTML:en (crawlers). */}
          <motion.div
            initial={false}
            viewport={{ once: true }}
            className="relative overflow-hidden rounded-2xl min-h-[540px] md:min-h-[480px] flex flex-col"
          >
            {/* Background image */}
            <img
              src={item.image.src}
              srcSet={item.image.srcSet}
              sizes={item.image.srcSet ? '(max-width: 1024px) 100vw, 45vw' : undefined}
              alt={text(item.image.alt)}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full"
              style={{
                objectFit: 'cover',
                objectPosition: item.image.position ?? 'center'
              }}
            />
            {/* Stronger gradient overlay on mobile for text readability */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-black/70 md:bg-black/40" />
            
            <div className="relative z-10 h-full p-8 md:p-14 flex flex-col">
              <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-5 py-1.5 text-[11px] font-bold uppercase tracking-[0.3em] text-white w-fit mb-6">
                {t('case.tagline')}
                {cityName && ` · ${cityName}`}
              </span>
              <h2 className="text-3xl md:text-5xl text-white font-display font-bold leading-tight max-w-2xl">{text(item.title)}</h2>
              <p className="text-lg md:text-xl text-white/80 mt-4 font-light">{text(item.subtitle)}</p>

              <ol className="mt-12 space-y-10">
                {item.timeline.map((step, index) => (
                  <li key={index} className="flex gap-6">
                    <div className="flex flex-col items-center">
                      <div className="h-6 w-6 rounded-full border-2 border-accent bg-white flex items-center justify-center">
                        <div className="h-2 w-2 rounded-full bg-accent" />
                      </div>
                      {index < item.timeline.length - 1 && <div className="flex-1 w-px bg-white/20 mt-2" />}
                    </div>
                    <div>
                      <p className="text-xl font-bold text-white mb-1">{text(step.title)}</p>
                      <p className="text-base text-white/70 font-medium leading-relaxed">{text(step.description)}</p>
                    </div>
                  </li>
                ))}
              </ol>

              {linkToCity && cityName && (
                <Link
                  href={cityHref(item.citySlug, language)}
                  className="mt-auto pt-10 inline-flex w-fit items-center gap-2 text-base font-bold text-white underline-offset-4 hover:underline"
                >
                  {cityLinkLabel}
                  <ArrowRight size={18} />
                </Link>
              )}
            </div>
          </motion.div>

          {/* Personality Contact Side */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative h-full"
          >
            <div className="absolute -inset-1 bg-accent/20 rounded-[2.5rem] blur-2xl opacity-10" />
            
            <div className="relative h-full rounded-2xl bg-white shadow-lg border border-nordic-200 p-7 md:p-9 flex flex-col items-center text-center overflow-hidden">
              {/* Decorative top shape */}
              <div className="absolute top-0 left-0 w-full h-28 bg-nordic-50 -z-0" />
              
              {/* Profile Image */}
              <div className="relative z-10 flex items-center justify-center mb-7">
                <div className="relative w-28 h-28 rounded-2xl overflow-hidden border-4 border-white shadow-md">
                  <img src="/images/kajsa.webp" alt={t('image.kajsa.alt')} loading="lazy" className="w-full h-full object-cover" />
                </div>
              </div>

              <div className="relative z-10 flex-grow flex flex-col">
                <h3 className="text-2xl font-display font-bold text-primary mb-3 leading-snug">
                  {contactQuestion}
                </h3>
                <p className="text-nordic-600 mb-8 text-base leading-relaxed">
                  {t('case.cta.description')}
                </p>

                <div className="mt-auto space-y-3 w-full">
                  <div className="grid grid-cols-2 gap-3">
                    <Button 
                      variant="outline"
                      className="rounded-xl h-12 border-nordic-200 hover:bg-nordic-50 text-primary font-semibold text-sm transition-colors flex items-center justify-center gap-2"
                      asChild
                    >
                      <a href="https://wa.me/46762498486" onClick={trackWhatsAppClick} target="_blank" rel="noreferrer">
                        <MessageCircle size={17} />
                        WhatsApp
                      </a>
                    </Button>
                    <Button 
                      variant="outline"
                      className="rounded-xl h-12 border-nordic-200 hover:bg-nordic-50 text-primary font-semibold text-sm transition-colors flex items-center justify-center gap-2"
                      asChild
                    >
                      <a href="mailto:kajsa@stayonsite.se" onClick={trackEmailClick}>
                        <Mail size={17} />
                        Mail
                      </a>
                    </Button>
                  </div>
                  
                  <Button 
                    className="w-full rounded-xl h-12 bg-accent hover:bg-[#cc4700] text-white font-bold text-base shadow-sm transition-colors flex items-center justify-center gap-2"
                    asChild
                  >
                    <a href="tel:+46762498486" onClick={trackPhoneClick}>
                      <Phone size={17} />
                      {t('case.cta.callDirect')}
                    </a>
                  </Button>
                  
                  <p className="text-xs font-semibold text-nordic-500 pt-2">
                    {t('case.cta.responseTime')}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default CaseStudy;
