"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { t } from "@/data/crm-translations";
import { crmFetchJson, crmErrorMessage, swrFetcher } from "@/lib/crm/fetcher";
import { formatPhoneSv, normalizePhoneE164 } from "@/lib/crm/phone-links";
import type { SmsReplyTarget } from "@/lib/crm/sms-reply-target";
import type { SmsThreadMessage } from "@/lib/crm/sms-thread";
import { Loader2, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import useSWR, { useSWRConfig } from "swr";

export type SmsRecipient = Omit<SmsReplyTarget, "replyToInboxIds"> & {
  replyToInboxIds?: string[];
  preview?: string;
  initialBody?: string;
};
type Thread = { messages: SmsThreadMessage[] };

// Keep the chosen number and inbox IDs fixed if the underlying list refreshes.
export function useSmsDialog() {
  const [recipient, openSms] = useState<SmsRecipient | null>(null);
  const smsDialog = recipient && (
    <SendMessageDialog recipient={recipient} onClose={() => openSms(null)} />
  );
  return { openSms, smsDialog };
}

function messageTime(iso: string) {
  return new Date(iso).toLocaleString("sv-SE", {
    timeZone: "Europe/Stockholm", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

function SendMessageDialog({ recipient, onClose }: { recipient: SmsRecipient; onClose: () => void }) {
  const { ownerId, contactId, preview } = recipient;
  const phone = normalizePhoneE164(recipient.phone);
  const [body, setBody] = useState(recipient.initialBody ?? "");
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState("");
  const [target, setTarget] = useState<string[] | null | undefined>(recipient.replyToInboxIds);
  const log = useRef<HTMLDivElement>(null);
  const { mutate: refresh } = useSWRConfig();
  const { data, error, mutate } = useSWR<Thread>(
    phone ? `/api/crm/messages?thread=1&phone=${encodeURIComponent(phone)}` : null,
    swrFetcher,
    { refreshInterval: 10_000 },
  );
  const history = data?.messages ?? [];
  const last = history.at(-1);
  // From a phone shortcut, a reply goes to the last incoming message shown
  // on opening. Never include a later incoming SMS in the acknowledgement.
  if (data && target === undefined) setTarget(last?.inboxId ? [last.inboxId] : null);
  const text = body.trim();
  const pending = history.some(m => (m.status === "queued" || m.status === "sending")
    && (target && m.replyToInboxIds ? m.replyToInboxIds.some(id => target.includes(id)) : m.body.trim() === text));
  const selected = history.findLast(m => m.inboxId && target?.includes(m.inboxId));
  const quote = selected?.body ?? preview;
  const canSend = phone && data && !pending && !sending && text.length > 0 && text.length <= 1600;
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [last?.id]);

  async function queueMessage() {
    if (!canSend) return;
    setSending(true);
    setFailure("");
    try {
      const row = await crmFetchJson<{ id: string }>("/api/crm/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toPhone: phone, body: text, ownerId, contactId, replyToInboxIds: target ?? undefined }),
      });
      setBody("");
      toast({ title: t("crm.sms.queued") });
      // A slow history refresh must not make a successful POST look like a failed send.
      const queued: SmsThreadMessage = {
        id: "outbox:" + row.id, direction: "out", body: text, at: new Date().toISOString(),
        status: "queued", error: null, replyToInboxIds: target,
      };
      void mutate({ messages: [...history, queued] });
      void refresh("/api/crm/replies");
      if (ownerId) void refresh(`/api/crm/owners/${ownerId}/timeline`);
    } catch (e) {
      setFailure(crmErrorMessage(e));
      void mutate();
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !sending) onClose(); }}>
      <DialogContent closeLabel={t("crm.sms.close")} className="flex max-h-[94dvh] w-[calc(100%-1rem)] max-w-lg flex-col gap-3 overflow-y-auto rounded-xl p-4 sm:p-5"
        onClick={e => e.stopPropagation()}>
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="text-base">{t("crm.sms.title")} {formatPhoneSv(phone)}</DialogTitle>
          <DialogDescription className="text-xs">{t("crm.sms.sentFrom")}</DialogDescription>
        </DialogHeader>
        {error && <div role="alert" className="text-sm text-destructive">
          {t("crm.day.noHistory")} <Button type="button" variant="link" onClick={() => mutate()}>{t("crm.day.retry")}</Button>
        </div>}
        {!data && !error && <p role="status" className="text-sm">{t("crm.sms.loading")}</p>}
        {history.length > 0 && (
          <div ref={log} role="log" aria-label={t("crm.sms.thread")} className="max-h-[42dvh] min-h-24 space-y-3 overflow-y-auto overscroll-contain rounded-lg bg-nordic-50 p-3">
            {history.map(m => {
              const outgoing = m.direction === "out";
              return (
                <div key={m.id} className={`w-fit max-w-[90%] rounded-xl border px-3 py-2 ${outgoing ? "ml-auto rounded-br-sm border-blue-100 bg-blue-50" : "rounded-bl-sm bg-white"}`}>
                  <p className="whitespace-pre-wrap break-words text-sm text-nordic-900">{m.body}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-nordic-600">
                    <span>{outgoing ? t("crm.sms.you") : t("crm.day.in")} · {messageTime(m.at)}</span>
                    {m.status && <span className={m.status === "failed" ? "font-semibold text-destructive" : "font-medium"}>{t(`crm.sms.${m.status}`)}</span>}
                  </div>
                  {m.error && <p className="mt-1 break-words text-xs text-destructive">{m.error}</p>}
                  {m.status === "failed" && !text && !pending && m.replyToInboxIds?.length > 0
                    && m.replyToInboxIds.every(id => history.some(row => row.inboxId === id)) && (
                    <button type="button" className="mt-1 text-xs underline" onClick={() => {
                      setTarget(m.replyToInboxIds);
                      setBody(m.body);
                      setFailure("");
                    }}>{t("crm.sms.retry")}</button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <div className="space-y-2">
          {quote && <p className="line-clamp-2 break-words border-l-2 border-blue-300 pl-2 text-xs text-muted-foreground">
            <strong>{t("crm.sms.replyTo")}</strong> · {quote}
          </p>}
          <Textarea
            aria-label={t("crm.sms.write")}
            placeholder={t("crm.sms.write")}
            value={body}
            disabled={sending}
            onChange={e => { setBody(e.target.value); setFailure(""); }}
            rows={3}
            className="min-h-20 resize-y px-3 py-2"
          />
          {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-xs tabular-nums ${text.length > 1600 ? "text-destructive" : "text-muted-foreground"}`}>{text.length} / 1600</span>
            <Button type="button" onClick={queueMessage} disabled={!canSend}>
              {sending ? <Loader2 className="animate-spin" /> : <Send />}
              {t("crm.sms.send")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
