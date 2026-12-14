'use client'

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { isValidEmail, isValidPhoneNumber } from '@/lib/contact';
import { parseMonthlyBudget } from '@/lib/monthly-budget';
import {
  trackFormPhoneError,
  trackFormStart,
  trackFormSubmit,
  trackHeroFormStep2,
  trackHeroShortStayGate,
  trackPhoneClick,
} from '@/lib/gtag';
import { useUtmCapture } from '@/hooks/use-utm-capture';
import {
  getContactFormErrorMessage,
  submitContactForm,
} from '@/lib/contact-form';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Info, Loader2, Phone, Send } from 'lucide-react';
import type { AvailableLanguages } from '@/data/translations';

/** Ortssöket på startsidan fyller i orten här när orten saknar egen sida. */
export const PREFILL_CITY_EVENT = 'stayonsite:prefill-city';

interface HeroIntentFormProps {
  defaultCity?: string;
  /** Företagsnamn visas alltid i steg 2; prop behålls för bakåtkompatibilitet. */
  showCompany?: boolean;
}

type DurationChoice = '3-6' | '6-12' | '12+' | 'short';

const MAX_PEOPLE = 9999;

const COPY: Record<
  AvailableLanguages,
  {
    subtitle: string;
    subtitleCity: (city: string) => string;
    stepOf: (step: number) => string;
    durationLabel: string;
    durations: Record<DurationChoice, string>;
    continueBtn: string;
    backBtn: string;
    editBtn: string;
    companyLabel: string;
    companyPlaceholder: string;
    siteLabel: string;
    sitePlaceholder: string;
    cityError: string;
    peopleError: string;
    shortStayTitle: string;
    shortStayBody: string;
    shortStayBack: string;
    trustLine: string;
    trustStrong: string;
    successTitle: string;
    successNext: string;
    sendError: string;
    peopleUnit: string;
  }
> = {
  sv: {
    subtitle: 'Konkreta bostäder med pris och restid till arbetsplatsen',
    subtitleCity: (city) => `Vi kollar aktuellt utbud i ${city} och återkommer med förslag`,
    stepOf: (step) => `Steg ${step} / 2`,
    durationLabel: 'Uppskattad hyrestid',
    durations: {
      '3-6': '3–6 mån',
      '6-12': '6–12 mån',
      '12+': '12+ mån',
      short: 'Under 3 mån / Privat',
    },
    continueBtn: 'Fortsätt till kontaktuppgifter',
    backBtn: 'Tillbaka',
    editBtn: 'Ändra',
    companyLabel: 'Företag',
    companyPlaceholder: 'Ert företag AB',
    siteLabel: 'Arbetsplats / projekt',
    sitePlaceholder: 't.ex. Stegra, OKG, Scania',
    cityError: 'Ange vilken ort projektet ligger i.',
    peopleError: 'Ange hur många personer som behöver boende.',
    shortStayTitle: 'Vi hyr ut till företag på minst 3 månader',
    shortStayBody:
      'StayOnSite förmedlar personalboende till företag vid projekt på 3 månader eller längre. För kortare företagsbehov med minst 4 personer kan du ringa oss direkt — för privat boende rekommenderar vi hotell eller Qasa/Blocket.',
    shortStayBack: 'Vi söker företagsboende (3+ månader)',
    trustStrong: '',
    trustLine: 'Vi återkommer oftast inom några timmar.',
    successTitle: 'Tack! Vi kollar utbudet direkt.',
    successNext: 'Vi återkommer med boendeförslag, oftast inom några timmar. Bråttom? Ring 076-249 84 86.',
    sendError: 'Kunde inte skicka formuläret',
    peopleUnit: 'pers',
  },
  en: {
    subtitle: 'Get a monthly quote and travel time to your site.',
    subtitleCity: (city) => `We check current availability in ${city} and send options`,
    stepOf: (step) => `Step ${step} / 2`,
    durationLabel: 'Estimated stay',
    durations: {
      '3-6': '3–6 mo',
      '6-12': '6–12 mo',
      '12+': '12+ mo',
      short: 'Under 3 mo / Private',
    },
    continueBtn: 'Continue to contact details',
    backBtn: 'Back',
    editBtn: 'Edit',
    companyLabel: 'Company',
    companyPlaceholder: 'Your company name',
    siteLabel: 'Project site / facility',
    sitePlaceholder: 'e.g. Stegra, OKG, data centre',
    cityError: 'Enter the town or area for your project.',
    peopleError: 'Enter how many people need accommodation.',
    shortStayTitle: 'Corporate housing for stays of 3+ months',
    shortStayBody:
      'StayOnSite arranges furnished staff housing for companies on projects of 3 months or longer. For shorter company stays with 4+ workers, please call us directly. We do not arrange private or tourist stays.',
    shortStayBack: 'We need corporate housing (3+ months)',
    trustStrong: '',
    trustLine: 'We usually reply within a few hours.',
    successTitle: 'Thank you! We are checking availability now.',
    successNext: 'We will return with housing options, usually within a few hours. Urgent? Call +46 76-249 84 86.',
    sendError: 'Could not send the form',
    peopleUnit: 'people',
  },
  pl: {
    subtitle: 'Konkretne oferty z ceną i czasem dojazdu na budowę',
    subtitleCity: (city) => `Sprawdzimy aktualne domy i mieszkania w ${city}`,
    stepOf: (step) => `Krok ${step} / 2`,
    durationLabel: 'Planowany okres najmu',
    durations: {
      '3-6': '3–6 mies.',
      '6-12': '6–12 mies.',
      '12+': '12+ mies.',
      short: 'Krócej niż 3 mies. / Prywatnie',
    },
    continueBtn: 'Przejdź do danych kontaktowych',
    backBtn: 'Wstecz',
    editBtn: 'Zmień',
    companyLabel: 'Firma',
    companyPlaceholder: 'Nazwa firmy',
    siteLabel: 'Miejsce pracy / projekt',
    sitePlaceholder: 'np. Stegra, OKG, stocznia',
    cityError: 'Podaj miejscowość projektu.',
    peopleError: 'Podaj liczbę pracowników.',
    shortStayTitle: 'Zakwaterowanie firmowe na minimum 3 miesiące',
    shortStayBody:
      'StayOnSite organizuje kwatery pracownicze dla firm na okres co najmniej 3 miesięcy. Przy krótszym projekcie dla min. 4 osób zadzwoń do nas bezpośrednio. Nie pośredniczymy w najmie prywatnym.',
    shortStayBack: 'Szukamy zakwaterowania firmowego (3+ mies.)',
    trustStrong: '',
    trustLine: 'Zazwyczaj odpowiadamy w ciągu kilku godzin.',
    successTitle: 'Dziękujemy! Sprawdzamy dostępne obiekty.',
    successNext: 'Wrócimy z propozycjami, zazwyczaj w ciągu kilku godzin. Pilne? Zadzwoń +46 76-249 84 86.',
    sendError: 'Nie udało się wysłać formularza',
    peopleUnit: 'os.',
  },
};

