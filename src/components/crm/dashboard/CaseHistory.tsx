"use client";

import { useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { t } from "@/data/crm-translations";
import { useSmsDialog, type SmsRecipient } from "@/components/crm/SendMessageDialog";
import { normalizePhoneE164 } from "@/lib/crm/phone-links";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { HistoryEntry, HistoryTarget } from "@/lib/crm/day-history";
import { swrFetcher } from "@/lib/crm/fetcher";
import type { DayItem, DayRecord } from "./day-items";

function HistoryLine({ row, owner, openSms }: { row: HistoryEntry; owner: boolean; openSms: (recipient: SmsRecipient) => void }) {
  const date = new Date(row.at);
  return (
    <div className="flex flex-col gap-1 break-words">
      <div className="text-xs text-muted-foreground">
        {[row.direction && t(row.direction === "in" ? "crm.day.in" : "crm.day.out"), !row.label || row.label === "anteckning" ? t("crm.day.notes") : row.label,
          Number.isFinite(date.valueOf()) && date.toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })].filter(Boolean).join(" · ")}
      </div>
      <p className="text-sm leading-relaxed">{row.text}{row.text.length === 420 && "…"}</p>
      {row.shared && <span className="text-xs text-muted-foreground">{t(owner ? "crm.day.historyOwner" : "crm.day.shared")}</span>}
      {row.smsReply && (
        <button type="button" className="min-h-9 self-start text-sm font-medium text-blue-800 hover:underline"
          onClick={() => openSms({ ...row.smsReply, preview: row.text })}>{t("crm.day.reply")}</button>
      )}
    </div>
  );
}

export function CaseHistory({ record }: { record: DayRecord }) {
  return record.kind === "company" && record.requestId
    ? <HistoryPanel kind="request" id={record.requestId} />
    : <HistoryPanel kind={record.kind} id={record.id} />;
}

function historyKey(kind: HistoryTarget, id: string) {
  return `/api/crm/day-history?kind=${kind}&id=${encodeURIComponent(id)}`;
}

export function useRefreshNotes() {
  const { mutate } = useSWRConfig();
  return (record: DayRecord) => {
    const id = encodeURIComponent(record.id);
    if (record.kind === "owner") {
      void mutate(`/api/crm/owners/${id}`);
      return;
    }
    if (record.kind === "company") {
      void mutate(`/api/crm/companies/${id}`);
      if (record.requestId) void mutate(historyKey("request", record.requestId));
      void mutate("/api/crm/queues");
    } else {
      void mutate(`/api/crm/properties/${id}/notes`);
    }
    void mutate(historyKey(record.kind, record.id));
    void mutate("/api/crm/today");
  };
}

export function HistoryPanel({ kind, id }: { kind: HistoryTarget; id: string }) {
  const { openSms, smsDialog } = useSmsDialog();
  const owner = kind === "owner" || kind === "property";
  const { data, error, mutate } = useSWR<HistoryEntry[]>(id ? historyKey(kind, id) : null, swrFetcher, { refreshInterval: 30000 });
  if (!id) return null;
  if (error && !data) return <p role="alert">{t("crm.day.noHistory")} <Button variant="link" onClick={() => mutate()}>{t("crm.day.retry")}</Button></p>;
  if (!data) return <Skeleton className="h-20" />;
  if (!data.length) return <p className="text-sm text-muted-foreground">{t("crm.day.noContact")}</p>;
  return <section aria-label={t("crm.day.contact")} className="rounded-xl bg-muted/60 p-4">
    <HistoryLine row={data[0]} owner={owner} openSms={openSms} />
    {data.length > 1 && <details className="mt-2">
      <summary className="cursor-pointer py-1 text-sm font-medium underline underline-offset-4">{t("crm.day.history")}</summary>
      <div className="mt-2 flex flex-col gap-4">{data.slice(1).map((r,i) => <HistoryLine key={i} row={r} owner={owner} openSms={openSms} />)}</div>
    </details>}
    {smsDialog}
  </section>;
}

// Allowlist only contact and project facts. Never interpolate CRM notes,
// message excerpts, landlord terms, addresses or internal prices.
export function draftFor(item: DayItem, email: boolean) {
  const first = item.contact?.trim().split(/\s+/)[0] ?? "";
  const name = /^[\p{L}’-]{2,30}$/u.test(first) ? " " + first : "";
  const city = item.city && /^[\p{L} .-]{2,55}$/u.test(item.city) ? " i " + item.city : "";
  const from = item.project?.startDate;
  const when = from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? " från " + from : "";
  const message = item.owner
    ? /bild|foto/i.test(item.step) ? "Har du möjlighet att skicka de bilder som saknas på bostaden?"
      : "Jag följer upp din bostad. Är den fortfarande tillgänglig och i så fall från vilket datum?"
    : item.renewal ? `Vill ni förlänga boendet${city} efter ${item.renewal.endDate}? Hör gärna av dig med vilka datum ni behöver.`
    : item.project?.sent ? `Har ni hunnit titta på boendeförslaget${city}? Hör gärna av dig om ni vill gå vidare eller om något behöver justeras.`
    : item.project?.status === "won" ? `Jag hör av mig om boendet${city}. Är det något ni behöver stämma av med mig inför inflyttningen?`
    : item.project ? `Är det fortfarande aktuellt med boende${city}${when}? Hör gärna av dig om förutsättningarna har ändrats.`
    : "Jag ville höra om ni har några kommande projekt där ni behöver hjälp med boende.";
  return email ? `Hej${name}!\n\n${message}\n\nVänliga hälsningar\nKajsa\nStayOnSite` : `Hej${name}! ${message} /Kajsa, StayOnSite`;
}

export function DraftHelper({ item }: { item: DayItem }) {
  const { openSms, smsDialog } = useSmsDialog();
  const phone = normalizePhoneE164(item.phone);
  const [mode, setMode] = useState("sms");
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const message = edits[mode] ?? draftFor(item, mode === "mail");
  return <details>
    <summary className="cursor-pointer py-2 text-sm font-medium">{t("crm.day.draft")}</summary>
    <div className="flex flex-col gap-2">
      <ToggleGroup type="single" variant="outline" value={mode} onValueChange={v => { if (v) setMode(v); setNotice(""); }} className="justify-start">
        <ToggleGroupItem value="sms">{t("crm.day.text")}</ToggleGroupItem>
        <ToggleGroupItem value="mail">{t("crm.day.mail")}</ToggleGroupItem>
      </ToggleGroup>
      <label htmlFor="day-draft" className="text-xs text-muted-foreground">{t("crm.day.draftHint")}</label>
      <Textarea id="day-draft" rows={mode === "mail" ? 8 : 4} value={message} onChange={e => { setNotice(""); setEdits({...edits,[mode]:e.target.value}); }} />
      <div className="flex flex-wrap items-center gap-2">
        {mode === "sms" && phone && <Button type="button" disabled={!message.trim()} onClick={() => openSms({
          phone, ownerId: item.owner?.ownerId ?? undefined, contactId: item.project?.contactId ?? undefined, initialBody: message,
        })}>{t("crm.sms.review")}</Button>}
        <Button variant="outline" disabled={!message.trim()} onClick={async () => {
          try { await navigator.clipboard.writeText(message); setNotice(t("crm.day.copied")); }
          catch { setNotice(t("crm.day.manual")); }
        }}>{t("crm.day.copy")}</Button><span aria-live="polite" className="text-sm">{notice}</span>
      </div>
      {smsDialog}
    </div>
  </details>;
}
