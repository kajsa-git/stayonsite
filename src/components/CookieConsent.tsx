'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { CONSENT_CHANGE_EVENT, GA_ADS_ID, getStoredConsent, updateConsent } from '@/lib/gtag'
import { META_PIXEL_ID } from '@/lib/meta-pixel'
import { OPENAI_PIXEL_ID, OPEN_CONSENT_SETTINGS_EVENT, getStoredOpenAIConsent, storeOpenAIConsent } from '@/lib/openai-pixel'

/**
 * Bannerns höjd publiceras som CSS-variabel så att fasta knappar längst ned
 * (MobileStickyFormCTA, WhatsApp-knappen) kan lyfta sig ovanför den i stället
 * för att täckas tills besökaren gjort ett val.
 */
export const CONSENT_OFFSET_VAR = '--consent-offset'

/**
 * Frågan visas först när besökaren börjar använda sidan (skroll, tryck, tangent)
 * eller efter en stund, så att den inte täcker startsidans formulär vid första
 * anblick. Inget spåras före ett ja, så fördröjningen påverkar inte samtycket.
 */
export const CONSENT_DELAY_MS = 4000

function subscribeToConsent(callback: () => void) {
  window.addEventListener(CONSENT_CHANGE_EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}

function shouldShowConsent(): boolean {
  if (!GA_ADS_ID && !META_PIXEL_ID && !OPENAI_PIXEL_ID) return false
  try {
    const stored = getStoredConsent()
    if (!stored) return true
    // A previous general advertising choice predates the OpenAI disclosure.
    return stored !== 'denied' && Boolean(OPENAI_PIXEL_ID) && !getStoredOpenAIConsent()
  } catch {
    return true
  }
}

export default function CookieConsent() {
  const { t } = useLanguage()
  const showNotice = useSyncExternalStore(subscribeToConsent, shouldShowConsent, () => false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [armed, setArmed] = useState(false)
  const bannerRef = useRef<HTMLDivElement>(null)
  const visible = (showNotice && armed) || settingsOpen

  useEffect(() => {
    if (!showNotice || armed) return
    const arm = () => setArmed(true)
    const events = ['scroll', 'pointerdown', 'keydown'] as const
    events.forEach((e) => window.addEventListener(e, arm, { passive: true, once: true }))
    const timer = window.setTimeout(arm, CONSENT_DELAY_MS)
    return () => {
      events.forEach((e) => window.removeEventListener(e, arm))
      window.clearTimeout(timer)
    }
  }, [showNotice, armed])

  useEffect(() => {
    const stored = getStoredConsent()
    if (stored) updateConsent(stored)
    const openSettings = () => setSettingsOpen(true)
    window.addEventListener(OPEN_CONSENT_SETTINGS_EVENT, openSettings)
    return () => window.removeEventListener(OPEN_CONSENT_SETTINGS_EVENT, openSettings)
  }, [])

  useEffect(() => {
    const el = bannerRef.current
    const root = document.documentElement
    if (!visible || !el) {
      root.style.removeProperty(CONSENT_OFFSET_VAR)
      return
    }
    const publish = () => root.style.setProperty(CONSENT_OFFSET_VAR, `${el.offsetHeight}px`)
    publish()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(publish) : null
    observer?.observe(el)
    return () => {
      observer?.disconnect()
      root.style.removeProperty(CONSENT_OFFSET_VAR)
    }
  }, [visible])

  if (!visible) return null

  const handleAccept = () => {
    if (OPENAI_PIXEL_ID) storeOpenAIConsent('granted')
    updateConsent('granted')
    setSettingsOpen(false)
  }

  const handleDeny = () => {
    if (OPENAI_PIXEL_ID) storeOpenAIConsent('denied')
    updateConsent('denied')
    setSettingsOpen(false)
  }

  return (
    <div ref={bannerRef} className="fixed inset-x-0 bottom-0 z-50 animate-in slide-in-from-bottom duration-300">
      <div
        role="region"
        aria-label="Cookies"
        className="border-t border-nordic-200 bg-white px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:pt-2.5 md:pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
      >
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <div className="min-w-0 flex-1 text-[13px] leading-snug text-nordic-800 md:text-sm">
            <p>
              {t(OPENAI_PIXEL_ID ? 'cookie.openaiText' : 'cookie.text')}{' '}
              {OPENAI_PIXEL_ID && !detailsOpen && (
                <button
                  type="button"
                  aria-expanded={false}
                  onClick={() => setDetailsOpen(true)}
                  className="font-medium text-nordic-900 underline underline-offset-2"
                >
                  {t('cookie.more')}
                </button>
              )}
            </p>
            {OPENAI_PIXEL_ID && detailsOpen && (
              <p className="mt-1 text-nordic-700">
                {t('cookie.openaiDetails')}{' '}
                <a href="/integritetspolicy" className="font-medium text-nordic-900 underline underline-offset-2">{t('cookie.privacy')}</a>
              </p>
            )}
          </div>
          {/* Lika tydliga val: att neka ska vara lika enkelt som att acceptera. */}
          <div className="flex shrink-0 gap-1.5 md:gap-2">
            <button
              type="button"
              onClick={handleAccept}
              className="touch-manipulation min-h-10 min-w-14 rounded-full bg-[#ff6300] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#e25200] md:px-5 md:text-sm"
            >
              {t('cookie.accept')}
            </button>
            <button
              type="button"
              onClick={handleDeny}
              className="touch-manipulation min-h-10 min-w-14 rounded-full border border-nordic-300 px-4 text-[13px] font-semibold text-nordic-800 transition-colors hover:bg-nordic-50 md:px-5 md:text-sm"
            >
              {t('cookie.deny')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
