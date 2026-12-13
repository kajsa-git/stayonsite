'use client'

import { useState } from 'react'
import { CheckCircle2, MessageCircle, Phone, Send } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { COMPANY_FACTS } from '@/data/constants'
import { trackFbEvent } from '@/hooks/use-facebook-pixel'
import { useTranslation } from '@/hooks/use-translation'
import { useToast } from '@/hooks/use-toast'
import { isValidEmail, isValidPhoneNumber } from '@/lib/contact'
import { getContactFormErrorMessage, submitContactForm } from '@/lib/contact-form'
import { isPlaceholderCompanyName } from '@/lib/crm/company-name'
import { trackFormPhoneError, trackFormStart, trackFormSubmit, trackPhoneClick, trackWhatsAppClick } from '@/lib/gtag'

interface LpKorttidsboendeFormProps {
  utmParams: Record<string, string>
}

const inputClass =
  'h-12 rounded-xl border-primary/10 bg-white px-4 text-base font-medium text-primary shadow-sm placeholder:text-primary/30 focus:border-accent'

const RENTAL_PERIODS = [
  '3–6 månader',
  '6–12 månader',
  'Över 12 månader',
  'Under 3 månader',
] as const

export default function LpKorttidsboendeForm({
  utmParams,
}: LpKorttidsboendeFormProps) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formSuccess, setFormSuccess] = useState(false)
  const [formStarted, setFormStarted] = useState(false)
  const [contractParty, setContractParty] = useState<'Företag' | 'Privatperson'>('Företag')
  const [rentalPeriod, setRentalPeriod] = useState('')
  const [emailError, setEmailError] = useState('')
  const [phoneError, setPhoneError] = useState('')

  const handleFormFocus = () => {
    if (formStarted) return
    setFormStarted(true)
    trackFormStart()
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (contractParty === 'Privatperson') return

    const formData = new FormData(event.currentTarget)
    const company = String(formData.get('company') ?? '').trim()
    const email = String(formData.get('email') ?? '').trim()
    const phone = String(formData.get('phone') ?? '').trim()
    const selectedPeriod = String(formData.get('rentalPeriod') ?? rentalPeriod).trim()
    setEmailError('')
    setPhoneError('')

    if (!isValidEmail(email)) {
      setEmailError('Ange en giltig e-postadress.')
      const emailInput = event.currentTarget.elements.namedItem('email')
      if (emailInput instanceof HTMLInputElement) emailInput.focus()
      return
    }

    if (phone && !isValidPhoneNumber(phone)) {
      trackFormPhoneError()
      setPhoneError('Kontrollera numret, till exempel 070-123 45 67, eller lämna fältet tomt.')
      const phoneInput = event.currentTarget.elements.namedItem('phone')
      if (phoneInput instanceof HTMLInputElement) phoneInput.focus()
      return
    }

    setIsSubmitting(true)
    try {
      const result = await submitContactForm({
        formType: 'hero-intent',
        locale: 'sv',
        page: window.location.pathname,
        source: 'google-ads-korttid',
        fields: {
          city: String(formData.get('city') ?? '').trim(),
          people: String(formData.get('people') ?? '').trim(),
          company,
          email,
          contractParty,
          ...(selectedPeriod ? { rentalPeriod: selectedPeriod } : {}),
          ...(phone ? { phone } : {}),
        },
        utmParams,
      })

      setFormSuccess(true)
      const isQualifiedForBidding =
        !isPlaceholderCompanyName(company) && selectedPeriod !== 'Under 3 månader'
      if (isQualifiedForBidding) {
        trackFormSubmit({ email, phone: phone || undefined })
        trackFbEvent('Lead', { content_name: 'lp-korttidsboende' }, result.metaEventId)
      }
      toast({ title: 'Tack! Vi återkommer, oftast inom ett par timmar.' })
    } catch (error) {
      toast({
        title: 'Kunde inte skicka förfrågan',
        description: getContactFormErrorMessage(
          error instanceof Error ? error.message : undefined,
          'sv'
        ),
        variant: 'destructive',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (formSuccess) {
    return (
      <div className="py-8 text-center" role="status" aria-live="polite">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
          <CheckCircle2 className="text-emerald-600" size={32} />
        </div>
        <h2 className="mb-2 text-xl font-bold text-primary">Förfrågan mottagen</h2>
        <p className="text-primary/70">
          Vi går igenom ort och behov och återkommer, oftast inom ett par timmar.
        </p>
      </div>
    )
  }

  return (
    <div className="relative">
      <div className="absolute -inset-1 rounded-3xl bg-gradient-to-br from-accent to-accent/20 opacity-10 blur-xl" />
      <div className="relative rounded-3xl border border-primary/5 bg-white p-6 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] md:p-8">
        <h2 className="mb-1 text-xl font-bold text-primary">Få ett konkret boendeförslag</h2>
        <p className="mb-6 text-sm leading-relaxed text-primary/60">
          {t('lp.projectHousing.formIntro')}
        </p>

        <form onSubmit={handleSubmit} onFocus={handleFormFocus} className="space-y-4">
          <fieldset>
            <legend className="ml-1 mb-1.5 text-xs font-bold text-primary/70">
              Vem tecknar avtalet?
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {(['Företag', 'Privatperson'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={contractParty === option}
                  onClick={() => setContractParty(option)}
                  className={`h-11 rounded-xl border px-3 text-sm font-semibold transition ${
                    contractParty === option
                      ? 'border-accent bg-accent/10 text-primary'
                      : 'border-primary/10 bg-white text-primary/65 hover:border-primary/25'
                  }`}
                >
                  {option === 'Företag' ? 'Företag (avtal/faktura)' : 'Privatperson'}
                </button>
              ))}
            </div>
          </fieldset>

          {contractParty === 'Privatperson' ? (
            <div
              role="status"
              className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950"
            >
              <p className="font-semibold">StayOnSite hyr enbart ut till företag.</p>
              <p className="mt-1 text-amber-900/85">
                Avtal tecknas med företag med organisationsnummer för anställda, konsulter och
                arbetslag. Söker du boende privat rekommenderar vi Qasa eller Blocket Bostad.
              </p>
            </div>
          ) : (
            <>
              <div>
                <Label htmlFor="shortstay-city" className="ml-1 text-xs font-bold text-primary/70">
                  Ort eller område
                </Label>
                <Input
                  id="shortstay-city"
                  name="city"
                  required
                  autoComplete="address-level2"
                  placeholder="t.ex. Luleå"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="shortstay-people" className="ml-1 text-xs font-bold text-primary/70">
                    Antal personer
                  </Label>
                  <Input
                    id="shortstay-people"
                    name="people"
                    type="number"
                    min="1"
                    max="9999"
                    required
                    inputMode="numeric"
                    placeholder="t.ex. 8"
                    className={inputClass}
                  />
                </div>
                <div>
                  <Label htmlFor="shortstay-period" className="ml-1 text-xs font-bold text-primary/70">
                    Hyresperiod
                  </Label>
                  <select
                    id="shortstay-period"
                    name="rentalPeriod"
                    required
                    value={rentalPeriod}
                    onChange={(e) => setRentalPeriod(e.target.value)}
                    className={`${inputClass} w-full`}
                  >
                    <option value="">Välj period…</option>
                    {RENTAL_PERIODS.map((period) => (
                      <option key={period} value={period}>
                        {period}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {rentalPeriod === 'Under 3 månader' && (
                <p
                  role="note"
                  className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950"
                >
                  Vi förmedlar normalt företagsboende från 3 månader. Kortare behov kan vi sällan
                  lösa, men skicka gärna in om ni är ett större arbetslag.
                </p>
              )}

              <div>
                <Label htmlFor="shortstay-company" className="ml-1 text-xs font-bold text-primary/70">
                  Företag
                </Label>
                <Input
                  id="shortstay-company"
                  name="company"
                  required
                  autoComplete="organization"
                  placeholder="Ert företag AB"
                  className={inputClass}
                />
              </div>

              <div>
                <Label htmlFor="shortstay-email" className="ml-1 text-xs font-bold text-primary/70">
                  E-post
                </Label>
                <Input
                  id="shortstay-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? 'shortstay-email-error' : undefined}
                  onChange={() => emailError && setEmailError('')}
                  placeholder="namn@foretag.se"
                  className={`${inputClass} ${emailError ? 'border-red-400 focus-visible:ring-red-400' : ''}`}
                />
                {emailError && (
                  <p id="shortstay-email-error" className="mt-1 text-sm text-red-600">
                    {emailError}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="shortstay-phone" className="ml-1 text-xs font-bold text-primary/70">
                  Telefon <span className="font-normal text-primary/45">(valfritt)</span>
                </Label>
                <Input
                  id="shortstay-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  aria-invalid={Boolean(phoneError)}
                  aria-describedby={phoneError ? 'shortstay-phone-error' : undefined}
                  onChange={() => phoneError && setPhoneError('')}
                  placeholder="070-123 45 67"
                  className={`${inputClass} ${phoneError ? 'border-red-400 focus-visible:ring-red-400' : ''}`}
                />
                {phoneError && (
                  <p id="shortstay-phone-error" className="mt-1 text-sm text-red-600">
                    {phoneError}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#ff6300] to-[#ff8533] font-bold text-white shadow-xl transition-transform hover:scale-[1.01] active:scale-[0.99]"
              >
                <span>{isSubmitting ? 'Skickar…' : t('lp.projectHousing.formSubmit')}</span>
                {!isSubmitting && <Send size={18} aria-hidden="true" />}
              </Button>

              <p className="text-center text-xs leading-relaxed text-primary/60">
                {t('lp.projectHousing.formAudience')}
              </p>
            </>
          )}
        </form>

        <div className="mt-5 flex flex-col items-center gap-3 border-t border-primary/10 pt-5">
          <a
            href="tel:+46762498486"
            onClick={trackPhoneClick}
            className="inline-flex items-center gap-2 text-sm font-bold text-primary/70 transition-colors hover:text-accent"
          >
            <Phone size={15} className="text-orange-700" aria-hidden="true" />
            Ring 076-249 84 86
          </a>
          <a
            href={COMPANY_FACTS.whatsappUrl}
            onClick={trackWhatsAppClick}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-bold text-primary/70 transition-colors hover:text-accent"
          >
            <MessageCircle size={15} className="text-orange-700" aria-hidden="true" />
            {t('lp.projectHousing.whatsapp')}
          </a>
        </div>
      </div>
    </div>
  )
}
