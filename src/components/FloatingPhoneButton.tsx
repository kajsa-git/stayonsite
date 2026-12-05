'use client'

import { MessageCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { trackWhatsAppClick } from '@/lib/gtag';
import { cn } from '@/lib/utils';
import { useFormInView } from '@/hooks/use-form-in-view';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

const FloatingPhoneButton = ({ className }: { className?: string }) => {
  const { t } = useLanguage();
  // Dölj knappen när ett formulär syns, så att den inte täcker fält.
  const hideButton = useFormInView();

  if (hideButton) return null;

  return (
    <div
      className={cn('fixed bottom-6 right-6 z-50 transition-transform duration-300 xl:hidden', className)}
      style={{ transform: 'translateY(calc(-1 * var(--consent-offset, 0px)))' }}
    >
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <a
              href="https://wa.me/46762498486"
              onClick={trackWhatsAppClick}
              target="_blank"
              rel="noreferrer"
              className="group flex h-16 w-16 items-center justify-center rounded-full bg-[#25D366] shadow-lg hover:bg-[#1EBE59] transition-all duration-300 hover:scale-110"
              aria-label={t('floatingPhone.whatsapp')}
            >
              <MessageCircle
                size={28}
                className="text-white group-hover:scale-110 transition-transform duration-300"
              />
            </a>
          </TooltipTrigger>
          <TooltipContent side="left" className="bg-foreground text-background border-foreground/20">
            <p className="text-sm font-medium">{t('floatingPhone.whatsappTooltip')}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
};

export default FloatingPhoneButton;
