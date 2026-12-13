'use client'

import { Button } from '@/components/ui/button';
import { ArrowRight, Phone } from 'lucide-react';
import { trackPhoneClick } from '@/lib/gtag';
import { FORM_SECTION_IDS, useFormInView } from '@/hooks/use-form-in-view';

interface MobileStickyFormCTAProps {
  targetId: string;
  primaryLabel: string;
  phoneLabel: string;
  phoneHref?: string;
}

const MobileStickyFormCTA = ({
  targetId,
  primaryLabel,
  phoneLabel,
  phoneHref = 'tel:+46762498486',
}: MobileStickyFormCTAProps) => {
  // Döljs medan något formulär syns (målet eller t.ex. #inquiry längre ner), så att
  // knappen inte täcker fälten och inte skickar besökaren tillbaka upp.
  const formInView = useFormInView([targetId, ...FORM_SECTION_IDS.filter((id) => id !== targetId)], 0.1);

  const scrollToForm = () => {
    document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (formInView) return null;

  return (
    // Lyfts ovanför cookie-bannern medan den visas (variabeln sätts av CookieConsent).
    <div
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 transition-transform duration-300 md:hidden"
      style={{ transform: 'translateY(calc(-1 * var(--consent-offset, 0px)))' }}
    >
      <div className="rounded-2xl border border-nordic-200 bg-white/95 p-2 shadow-xl backdrop-blur">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            onClick={scrollToForm}
            className="min-w-0 flex-1 h-12 rounded-xl bg-accent hover:bg-[#cc4700] text-white font-semibold"
          >
            <span className="truncate">{primaryLabel}</span>
            <ArrowRight size={16} className="ml-2 shrink-0" />
          </Button>
          <Button
            asChild
            type="button"
            variant="outline"
            className="h-12 px-4 rounded-xl border-nordic-200 text-nordic-900 font-semibold"
          >
            <a href={phoneHref} onClick={trackPhoneClick}>
              <Phone size={16} className="mr-2 shrink-0 text-accent" />
              <span className="truncate">{phoneLabel}</span>
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default MobileStickyFormCTA;
