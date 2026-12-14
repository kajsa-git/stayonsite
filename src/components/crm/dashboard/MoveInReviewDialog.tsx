"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Loader2, Send } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toast } from "@/components/ui/use-toast";
import { t } from "@/data/move-in-review-translations";
import { crmErrorMessage, crmFetchJson } from "@/lib/crm/fetcher";
import { hasReviewLink, reviewDraft, REVIEW_URL } from "@/lib/crm/move-in-review";
import type { ReviewContact, ReviewContacts } from "@/lib/crm/move-in-review-contacts";
import { whatsappHref } from "@/lib/crm/phone-links";

type Props = {
  requestId: string;
  companyName: string;
  retryOf?: string;
  onClose: () => void;
  onSent: () => Promise<unknown>;
};

const channels = { email: t("moveInReview.email"), sms: "SMS", whatsapp: "WhatsApp", messenger: "Messenger" };
const languages = { sv: "Svenska", en: "English", pl: "Polski" };

export function MoveInReviewDialog(props: Props) {
  // Även om en annan inflytt öppnas utan att dialogen stängs ska den börja med ett tomt formulär.
  return <ReviewDialog key={props.requestId} {...props} />;
}

function ReviewDialog({ requestId, companyName, retryOf, onClose, onSent }: Props) {
  const id = useId();
  const url = `/api/crm/requests/${encodeURIComponent(requestId)}/move-in-review`;
  const [data, setData] = useState<ReviewContacts>();
  const [attempt, setAttempt] = useState(0);
  const [contact, setContact] = useState<ReviewContact>();
  const [language, setLanguage] = useState<ReviewContacts["language"]>("sv");
  const [channel, setChannel] = useState<ReviewContact["lastChannel"]>(null);
  const [email, setEmail] = useState("");
  const [drafts, setDrafts] = useState<Record<string, ReturnType<typeof reviewDraft>>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  function chooseRecipient(next?: ReviewContact) {
    setContact(next);
    setChannel(next?.lastChannel ?? null);
    setEmail(next?.email ?? "");
    setError("");
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    crmFetchJson<ReviewContacts>(url, { cache: "no-store", signal }).then((result) => {
      if (signal.aborted) return;
      const { contacts, requestContactId } = result;
      chooseRecipient(requestContactId ? contacts.find((c) => c.id === requestContactId) : contacts.length === 1 ? contacts[0] : undefined);
      setLanguage(result.language);
      setData(result);
    }).catch((e) => { if (!signal.aborted) setError(crmErrorMessage(e)); });
    return () => controller.abort();
  }, [url, attempt]);

  const key = JSON.stringify([contact?.id, language, channel === "email" ? "email" : "chat"]);
  const draft = drafts[key] ?? reviewDraft(contact?.name ?? null, language, channel ?? "sms");
  function edit(changes: Partial<typeof draft>) {
    setDrafts((prev) => ({ ...prev, [key]: { ...draft, ...changes } }));
  }
  const body = draft.body.trim();
  const subject = draft.subject.trim();
  const valid = body.length <= 1600 && hasReviewLink(body);
  const to = channel === "email" ? email : contact?.phone;
  const wa = whatsappHref(contact?.phone);
  const destinations = { email: contact?.email, sms: contact?.phone, whatsapp: wa, messenger: contact?.messengerUrl };
  const available = (Object.keys(channels) as (keyof typeof channels)[]).filter((value) => destinations[value]);
  const hasChannel = available.length > 0;
  const isEmail = channel === "email";
  const canSend = !!to && valid && (!isEmail || (!!subject && subject.length <= 150));
  const externalUrl = channel === "whatsapp" && wa ? `${wa}?text=${encodeURIComponent(body)}`
    : channel === "messenger" ? contact?.messengerUrl : null;

  async function send() {
    if (sending.current || !data || !contact || !canSend || (channel !== "sms" && channel !== "email")) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await crmFetchJson<{ status: "queued" | "sent"; logged?: boolean }>(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, contactId: contact.id, requestContactId: data.requestContactId, to,
          subject: isEmail ? subject : undefined, body, retryOf }),
      });
      toast({ title: result.status === "queued" ? t("moveInReview.queued") : t("moveInReview.sent"),
        description: result.logged === false ? t("moveInReview.logError") : undefined });
      onClose();
    } catch (e) {
      setError(crmErrorMessage(e));
      sending.current = false;
      setBusy(false);
    } finally {
      void onSent().catch(() => undefined);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      toast({ title: t("moveInReview.copied") });
    } catch {
      setError(t("moveInReview.copyError"));
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent closeLabel={t("moveInReview.close")} className="max-h-[94dvh] grid-cols-1 overflow-y-auto p-4 sm:max-w-xl sm:p-6">
        <DialogHeader className="break-words pr-6">
          <DialogTitle>{t("moveInReview.title")}</DialogTitle>
          <DialogDescription>{companyName}</DialogDescription>
        </DialogHeader>
        {!data && !error && <p role="status">{t("moveInReview.loading")}</p>}
        {data && <FieldGroup className="gap-3">
          {data.contacts.length > 0 && <Field className="gap-1.5">
            <FieldLabel htmlFor={id + "-recipient"}>{t("moveInReview.recipient")}</FieldLabel>
            <Select value={contact?.id ?? ""} disabled={busy} onValueChange={(value) => chooseRecipient(data.contacts.find((c) => c.id === value))}>
              <SelectTrigger id={id + "-recipient"}>
                <SelectValue placeholder={t("moveInReview.select")}>
                  {contact && (contact.name || contact.email || contact.phone || t("moveInReview.unnamed"))}
                </SelectValue>
              </SelectTrigger>
              <SelectContent><SelectGroup>
                {data.contacts.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{[c.name || t("moveInReview.unnamed"), c.email || c.phone].filter(Boolean).join(" · ")}</SelectItem>
                ))}
              </SelectGroup></SelectContent>
            </Select>
            {hasChannel && <FieldDescription>{contact.lastChannel
              ? [t("moveInReview.last"), channels[contact.lastChannel], contact.lastAt && new Date(contact.lastAt).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" })].filter(Boolean).join(" · ")
              : t("moveInReview.unknown")}</FieldDescription>}
          </Field>}
          {hasChannel ? <Field className="gap-1.5">
            <FieldLabel id={id + "-channel"}>{t("moveInReview.channel")}</FieldLabel>
            <ToggleGroup type="single" variant="outline" size="sm" className="flex-wrap justify-start" disabled={busy}
              aria-labelledby={id + "-channel"} value={channel ?? ""} onValueChange={(value) => { if (value) setChannel(value as keyof typeof channels); }}>
              {available.map((value) => <ToggleGroupItem key={value} value={value} className="gap-1">
                {channel === value && <Check size={14} aria-hidden />}{channels[value]}
              </ToggleGroupItem>)}
            </ToggleGroup>
            {isEmail && contact.emails.length > 1 ? (
              <Select value={email} onValueChange={setEmail} disabled={busy}>
                <SelectTrigger aria-label={t("moveInReview.address")}><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>
                  {contact.emails.map((address) => <SelectItem key={address} value={address}>{address}</SelectItem>)}
                </SelectGroup></SelectContent>
              </Select>
            ) : channel && channel !== "messenger" && <span className="break-all text-sm font-medium">{to}</span>}
          </Field> : (contact || !data.contacts.length) && (
            <FieldDescription><a href={`/crm/company/${data.companyId}`} target="_blank" rel="noopener noreferrer">{t("moveInReview.missing")}</a></FieldDescription>
          )}
          <Field orientation="horizontal" className="flex-wrap items-center gap-2">
            <FieldLabel id={id + "-lang"}>{t("moveInReview.language")}</FieldLabel>
            <ToggleGroup type="single" variant="outline" size="sm" className="flex-wrap justify-start" disabled={busy}
              aria-labelledby={id + "-lang"} value={language} onValueChange={(value) => { if (value) setLanguage(value as keyof typeof languages); }}>
              {Object.entries(languages).map(([lang, label]) => <ToggleGroupItem key={lang} value={lang} className="gap-1">
                {language === lang && <Check size={14} aria-hidden />}{label}
              </ToggleGroupItem>)}
            </ToggleGroup>
          </Field>
          {isEmail && <Field className="gap-1.5" data-invalid={!subject}>
            <FieldLabel htmlFor={id + "-subject"}>{t("moveInReview.subject")}</FieldLabel>
            <Input id={id + "-subject"} value={draft.subject} onChange={(e) => edit({ subject: e.target.value })}
              disabled={busy} lang={language} required aria-invalid={!subject} maxLength={150} />
          </Field>}
          <Field className="gap-1.5" data-invalid={!valid}>
            <FieldLabel htmlFor={id + "-body"}>{t("moveInReview.body")}</FieldLabel>
            <Textarea id={id + "-body"} value={draft.body} onChange={(e) => edit({ body: e.target.value })}
              disabled={busy} lang={language} required aria-invalid={!valid} maxLength={1600} rows={isEmail ? 11 : 8}
              className="max-h-[50dvh] [field-sizing:content]" />
            {!hasReviewLink(body) && <FieldError className="break-words">{t("moveInReview.link")} {REVIEW_URL}</FieldError>}
            {channel === "sms" && <FieldDescription>{t("moveInReview.mac")}</FieldDescription>}
            {externalUrl && <FieldDescription>{t("moveInReview.manual")}</FieldDescription>}
          </Field>
        </FieldGroup>}
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        {!data && error && <Button variant="outline" onClick={() => { setError(""); setAttempt(attempt + 1); }}>{t("moveInReview.retry")}</Button>}
        {data && <DialogFooter className="flex-row flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={copy} disabled={!valid || busy}>
            <Copy data-icon="inline-start" />{t("moveInReview.copy")}
          </Button>
          {(isEmail || channel === "sms") && <Button type="button" onClick={send} disabled={!canSend || busy}>
            {busy ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Send data-icon="inline-start" />}
            {isEmail ? t("moveInReview.sendEmail") : t("moveInReview.sendSms")}
          </Button>}
          {externalUrl && valid && <Button asChild>
            <a href={externalUrl} target="_blank" rel="noopener noreferrer" onClick={channel === "messenger" ? copy : undefined}>
              <ExternalLink data-icon="inline-start" />
              {channel === "messenger" ? t("moveInReview.messenger") : t("moveInReview.whatsapp")}
            </a>
          </Button>}
        </DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
