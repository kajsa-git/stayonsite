'use client'

import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';
import { ArrowRight, Check, MessageCircle, Phone, Star } from 'lucide-react';
import { displayRating } from '@/data/constants';
import HeroIntentForm from '@/components/HeroIntentForm';
import { trackPhoneClick, trackWhatsAppClick } from '@/lib/gtag';
import type { AvailableLanguages } from '@/data/translations';

const phoneHref = 'tel:+46762498486';
const whatsappHref = 'https://wa.me/46762498486';

const HERO_CRO: Record<
  AvailableLanguages,
  {
    badgeSuffix: string;
    bullets: Array<{ strong: string; rest: string }>;
    urgent: string;
    ownerPrompt: string;
  }
> = {
  sv: {
    badgeSuffix: 'på Google · Etableringspartner sedan 2016',
    bullets: [
      { strong: 'Fullt möblerat med eget kök & parkering', rest: ' — anpassat för arbetslag och servicebilar.' },
      { strong: 'Ett avtal och en samlingsfaktura', rest: ' — slipp samordna privata hyresvärdar.' },
      { strong: 'Förslag med pris & restid inom 24h', rest: ' — starkast på projektorter utanför storstäderna.' },
    ],
    urgent: 'Bråttom?',
    ownerPrompt: 'Äger du hus eller lägenhet? Hyr ut till företag',
  },
  en: {
    badgeSuffix: 'on Google · Swedish AB est. 2016',
    bullets: [
      { strong: 'Plan rooms by shift.', rest: ' Tell us who needs a private bedroom and how many vans need parking.' },
      { strong: 'Compare homes remotely.', rest: ' See photos, monthly rent and travel time to your site before you book.' },
      { strong: 'Work with one contact.', rest: ' We handle the contract, keys and consolidated invoicing.' },
    ],
    urgent: 'Urgent?',
    ownerPrompt: 'Own a house or apartment in Sweden? Rent it to companies',
  },
  pl: {
    badgeSuffix: 'w Google · Szwedzka spółka AB od 2016',
    bullets: [
      { strong: 'Umeblowane domy i mieszkania w całej Szwecji', rest: ' — kuchnia, Wi-Fi i parking dla aut firmowych.' },
      { strong: 'Szybka rezerwacja zdalna ze zdjęć', rest: ' — podajemy liczbę pokoi i czas dojazdu przed umową.' },
      { strong: 'Jedna umowa i jedna faktura VAT', rest: ' — propozycje w 24h dla ekip od 3 do 100+ osób.' },
    ],
    urgent: 'Pilne?',
    ownerPrompt: 'Wynajmij swój dom firmie (informacje po szwedzku)',
  },
};

const Hero = () => {
  const { t, language } = useLanguage();
  const cro = HERO_CRO[language] ?? HERO_CRO.sv;

  return (
    <section
      id="home"
      className="relative isolate overflow-hidden bg-primary pt-24 pb-12 md:pt-28 md:pb-16 lg:min-h-[640px] lg:flex lg:items-center"
    >
      {/* Bakgrundsbild som <img> för alt-text och LCP. Ingen intoning: framer-motion
          renderar opacity:0 i den statiska HTML:en, vilket fördröjde LCP med ~2 s. */}
      <div className="absolute inset-0 z-0">
        <img
          src="/images/hero-home.webp"
          alt={t('image.home.alt')}
          fetchPriority="high"
          className="h-full w-full object-cover object-center opacity-30"
        />
      </div>

      {/* Clean maritime navy gradient scrim for maximum text & form contrast */}
      <div className="absolute inset-0 z-10 bg-gradient-to-r from-primary via-primary/92 to-primary/78" />
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-primary via-transparent to-primary/40" />

      <div className="container relative z-20 mx-auto px-5 sm:px-6 md:px-12">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10 xl:gap-12">

          {/* Left: High-clarity B2B value proposition */}
          <div className="min-w-0 lg:col-span-6 space-y-5">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white/95 backdrop-blur-sm">
              <div className="flex items-center gap-0.5" aria-hidden="true">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-[#F4B400] text-[#F4B400]" />
                ))}
              </div>
              <span className="font-semibold">{displayRating(language)}</span>
              <span className="text-white/80">{cro.badgeSuffix}</span>
            </div>

            <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl xl:text-[3.35rem] font-bold leading-[1.08] tracking-tight text-white">
              {t('hero.title')}
            </h1>

            <p className="max-w-xl text-base md:text-lg text-white/85 leading-relaxed">
              {t('hero.subtitle')}
            </p>

            {/* 3 Concrete Value Bullets (replaces competing CTA buttons in hero) */}
            <ul className="space-y-2.5 pt-1 text-sm md:text-[15px] text-white/92">
              {cro.bullets.map((b) => (
                <li key={b.strong} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  <span className="leading-snug">
                    <strong className="font-semibold text-white">{b.strong}</strong>
                    <span className="text-white/80">{b.rest}</span>
                  </span>
                </li>
              ))}
            </ul>

            {/* Calm direct contact + quiet homeowner exit */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/15 pt-4 text-sm text-white/80">
              <span className="inline-flex items-center gap-2">
                <span className="text-white/65">{cro.urgent}</span>
                <a
                  href={phoneHref}
                  onClick={trackPhoneClick}
                  className="inline-flex items-center gap-1.5 font-semibold text-white tabular-nums hover:text-[#ff8547] transition-colors"
                >
                  <Phone size={15} className="text-[#ff8547]" aria-hidden="true" />
                  076-249 84 86
                </a>
              </span>
              <span className="text-white/30" aria-hidden="true">·</span>
              <a
                href={whatsappHref}
                onClick={trackWhatsAppClick}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-white/90 hover:text-[#ff8547] transition-colors"
              >
                <MessageCircle size={15} className="text-[#ff8547]" aria-hidden="true" />
                WhatsApp
              </a>
              <span className="hidden sm:inline text-white/30" aria-hidden="true">·</span>
              <Link
                href="/for-husagare"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-white/90 underline underline-offset-4 decoration-[#ff8547]/70 hover:text-white hover:decoration-[#ff8547] transition-colors"
              >
                {cro.ownerPrompt}
                <ArrowRight size={14} className="text-[#ff8547]" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right: Crisp Solid White 2-Step Qualifying Conversion Card */}
          <div className="min-w-0 lg:col-span-6">
            <HeroIntentForm />
          </div>

        </div>
      </div>
    </section>
  );
};

export default Hero;
