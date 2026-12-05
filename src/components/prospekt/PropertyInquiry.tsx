'use client'

import { useRef, useState } from 'react';
import { CheckCircle2, Loader2, Mail, MessageSquare, Phone, Send } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { AvailableLanguages } from '@/data/translations';
import { useUtmCapture } from '@/hooks/use-utm-capture';
import { useToast } from '@/hooks/use-toast';
import { isValidEmail, isValidPhoneNumber } from '@/lib/contact';
import { getContactFormErrorMessage, submitContactForm } from '@/lib/contact-form';
import {
  trackEmailClick,
  trackFormPhoneError,
  trackFormStart,
  trackFormSubmit,
  trackPhoneClick,
  trackSmsClick,
} from '@/lib/gtag';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import MobileStickyFormCTA from '@/components/MobileStickyFormCTA';

export const PROPERTY_INQUIRY_ID = 'boende-forfragan';

const COPY: Record<AvailableLanguages, {
  title: (place: string) => string;
  intro: string;
  people: string;
  email: string;
  phone: string;
  moveIn: string;
  submit: string;
  emailError: string;
  peopleError: string;
  phoneError: string;
  success: string;
  successNext: string;
  orContact: string;
  call: string;
  mail: string;
  sms: string;
  sticky: string;
  stickyPhone: string;
  sendError: string;
  message: (name: string, place: string) => string;
}> = {
  sv: {
    title: (place) => `Fråga om boendet i ${place}`,
    intro: 'Vi bekräftar tillgänglighet och villkor för er period, oftast inom ett par timmar.',
    people: 'Antal personer',
    email: 'E-post',
    phone: 'Telefon',
    moveIn: 'Inflytt (valfritt)',
    submit: 'Skicka förfrågan',
    emailError: 'Ange en giltig e-postadress.',
    peopleError: 'Ange antal personer med siffror.',
    phoneError: 'Ange ett telefonnummer, gärna med landsnummer (+46, +48, +49 …).',
    success: 'Tack! Vi har fått er förfrågan.',
    successNext: 'Vi hör av oss om det här boendet, oftast inom ett par timmar. Brådskande? Ring 076-249 84 86.',
    orContact: 'Eller kontakta oss direkt',
    call: 'Ring',
    mail: 'Mejla',
    sms: 'SMS',
    sticky: 'Fråga om boendet',
    stickyPhone: 'Ring',
    sendError: 'Kunde inte skicka formuläret',
    message: (name, place) => `Hej Kajsa! Jag är intresserad av "${name}" i ${place}. Kan ni berätta mer om tillgänglighet?`,
  },
  en: {
    title: (place) => `Ask about this home in ${place}`,
    intro: 'We confirm availability and terms for your period, usually within a couple of hours.',
    people: 'Number of people',
    email: 'Email',
    phone: 'Phone',
    moveIn: 'Move-in (optional)',
    submit: 'Send request',
    emailError: 'Enter a valid email address.',
    peopleError: 'Enter the number of people in digits.',
    phoneError: 'Enter a phone number, ideally with country code (+46, +48, +49 …).',
    success: 'Thank you! We have received your request.',
    successNext: 'We will get back to you about this home, usually within a couple of hours. Urgent? Call +46 76 249 84 86.',
    orContact: 'Or contact us directly',
    call: 'Call',
    mail: 'Email',
    sms: 'SMS',
    sticky: 'Ask about this home',
    stickyPhone: 'Call',
    sendError: 'Could not send the form',
    message: (name, place) => `Hi Kajsa! I am interested in "${name}" in ${place}. Could you tell me more about availability?`,
  },
  pl: {
    title: (place) => `Zapytaj o to mieszkanie w ${place}`,
    intro: 'Potwierdzimy dostępność i warunki na Wasz okres, zwykle w ciągu kilku godzin.',
    people: 'Liczba osób',
    email: 'E-mail',
    phone: 'Telefon',
    moveIn: 'Data przyjazdu (opcjonalnie)',
    submit: 'Wyślij zapytanie',
    emailError: 'Podaj prawidłowy adres e-mail.',
    peopleError: 'Podaj liczbę osób cyframi.',
    phoneError: 'Podaj numer telefonu, najlepiej z kierunkowym kraju (+48, +46, +49 …).',
    success: 'Dziękujemy! Otrzymaliśmy zapytanie.',
    successNext: 'Odezwiemy się w sprawie tego mieszkania, zwykle w ciągu kilku godzin. Pilne? Zadzwoń +46 76 249 84 86.',
    orContact: 'Lub skontaktuj się bezpośrednio',
    call: 'Zadzwoń',
    mail: 'E-mail',
    sms: 'SMS',
    sticky: 'Zapytaj o mieszkanie',
    stickyPhone: 'Zadzwoń',
    sendError: 'Nie udało się wysłać formularza',
    message: (name, place) => `Dzień dobry! Interesuje mnie „${name}” w ${place}. Czy mogą Państwo podać więcej informacji o dostępności?`,
  },
};