const inputClass =
  'h-11 w-full rounded-lg border border-nordic-300 bg-white px-3.5 text-base font-medium text-nordic-900 placeholder:text-nordic-400 focus-visible:border-accent focus-visible:ring-accent';

const labelClass = 'mb-1.5 block text-xs font-semibold text-nordic-800';

const stepButtonClass =
  'flex w-11 items-center justify-center border-l border-nordic-200 text-primary hover:bg-nordic-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent disabled:opacity-40 disabled:hover:bg-transparent';

const HeroIntentForm = ({ defaultCity = '' }: HeroIntentFormProps) => {
  const { t, language } = useLanguage();
  const c = COPY[language] ?? COPY.sv;
  const { toast } = useToast();
  const utmParams = useUtmCapture();

  const [step, setStep] = useState<1 | 2>(1);
  const [city, setCity] = useState(defaultCity);
  const [people, setPeople] = useState('');
  const peopleInput = useRef<HTMLInputElement>(null);
  const peopleCount = Number(people);
  const [duration, setDuration] = useState<DurationChoice>('3-6');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [moveIn, setMoveIn] = useState('');
  const [site, setSite] = useState('');
  const [budget, setBudget] = useState('');
  const [currency, setCurrency] = useState(language === 'sv' ? 'SEK' : 'EUR');
  const [budgetError, setBudgetError] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);

  const [cityError, setCityError] = useState('');
  const [peopleError, setPeopleError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);
  const formStarted = useRef(false);

  useEffect(() => {
    const onPrefill = (e: Event) => {
      const value = (e as CustomEvent<string>).detail;
      if (typeof value === 'string' && value.trim()) {
        setStep(1);
        setDuration((prev) => (prev === 'short' ? '3-6' : prev));
        setCity(value.trim().slice(0, 100));
        setCityError('');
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

  const updatePeople = (value: string) => {
    setPeople(value);
    setPeopleError('');
  };

  const stepPeople = (direction: 'up' | 'down') => {
    const input = peopleInput.current;
    if (!input) return;
    if (direction === 'up') input.stepUp();
    else input.stepDown();
    updatePeople(input.value);
  };

  const goToStep2 = () => {
    handleFormFocus();
    const cleanCity = city.trim();

    let hasErr = false;
    if (!cleanCity) {
      setCityError(c.cityError);
      hasErr = true;
    } else {
      setCityError('');
    }
    if (!Number.isInteger(peopleCount) || peopleCount < 1 || peopleCount > MAX_PEOPLE) {
      setPeopleError(c.peopleError);
      hasErr = true;
    } else {
      setPeopleError('');
    }
    if (hasErr) {
      const targetId = !cleanCity ? 'hero-city' : 'hero-people';
      document.getElementById(targetId)?.focus();
      return;
    }
    setPeople(String(peopleCount));
    setStep(2);
    trackHeroFormStep2();
    window.setTimeout(() => {
      document.getElementById('hero-company')?.focus({ preventScroll: true });
    }, 50);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (duration === 'short') return;
    if (step === 1) {
      goToStep2();
      return;
    }

    setEmailError('');
    setPhoneError('');

    const formData = new FormData(e.currentTarget);
    const cityValue = city.trim();
    const companyValue = String(formData.get('company') ?? company).trim();
    const emailValue = String(formData.get('email') ?? email).trim();
    const phoneValue = String(formData.get('phone') ?? phone).trim();
    const moveInValue = String(formData.get('fran') ?? moveIn).trim();
    const siteValue = String(formData.get('arbetsplats') ?? site).trim();
    const budgetValue = String(formData.get('budget') ?? budget).trim();
    const monthly = parseMonthlyBudget(budgetValue);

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
    const invalidBudget = Boolean(budgetValue && !monthly);
    setBudgetError(invalidBudget);
    if (invalidBudget && details.current) details.current.open = true;
    if (hasError || invalidBudget) {
      const focusName = !isValidEmail(emailValue) ? 'email' : !isValidPhoneNumber(phoneValue) ? 'phone' : 'budget';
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
          antal_personer: people,
          hyrestid: c.durations[duration],
          ...(companyValue ? { company: companyValue } : {}),
          email: emailValue,
          phone: phoneValue,
          ...(moveInValue ? { fran: moveInValue } : {}),
          ...(siteValue ? { arbetsplats: siteValue } : {}),
          ...(monthly ? {
            budget: monthly.min == null ? String(monthly.max) : `${monthly.min}-${monthly.max}`,
            budget_valuta: currency,
          } : {}),
        },
        utmParams,
      });
      setFormSuccess(true);
      trackFormSubmit({ email: emailValue, phone: phoneValue });
      toast({ title: t('heroForm.success') });
    } catch (error) {
      toast({
        title: c.sendError,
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
      <div
        id="hero-inquiry"
        role="status"
        className="scroll-mt-28 w-full max-w-xl lg:max-w-none rounded-2xl border border-nordic-200 bg-white p-6 md:p-7 text-center text-nordic-900 shadow-2xl"
      >
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <CheckCircle2 size={26} aria-hidden="true" />
        </div>
        <p className="text-lg font-bold text-primary">{c.successTitle}</p>
        <p className="mt-2 text-sm leading-relaxed text-nordic-600">{c.successNext}</p>
      </div>
    );
  }

  return (
    <div
      id="hero-inquiry"
      className="scroll-mt-28 w-full max-w-xl lg:max-w-none overflow-hidden rounded-2xl border border-nordic-200/80 bg-white text-nordic-900 shadow-[0_24px_60px_rgba(8,46,71,0.28)]"
    >
      {/* Card header */}
      <div className="flex items-start justify-between gap-3 border-b border-nordic-100 bg-nordic-50 px-5 py-4 md:px-6">
        <div className="min-w-0">
          <h2 id="hero-inquiry-title" className="text-base md:text-lg font-bold text-primary leading-snug">
            {t('inquiry.title')}
          </h2>
          <p className="mt-0.5 text-xs text-nordic-600">
            {defaultCity ? c.subtitleCity(defaultCity) : c.subtitle}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-primary">
          {c.stepOf(step)}
        </span>
      </div>

      <form
        aria-labelledby="hero-inquiry-title"
        onSubmit={handleSubmit}
        onFocus={handleFormFocus}
        noValidate
        className="p-5 md:p-6"
      >
        {step === 1 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-x-3 gap-y-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              {/* Ort */}
              <div>
                <label htmlFor="hero-city" className={labelClass}>
                  {t('heroForm.city')}
                </label>
                <Input
                  id="hero-city"
                  name="ort"
                  type="text"
                  required
                  autoComplete="off"
                  aria-invalid={Boolean(cityError)}
                  aria-describedby={cityError ? 'hero-city-error' : undefined}
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    if (cityError) setCityError('');
                  }}
                  placeholder={t('heroForm.cityPlaceholder')}
                  className={`${inputClass} ${cityError ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                />
                {cityError && (
                  <p id="hero-city-error" role="alert" className="mt-1 text-xs font-medium text-red-700">
                    {cityError}
                  </p>
                )}
              </div>

              {/* Antal personer */}
              <div>
                <label htmlFor="hero-people" className={labelClass}>
                  {t('heroForm.people')}
                </label>
                <div className="relative">
                  <Input
                    ref={peopleInput}
                    id="hero-people"
                    name="antal_personer"
                    type="number"
                    min={1}
                    max={MAX_PEOPLE}
                    step={1}
                    required
                    inputMode="numeric"
                    autoComplete="off"
                    aria-invalid={Boolean(peopleError)}
                    aria-describedby={peopleError ? 'hero-people-error' : undefined}
                    value={people}
                    onChange={(e) => updatePeople(e.target.value)}
                    placeholder={t('heroForm.peoplePlaceholder')}
                    className={`${inputClass} pr-24 lg:max-xl:pl-2 tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${peopleError ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                  />
                  <div className="absolute inset-y-px right-px flex overflow-hidden rounded-r-lg">
                    <button
                      type="button"
                      aria-label={t('heroForm.decreasePeople')}
                      aria-controls="hero-people"
                      disabled={peopleCount <= 1}
                      onClick={() => stepPeople('down')}
                      className={stepButtonClass}
                    >
                      <ChevronDown size={20} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={t('heroForm.increasePeople')}
                      aria-controls="hero-people"
                      disabled={peopleCount >= MAX_PEOPLE}
                      onClick={() => stepPeople('up')}
                      className={stepButtonClass}
                    >
                      <ChevronUp size={20} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {peopleError && (
                  <p id="hero-people-error" role="alert" className="mt-1 text-xs font-medium text-red-700">
                    {peopleError}
                  </p>
                )}
              </div>
            </div>

            {/* Hyrestid (mjuka kvalificeringen) */}
            <div>
              <span className={labelClass}>{c.durationLabel}</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['3-6', '6-12', '12+', 'short'] as const).map((key) => {
                  const active = duration === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setDuration(key);
                        if (key === 'short') trackHeroShortStayGate();
                      }}
                      aria-pressed={active}
                      className={`min-h-10 rounded-lg border px-2 py-2 text-xs font-semibold leading-tight transition-colors ${
                        active
                          ? key === 'short'
                            ? 'border-amber-600 bg-amber-50 text-amber-950'
                            : 'border-primary bg-primary/10 text-primary'
                          : 'border-nordic-200 bg-white text-nordic-700 hover:border-nordic-400'
                      }`}
                    >
                      {c.durations[key]}
                    </button>
                  );
                })}
              </div>
            </div>

            {duration === 'short' ? (
              <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-left space-y-3">
                <div className="flex items-start gap-2.5">
                  <Info className="h-4 w-4 shrink-0 text-amber-800 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-amber-950">{c.shortStayTitle}</p>
                    <p className="text-xs leading-relaxed text-amber-900">{c.shortStayBody}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="tel:+46762498486"
                    onClick={trackPhoneClick}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-nordic-800"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    076-249 84 86
                  </a>
                  <button
                    type="button"
                    onClick={() => setDuration('3-6')}
                    className="text-xs font-semibold text-primary underline underline-offset-4 hover:text-accent"
                  >
                    {c.shortStayBack}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <Button
                  type="submit"
                  className="h-12 w-full rounded-xl bg-accent hover:bg-[#cc4700] text-white text-sm md:text-base font-bold shadow-md transition-colors"
                >
                  <span className="flex items-center gap-2">
                    {c.continueBtn}
                    <ArrowRight size={17} aria-hidden="true" />
                  </span>
                </Button>

                {/* Trust at point of action */}
                <div className="flex items-center gap-3 pt-0.5">
                  <img
                    src="/images/kajsa.webp"
                    alt="Kajsa Sihlén"
                    width={36}
                    height={36}
                    loading="lazy"
                    className="h-9 w-9 shrink-0 rounded-full object-cover border border-nordic-200"
                  />
                  <p className="text-xs leading-snug text-nordic-600">
                    {c.trustStrong ? (
                      <>
                        <strong className="font-semibold text-primary">{c.trustStrong}</strong> {c.trustLine}
                      </>
                    ) : (
                      c.trustLine
                    )}
                  </p>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Step 1 summary pill */}
            <div className="flex items-center justify-between gap-2 rounded-lg border border-nordic-200 bg-nordic-50 px-3.5 py-2.5 text-xs text-nordic-800">
              <span className="font-semibold truncate">
                {city.trim()} · {people} {c.peopleUnit} · {c.durations[duration]}
              </span>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="shrink-0 inline-flex items-center gap-1 font-semibold text-accent hover:underline"
              >
                <ArrowLeft size={13} aria-hidden="true" />
                {c.editBtn}
              </button>
            </div>

            {/* Företag */}
            <div>
              <label htmlFor="hero-company" className={labelClass}>
                {c.companyLabel}
              </label>
              <Input
                id="hero-company"
                name="company"
                type="text"
                autoComplete="organization"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder={c.companyPlaceholder}
                className={inputClass}
              />
            </div>

            {/* E-post & Telefon */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="hero-email" className={labelClass}>
                  {t('heroForm.email')} *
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
                  className={`${inputClass} ${emailError ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                />
                {emailError && (
                  <p id="hero-email-error" role="alert" className="mt-1 text-xs font-medium text-red-700">
                    {emailError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="hero-phone" className={labelClass}>
                  {t('heroForm.phone')} *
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
                  className={`${inputClass} ${phoneError ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                />
                {phoneError && (
                  <p id="hero-phone-error" role="alert" className="mt-1 text-xs font-medium text-red-700">
                    {phoneError}
                  </p>
                )}
              </div>
            </div>

            <details ref={details} className="rounded-lg border border-nordic-200/80 bg-nordic-50/70 px-3.5 py-2.5 text-xs">
              <summary className="cursor-pointer font-semibold text-primary select-none">
                {t('heroForm.optionalDetails')}
              </summary>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="hero-budget" className={labelClass}>{t('heroForm.budget')}</label>
                  <div className="flex gap-2">
                    <Input
                      id="hero-budget"
                      name="budget"
                      type="text"
                      autoComplete="off"
                      placeholder={t('heroForm.budgetPlaceholder')}
                      aria-invalid={budgetError}
                      aria-describedby={budgetError ? 'hero-budget-error' : undefined}
                      value={budget}
                      onChange={(e) => {
                        setBudget(e.target.value);
                        setBudgetError(false);
                      }}
                      className={`${inputClass} min-w-0 tabular-nums ${budgetError ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                    />
                    <select
                      name="budget_valuta"
                      aria-label={t('heroForm.budgetCurrency')}
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="h-11 shrink-0 rounded-lg border border-nordic-300 bg-white px-2 text-base font-medium text-nordic-900"
                    >
                      <option value="SEK">SEK</option>
                      <option value="EUR">EUR</option>
                    </select>
                  </div>
                  {budgetError && (
                    <p role="alert" id="hero-budget-error" className="mt-1 text-xs text-red-700">
                      {t('heroForm.budgetError')}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="hero-move-in" className={labelClass}>
                    {t('heroForm.moveIn')}
                  </label>
                  <Input
                    id="hero-move-in"
                    name="fran"
                    type="date"
                    value={moveIn}
                    onChange={(e) => setMoveIn(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="hero-site" className={labelClass}>
                    {c.siteLabel}
                  </label>
                  <Input
                    id="hero-site"
                    name="arbetsplats"
                    type="text"
                    maxLength={300}
                    value={site}
                    onChange={(e) => setSite(e.target.value)}
                    placeholder={c.sitePlaceholder}
                    className={inputClass}
                  />
                </div>
              </div>
            </details>

            {/* Submit */}
            <div className="space-y-2 pt-1">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-12 w-full rounded-xl bg-accent hover:bg-[#cc4700] text-white text-sm md:text-base font-bold shadow-md transition-colors"
              >
                {isSubmitting ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <span className="flex items-center gap-2">
                    {t('heroForm.submit')}
                    <Send size={16} aria-hidden="true" />
                  </span>
                )}
              </Button>
              <p className="text-center text-xs leading-relaxed text-nordic-600">
                {t('companyForm.durationNote')}
              </p>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};

export default HeroIntentForm;
