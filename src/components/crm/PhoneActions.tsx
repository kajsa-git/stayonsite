"use client";

import { MessageCircle, MessageSquare, Send } from "lucide-react";
import { t } from "@/data/crm-translations";
import { smsHref, whatsappHref } from "@/lib/crm/phone-links";
import { useSmsDialog } from "./SendMessageDialog";

// Snabbknappar för WhatsApp, direktlänk för SMS och iMessage/SMS via CRM:s utkorg.
// Mac-agenten skickar meddelandena som köas i utkorgen.
// Renderar inget om numret inte går att tolka. stopPropagation så klick inte triggar
// en ev. klickbar rad runtomkring.
export function PhoneActions({
  phone,
  ownerId,
  contactId,
  className = "",
  showDirectSmsLink = true,
}: {
  phone?: string | null;
  ownerId?: string;
  contactId?: string;
  className?: string;
  showDirectSmsLink?: boolean;
}) {
  const { openSms, smsDialog } = useSmsDialog();
  const wa = whatsappHref(phone);
  const sms = smsHref(phone);
  if (!wa && !sms) return null;

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {wa && (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          title="Skicka WhatsApp"
          aria-label="Skicka WhatsApp"
          className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#25D366] text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366]"
        >
          <MessageCircle className="h-3 w-3" />
        </a>
      )}
      {showDirectSmsLink && sms && (
        <a
          href={sms}
          onClick={(e) => e.stopPropagation()}
          title={t("crm.sms.device")}
          aria-label={t("crm.sms.device")}
          className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-nordic-200 text-nordic-700 transition-colors hover:bg-nordic-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
        >
          <MessageSquare className="h-3 w-3" />
        </a>
      )}
      {sms && phone && (
        <>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); openSms({ phone, ownerId, contactId }); }}
            title={t("crm.sms.sentFrom")}
            className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-blue-200 bg-blue-50 px-1.5 text-xs font-medium text-blue-800 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <Send className="h-3 w-3" />{t("crm.sms.open")}
          </button>
          {smsDialog}
        </>
      )}
    </span>
  );
}
