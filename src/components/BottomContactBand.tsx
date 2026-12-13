'use client';

import { ArrowUp, Mail, MessageCircle, Phone } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { AvailableLanguages } from '@/data/translations';
import { trackEmailClick, trackPhoneClick, trackWhatsAppClick } from '@/lib/gtag';

const COPY: Record<
  AvailableLanguages,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    phoneLabel: string;
    emailLabel: string;
    whatsappLabel: string;
    whatsappSub: string;
    scrollUpBtn: string;
  }
> = {
  sv: {
    eyebrow: 'Direktkontakt',
    title: 'Vill du prata direkt med oss?',
    subtitle: 'Ring, mejla eller skriv på WhatsApp — vi återkommer oftast inom några timmar.',
    phoneLabel: 'Telefon',
    emailLabel: 'E-post',
    whatsappLabel: 'WhatsApp',
    whatsappSub: 'Skicka meddelande direkt',
    scrollUpBtn: 'Till intresseanmälan',
  },
  en: {
    eyebrow: 'Direct contact',
    title: 'Prefer to reach us directly?',
    subtitle: 'Call, email or message us on WhatsApp — we usually reply within a few hours.',
    phoneLabel: 'Phone',
    emailLabel: 'Email',
    whatsappLabel: 'WhatsApp',
    whatsappSub: 'Message us directly',
    scrollUpBtn: 'Go to inquiry form',
  },
  pl: {
    eyebrow: 'Kontakt bezpośredni',
    title: 'Wolisz skontaktować się bezpośrednio?',
    subtitle: 'Zadzwoń, napisz e-mail lub wiadomość na WhatsApp — zazwyczaj odpowiadamy w ciągu kilku godzin.',
    phoneLabel: 'Telefon',
    emailLabel: 'E-mail',
    whatsappLabel: 'WhatsApp',
    whatsappSub: 'Napisz wiadomość',
    scrollUpBtn: 'Do formularza zapytania',
  },
};

export default function BottomContactBand() {
  const { language } = useLanguage();
  const c = COPY[language] ?? COPY.sv;

  return (
    <section
      id="inquiry"
      aria-labelledby="bottom-contact-heading"
      className="scroll-mt-28 border-t border-nordic-200 bg-nordic-50 py-14 md:py-16"
    >
      <div className="container mx-auto px-6 md:px-12">
        <div className="mx-auto max-w-5xl rounded-2xl border border-nordic-200 bg-white p-6 shadow-sm md:p-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <img
                src="/images/kajsa.webp"
                alt="Kajsa Sihlén"
                width={64}
                height={64}
                loading="lazy"
                className="h-14 w-14 shrink-0 rounded-2xl border border-nordic-200 object-cover md:h-16 md:w-16"
              />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-accent">{c.eyebrow}</p>
                <h2 id="bottom-contact-heading" className="mt-1 font-heading text-2xl font-bold text-primary md:text-3xl">
                  {c.title}
                </h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-nordic-600 md:text-base">
                  {c.subtitle}
                </p>
              </div>
            </div>

            <a
              href="#hero-inquiry"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#cc4700]"
            >
              {c.scrollUpBtn}
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-3 border-t border-nordic-100 pt-7 sm:grid-cols-3">
            <a
              href="tel:+46762498486"
              onClick={trackPhoneClick}
              className="group flex items-center gap-3.5 rounded-xl border border-nordic-200 bg-nordic-50 p-4 transition-colors hover:border-primary/40 hover:bg-white"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-medium text-nordic-500">{c.phoneLabel}</div>
                <div className="text-sm font-bold tabular-nums text-primary group-hover:text-accent transition-colors">
                  +46 76-249 84 86
                </div>
              </div>
            </a>

            <a
              href="mailto:kajsa@stayonsite.se"
              onClick={trackEmailClick}
              className="group flex items-center gap-3.5 rounded-xl border border-nordic-200 bg-nordic-50 p-4 transition-colors hover:border-primary/40 hover:bg-white"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-medium text-nordic-500">{c.emailLabel}</div>
                <div className="truncate text-sm font-bold text-primary group-hover:text-accent transition-colors">
                  kajsa@stayonsite.se
                </div>
              </div>
            </a>

            <a
              href="https://wa.me/46762498486"
              onClick={trackWhatsAppClick}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-3.5 rounded-xl border border-nordic-200 bg-nordic-50 p-4 transition-colors hover:border-primary/40 hover:bg-white"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-medium text-nordic-500">{c.whatsappLabel}</div>
                <div className="text-sm font-bold text-primary group-hover:text-accent transition-colors">
                  {c.whatsappSub}
                </div>
              </div>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
