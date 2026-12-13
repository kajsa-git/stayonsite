'use client'

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { isValidEmail, isValidPhoneNumber } from '@/lib/contact';
import { isPlaceholderCompanyName } from '@/lib/crm/company-name';
import { trackFormPhoneError, trackFormStart, trackFormSubmit } from '@/lib/gtag';
import { useUtmCapture } from '@/hooks/use-utm-capture';
import {
  getContactFormErrorMessage,
  submitContactForm,
} from '@/lib/contact-form';
import { CheckCircle2, Send, Loader2 } from 'lucide-react';

/** Ortssöket på startsidan fyller i orten här när orten saknar egen sida. */
export const PREFILL_CITY_EVENT = 'stayonsite:prefill-city';

interface HeroIntentFormProps {
  defaultCity?: string;
  showCompany?: boolean;
}

const HeroIntentForm = ({ defaultCity = '', showCompany = false }: HeroIntentFormProps) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const utmParams = useUtmCapture();

  const [city, setCity] = useState(defaultCity);
  const [people, setPeople] = useState('');
  const [company, setCompany] = useState('');
  const [rentalPeriod, setRentalPeriod] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [moveIn, setMoveIn] = useState('');
  const [budget, setBudget] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);
  const formStarted = useRef(false);

  useEffect(() => {
    const onPrefill = (e: Event) => {
      const value = (e as CustomEvent<string>).detail;
      if (typeof value === 'string' && value.trim()) {
        setCity(value.trim().slice(0, 100));
        // Orten är ifylld – nästa fält är antal personer. Fokus utan att störa skrollningen dit.
        window.setTimeout(() => document.getElementById('hero-people')?.focus({ preventScroll: true }), 400);
      }
    };
    window.addEventListener(PREFILL_CITY_EVENT, onPrefill);
    return () => window.removeEventListener(PREFILL_CITY_EVENT, onPrefill);
  }, []);

  const handleFormFocus = () => {
    if (formStarted.current) return;
    formStarted.current = true;
    trackFormStart();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEmailError('');
    setPhoneError('');

    const formData = new FormData(e.currentTarget);
    const cityValue = String(formData.get('ort') ?? city).trim();
    const peopleValue = String(formData.get('antal_personer') ?? people).replace(/[^\d]/g, '').slice(0, 4);
    const companyValue = String(formData.get('company') ?? company).trim();
    const periodValue = String(formData.get('rentalPeriod') ?? rentalPeriod).trim();
    const emailValue = String(formData.get('email') ?? email).trim();
    const phoneValue = String(formData.get('phone') ?? phone).trim();
    const moveInValue = String(formData.get('fran') ?? moveIn).trim();
    const budgetValue = String(formData.get('budget') ?? budget).replace(/[^\d]/g, '').slice(0, 9);

    let hasError = false;
    if (!isValidEmail(emailValue)) {
      setEmailError(t('heroForm.emailError'));
      hasError = true;
    }
    if (!isValidPhoneNumber(phoneValue)) {
      trackFormPhoneError();
      setPhoneError(t('homeowner.form.phoneError'));
      hasError = true;
    }
    if (hasError) {
      const focusName = !isValidEmail(emailValue) ? 'email' : 'phone';
      const focusInput = e.currentTarget.elements.namedItem(focusName);
      if (focusInput instanceof HTMLInputElement) {
        focusInput.focus();
      }
      return;
    }

    setIsSubmitting(true);

    try {
      await submitContactForm({
        formType: 'hero-intent',
        locale: language,
        page: window.location.pathname,
        source: 'hero-intent-form',
        fields: {
          ort: cityValue,
          antal_personer: peopleValue,
          email: emailValue,
          phone: phoneValue,
          ...(companyValue ? { company: companyValue, contractParty: 'Företag' } : {}),
          ...(periodValue ? { rentalPeriod: periodValue } : {}),
          ...(moveInValue ? { fran: moveInValue } : {}),
          ...(budgetValue ? { budget: budgetValue, budget_valuta: language === 'sv' ? 'SEK' : 'EUR' } : {}),
        },
        utmParams,
      });
      setFormSuccess(true);
      const isQualifiedForBidding =
        (!showCompany || !isPlaceholderCompanyName(companyValue)) &&
        periodValue !== 'Under 3 månader';
      if (isQualifiedForBidding) {
        trackFormSubmit({ email: emailValue, phone: phoneValue });
      }
      toast({ title: t('heroForm.success') });
      // Tack-läget ligger kvar (se InquiryForm).
    } catch (error) {
      toast({
        title:
          language === 'sv'
            ? 'Kunde inte skicka formuläret'
            : language === 'pl'
            ? 'Nie udało się wysłać formularza'
            : 'Could not send the form',
        description: getContactFormErrorMessage(
          error instanceof Error ? error.message : undefined,
          language
        ),
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (formSuccess) {
    return (
      <div id="hero-inquiry" role="status" className="scroll-mt-28 w-full max-w-xl lg:max-w-none bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 text-center">
        <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
          <CheckCircle2 size={24} className="text-green-400" />
        </div>
        <p className="text-white font-semibold text-lg">{t('heroForm.success')}</p>
      </div>
    );
  }

  return (
    <div id="hero-inquiry" className="scroll-mt-28 w-full max-w-xl lg:max-w-none bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 md:p-5">
      <h2 id="hero-inquiry-title" className="mb-4 text-xl font-semibold text-white">{t('inquiry.title')}</h2>
      <form aria-labelledby="hero-inquiry-title" onSubmit={handleSubmit} onFocus={handleFormFocus} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 md:gap-4">
          {/* Ort */}
          <div className="sm:col-span-8">
            <label htmlFor="hero-city" className="block text-[11px] font-bold uppercase tracking-widest text-white/60 mb-1.5 ml-1">
              {t('heroForm.city')}
            </label>
            <Input
              id="hero-city"
              name="ort"
              type="text"
              required
              autoComplete="address-level2"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={t('heroForm.cityPlaceholder')}
              className="h-12 w-full bg-white/90 text-primary border-0 rounded-xl placeholder:text-primary/40 font-medium"
            />
          </div>

          {/* Antal */}
          <div className="sm:col-span-4">
            <label htmlFor="hero-people" className="block text-[11px] font-bold uppercase tracking-widest text-white/60 mb-1.5 ml-1">
              {t('heroForm.people')}
            </label>
            <Input
              id="hero-people"
              name="antal_personer"
              type="text"
              required
              inputMode="numeric"
              pattern="[0-9]*"
              value={people}
              onChange={(e) => setPeople(e.target.value)}
              placeholder={t('heroForm.peoplePlaceholder')}
              className="h-12 w-full bg-white/90 text-primary border-0 rounded-xl placeholder:text-primary/40 font-medium"
            />
          </div>

          {showCompany && (
            <>
              <div className="sm:col-span-7">
                <label htmlFor="hero-company" className="block text-[11px] font-bold uppercase tracking-widest text-white/60 mb-1.5 ml-1">
                  Företag
                </label>
                <Input
                  id="hero-company"
                  name="company"
                  type="text"
                  required
                  autoComplete="organization"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Ert företag AB"
                  className="h-12 w-full bg-white/90 text-primary border-0 rounded-xl placeholder:text-primary/40 font-medium"
                />
              </div>
              <div className="sm:col-span-5">
                <label htmlFor="hero-period" className="block text-[11px] font-bold uppercase tracking-widest text-white/60 mb-1.5 ml-1">
                  Hyresperiod
                </label>
                <select
                  id="hero-period"
                  name="rentalPeriod"
                  required
                  value={rentalPeriod}
                  onChange={(e) => setRentalPeriod(e.target.value)}
                  className="h-12 w-full bg-white/90 text-primary border-0 rounded-xl px-3 text-sm font-medium"
                >
                  <option value="">Välj period…</option>
                  <option value="3–6 månader">3–6 månader</option>
                  <option value="6–12 månader">6–12 månader</option>
                  <option value="Över 12 månader">Över 12 månader</option>
                  <option value="Under 3 månader">Under 3 månader</option>
                </select>
              </div>
            </>
          )}

          {/* E-post */}
          <div className="sm:col-span-8">
            <label htmlFor="hero-email" className="block text-[11px] font-bold uppercase tracking-widest text-white/60 mb-1.5 ml-1">
              {t('heroForm.email')}
            </label>
            <Input
              id="hero-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? 'hero-email-error' : undefined}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError('');
              }}
              placeholder={t('heroForm.emailPlaceholder')}
              className={`h-12 w-full bg-white/90 text-primary border-0 rounded-xl placeholder:text-primary/40 font-medium ${emailError ? 'ring-2 ring-red-400' : ''}`}
            />
            {emailError && (
              <p id="hero-email-error" className="text-red-300 text-xs mt-1 ml-1">
                {emailError}
              </p>
            )}
          </div>

          {/* Telefon */}
          <div className="sm:col-span-4">
            <label htmlFor="hero-phone" className="block text-[11px] font-bold uppercase tracking-widest text-white/60 mb-1.5 ml-1">
              {t('heroForm.phone')}
            </label>
            <Input
              id="hero-phone"
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? 'hero-phone-error' : undefined}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (phoneError) setPhoneError('');
              }}
              placeholder={t('heroForm.phonePlaceholder')}
              className={`h-12 w-full bg-white/90 text-primary border-0 rounded-xl placeholder:text-primary/40 font-medium ${phoneError ? 'ring-2 ring-red-400' : ''}`}
            />
            {phoneError && (
              <p id="hero-phone-error" role="alert" className="text-red-300 text-xs mt-1 ml-1">
                {phoneError}
              </p>
            )}
          </div>

          {/* Inflytt (valfritt) */}
          <div className="sm:col-span-6">
            <label htmlFor="hero-move-in" className="block text-[11px] font-bold uppercase tracking-widest text-white/60 mb-1.5 ml-1">
              {t('heroForm.moveIn')}
            </label>
            <Input
              id="hero-move-in"
              name="fran"
              type="date"
              value={moveIn}
              onChange={(e) => setMoveIn(e.target.value)}
              className="h-12 w-full bg-white/90 text-primary border-0 rounded-xl font-medium"
            />
          </div>

          {/* Budget (valfritt) */}
          <div className="sm:col-span-6">
            <label htmlFor="hero-budget" className="block text-[11px] font-bold uppercase tracking-widest text-white/60 mb-1.5 ml-1">
              {t('heroForm.budget')}
            </label>
            <Input
              id="hero-budget"
              name="budget"
              type="text"
              inputMode="numeric"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder={t('heroForm.budgetPlaceholder')}
              className="h-12 w-full bg-white/90 text-primary border-0 rounded-xl placeholder:text-primary/40 font-medium"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="space-y-2">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-12 w-full bg-accent hover:bg-accent text-[#182331] font-bold rounded-xl shadow-lg shadow-accent/30 transition-all hover:scale-[1.01] active:scale-[0.99] whitespace-nowrap"
          >
            {isSubmitting ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <span className="flex items-center gap-2">
                {t('heroForm.submit')}
                <Send size={16} />
              </span>
            )}
          </Button>
          <p className="text-center text-xs leading-relaxed text-white/70">
            {t('companyForm.durationNote')}
          </p>
        </div>
      </form>
    </div>
  );
};

export default HeroIntentForm;