const fieldClass = 'h-12 w-full rounded-xl border-nordic-200 bg-white font-medium';
const labelClass = 'mb-1.5 block text-xs font-semibold text-nordic-700';

/**
 * Förfrågan direkt på objektsidan: kort formulär (skapar förfrågan i CRM:et med boendet
 * angivet), spårade kontaktknappar och en fast knapp på mobil som leder hit.
 */
export function PropertyInquiry({ name, place, slug }: { name: string; place: string; slug: string | null }) {
  const { language } = useLanguage();
  const c = COPY[language];
  const { toast } = useToast();
  const utmParams = useUtmCapture();
  // Felen sparas som flaggor, så att texten följer språkväxlaren.
  const [peopleError, setPeopleError] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [phoneError, setPhoneError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const started = useRef(false);

  const msg = c.message(name, place);
  const mailHref = `mailto:kajsa@stayonsite.se?subject=${encodeURIComponent(`${name} – ${place}`)}&body=${encodeURIComponent(msg)}`;
  const smsHref = `sms:+46762498486?body=${encodeURIComponent(msg)}`;

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const peopleRaw = String(form.get('antal_personer') ?? '').trim();
    const people = /^\d{1,4}$/.test(peopleRaw) && Number(peopleRaw) > 0 ? peopleRaw : '';
    const email = String(form.get('email') ?? '').trim();
    const phone = String(form.get('phone') ?? '').trim();
    const moveIn = String(form.get('fran') ?? '').trim();

    const badPeople = !people;
    const badEmail = !isValidEmail(email);
    const badPhone = !isValidPhoneNumber(phone);
    setPeopleError(badPeople);
    setEmailError(badEmail);
    setPhoneError(badPhone);
    if (badPhone) trackFormPhoneError();
    if (badPeople || badEmail || badPhone) {
      const el = e.currentTarget.elements.namedItem(badPeople ? 'antal_personer' : badEmail ? 'email' : 'phone');
      if (el instanceof HTMLInputElement) el.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      await submitContactForm({
        formType: 'hero-intent',
        locale: language,
        page: window.location.pathname,
        source: 'property-inquiry',
        fields: {
          ort: place,
          antal_personer: people,
          email,
          phone,
          ...(moveIn ? { fran: moveIn } : {}),
          objekt: slug ? `${name} (stayonsite.se/boenden/${slug})` : name,
        },
        utmParams,
      });
      setSent(true);
      trackFormSubmit({ email, phone });
    } catch (error) {
      toast({
        title: c.sendError,
        description: getContactFormErrorMessage(error instanceof Error ? error.message : undefined, language),
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <section
        id={PROPERTY_INQUIRY_ID}
        aria-labelledby="boende-forfragan-title"
        className="scroll-mt-28 rounded-2xl border border-nordic-200 bg-white p-6 shadow-sm sm:p-8"
      >
        {sent ? (
          <div role="status" className="py-4 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-green-600" />
            <p className="text-lg font-semibold text-nordic-900">{c.success}</p>
            <p className="mt-1 text-sm text-muted-foreground">{c.successNext}</p>
          </div>
        ) : (
          <>
            <h2 id="boende-forfragan-title" className="text-lg font-bold text-nordic-900">{c.title(place)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{c.intro}</p>
            <form
              onSubmit={onSubmit}
              onFocus={() => {
                if (started.current) return;
                started.current = true;
                trackFormStart();
              }}
              noValidate
              className="mt-5 grid gap-4 sm:grid-cols-2"
            >
              <div>
                <label htmlFor="pi-people" className={labelClass}>{c.people}</label>
                <Input
                  id="pi-people" name="antal_personer" type="text" inputMode="numeric" required
                  aria-invalid={peopleError} aria-describedby={peopleError ? 'pi-people-error' : undefined}
                  onChange={() => peopleError && setPeopleError(false)}
                  className={`${fieldClass} ${peopleError ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                />
                {peopleError && <p id="pi-people-error" role="alert" className="mt-1 text-xs text-red-600">{c.peopleError}</p>}
              </div>
              <div>
                <label htmlFor="pi-move-in" className={labelClass}>{c.moveIn}</label>
                <Input id="pi-move-in" name="fran" type="date" className={fieldClass} />
              </div>
              <div>
                <label htmlFor="pi-email" className={labelClass}>{c.email}</label>
                <Input
                  id="pi-email" name="email" type="email" required autoComplete="email" inputMode="email"
                  aria-invalid={emailError} aria-describedby={emailError ? 'pi-email-error' : undefined}
                  onChange={() => emailError && setEmailError(false)}
                  className={`${fieldClass} ${emailError ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                />
                {emailError && <p id="pi-email-error" role="alert" className="mt-1 text-xs text-red-600">{c.emailError}</p>}
              </div>
              <div>
                <label htmlFor="pi-phone" className={labelClass}>{c.phone}</label>
                <Input
                  id="pi-phone" name="phone" type="tel" required autoComplete="tel" inputMode="tel"
                  aria-invalid={phoneError} aria-describedby={phoneError ? 'pi-phone-error' : undefined}
                  onChange={() => phoneError && setPhoneError(false)}
                  className={`${fieldClass} ${phoneError ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                />
                {phoneError && <p id="pi-phone-error" role="alert" className="mt-1 text-xs text-red-600">{c.phoneError}</p>}
              </div>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-12 rounded-xl bg-[#ff6300] font-semibold text-white hover:bg-[#e55a00] sm:col-span-2"
              >
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <span className="flex items-center gap-2">{c.submit} <Send className="h-4 w-4" /></span>}
              </Button>
            </form>
          </>
        )}

        <div className="mt-6 border-t border-nordic-100 pt-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{c.orContact}</p>
          <div className="grid grid-cols-3 gap-2">
            <a href="tel:+46762498486" onClick={trackPhoneClick} className="flex items-center justify-center gap-1.5 rounded-xl border border-nordic-200 px-3 py-2.5 text-sm font-semibold text-nordic-900 transition-colors hover:bg-nordic-50">
              <Phone className="h-4 w-4" /> {c.call}
            </a>
            <a href={mailHref} onClick={trackEmailClick} className="flex items-center justify-center gap-1.5 rounded-xl border border-nordic-200 px-3 py-2.5 text-sm font-semibold text-nordic-900 transition-colors hover:bg-nordic-50">
              <Mail className="h-4 w-4" /> {c.mail}
            </a>
            <a href={smsHref} onClick={trackSmsClick} className="flex items-center justify-center gap-1.5 rounded-xl border border-nordic-200 px-3 py-2.5 text-sm font-semibold text-nordic-900 transition-colors hover:bg-nordic-50">
              <MessageSquare className="h-4 w-4" /> {c.sms}
            </a>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">076-249 84 86 · kajsa@stayonsite.se</p>
        </div>
      </section>
      {!sent && <MobileStickyFormCTA targetId={PROPERTY_INQUIRY_ID} primaryLabel={c.sticky} phoneLabel={c.stickyPhone} />}
    </>
  );
}
