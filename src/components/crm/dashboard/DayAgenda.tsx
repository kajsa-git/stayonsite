"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarClock, CalendarPlus, ClipboardList, FileSignature, House, List, MessageSquare, Phone, Receipt, Truck, Undo2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Empty } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { FollowUpModal } from "@/components/crm/company/FollowUpModal";
import { t } from "@/data/crm-translations";
import { cn } from "@/lib/utils";
import { addDaysYmd } from "@/lib/crm/date";
import { crmErrorMessage } from "@/lib/crm/fetcher";
import { normalizePhoneE164 } from "@/lib/crm/phone-links";
import { asInput, isDayTask, useReminderActions, type CallbackInput } from "@/lib/crm/reminder-client";
import type { RequestFollowUp } from "@/lib/crm/request-follow-ups";
import type { ReplyGroup } from "@/lib/crm/reply-inbox";
import type { QueueData } from "./MyDayView";
import type { MoveData } from "./MoveScheduleView";
import { buildDay, dayRecord, filters, type DayItem } from "./day-items";
import { CaseHistory, DraftHelper } from "./CaseHistory";
import { DayNote, type NoteDraft } from "./DayNote";

const icons = { sms: MessageSquare, move: Truck, followUps: Phone, openWithoutFollowUp: ClipboardList,
  agreements: FileSignature, toInvoice: Receipt, chaseLandlords: House, rentalReview: CalendarClock, renewal: CalendarClock };

type Props = {
  today: string;
  queues: QueueData;
  replies: ReplyGroup[];
  moves?: MoveData;
  filter?: string;
  loading: boolean;
  actions: (item: DayItem) => ReactNode;
  onSchedule: (item: DayItem, choice: boolean | CallbackInput | null) => Promise<void>;
};

function dayLabel(item: DayItem, today: string) {
  const d = item.date;
  if (!d) return "";
  return [d < today ? t("crm.day.delay") + " · " + d : d === today ? t("crm.day.today")
    : d === addDaysYmd(today, 1) ? t("crm.day.nextDay") : d, item.time].filter(Boolean).join(" ");
}

export function DayAgenda({ today, queues, replies, moves, filter, loading, actions, onSchedule }: Props) {
  const router = useRouter();
  const { changeDayTask, saveReminder } = useReminderActions();
  const day = buildDay(queues, replies, moves, today);
  const [later, setLater] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, NoteDraft>>({});
  const [showList, setShowList] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<DayItem | null>(null);
  const [undo, setUndo] = useState<{ item: DayItem; saved: RequestFollowUp | null; wasLater: boolean; dismissalRevision?: string } | null>(null);
  const group = Object.hasOwn(filters, filter ?? "") ? filter as keyof typeof filters : null;
  const current = group ? day.today.filter(i => i.section === group) : day.today;
  const items = later ? day.later : current;
  const index = Math.max(0, items.findIndex(i => i.key === selected));
  const item = items[index];
  const record = item && dayRecord(item);
  const noteKey = record && `${item.key}:${record.kind}:${record.id}`;
  // Keep the same case (and edited draft) selected if a higher-priority
  // message arrives during background refresh.
  if (!loading && item && item.key !== selected) setSelected(item.key);
  const r = item?.project;
  const phone = normalizePhoneE164(item?.phone);
  const waiting = !!item && !item.sms && replies.some(g =>
    (g.companyId && g.companyId === item.company?.id) || (g.ownerId && g.ownerId === item.owner?.ownerId));
  const tomorrow = addDaysYmd(today, 1);
  function choose(key: string | null) {
    setSelected(key);
    setShowList(false);
    setError("");
  }
  async function book(row: DayItem, value: CallbackInput | null) {
    if (row.owner || (row.company && !row.project)) return onSchedule(row, value);
    const project = row.project;
    if (!project || busy) return;
    const pos = items.findIndex(i => i.key === row.key);
    const next = items[pos + 1] ?? items[0];
    setBusy(true);
    setError("");
    try {
      const saved = await saveReminder(project.id, project.reminder, value);
      setUndo({ item: row, saved, wasLater: later });
      const moved = (value != null && value.date > today) !== later;
      choose(moved ? next?.key ?? null : row.key);
    } finally { setBusy(false); }
  }
  async function dismiss(row: DayItem) {
    const project = row.project;
    if (!project || !isDayTask(project.status) || project.reminder || busy) return;
    const pos = items.findIndex(i => i.key === row.key);
    setBusy(true);
    try {
      const { dismissalRevision } = await changeDayTask(project.id, { action: "dismiss", status: project.status });
      if (!dismissalRevision) throw new Error(t("crm.day.dismissError"));
      setUndo({ item: row, saved: null, dismissalRevision, wasLater: false });
      choose(items[pos + 1]?.key ?? items.find(i => i.key !== row.key)?.key ?? null);
    } finally { setBusy(false); }
  }
  async function restore() {
    if (!undo?.item.project || busy) return;
    setBusy(true);
    try {
      if (undo.dismissalRevision) {
        await changeDayTask(undo.item.project.id, { action: "restore", revision: undo.dismissalRevision });
      } else {
        await saveReminder(undo.item.project.id, undo.saved, asInput(undo.item.project.reminder));
      }
      setLater(undo.wasLater);
      choose(undo.item.key);
      setUndo(null);
    } catch (e) { setError(crmErrorMessage(e)); }
    finally { setBusy(false); }
  }
  const hasTime = item && dayLabel(item, today);
  if (loading) return <Skeleton className="h-80 w-full" />;
  return (
    <div className="flex flex-col gap-3">
      {group && !later && <div className="flex items-center gap-3 text-sm">
        <Badge variant="secondary">{filters[group]}</Badge>
        <Button variant="link" onClick={() => router.push("/crm")}>{t("crm.day.all")}</Button>
      </div>}
      <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
        <div className="grid min-w-0 lg:grid-cols-[minmax(17rem,34%)_minmax(0,1fr)]">
          <div className="min-w-0 border-b bg-muted/40 lg:border-b-0 lg:border-r">
            <div className="flex flex-wrap items-center gap-1 border-b px-2 py-1">
              {[false, true].map(planned => (
                <button key={String(planned)} type="button" disabled={busy} aria-pressed={planned === later}
                  onClick={() => { setLater(planned); choose(null); }}
                  className={cn("flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-2 text-sm font-medium", planned === later ? "border-[#ff6300] text-foreground" : "border-transparent text-muted-foreground")}>
                  {planned ? t("crm.day.later") : t("crm.day.today")}
                  <span className="tabular-nums">{planned ? day.later.length : current.length}</span>
                </button>
              ))}
              <Button variant="ghost" size="icon" className="size-11 lg:hidden" aria-controls="day-list" aria-expanded={showList}
                aria-label={t(showList ? "crm.day.hide" : "crm.day.list")} onClick={() => setShowList(!showList)}><List /></Button>
            </div>
            <nav aria-label={t("crm.day.queue")} id="day-list"
              className={cn("max-h-[55dvh] flex-col gap-1 overflow-y-auto p-2 lg:flex lg:max-h-[65dvh]", showList ? "flex" : "hidden")}>
              {items.map(i => {
                const Icon = icons[i.section];
                return <button key={i.key} type="button" disabled={busy} aria-current={i.key === item?.key}
                  onClick={() => choose(i.key)}
                  className={cn("flex shrink-0 items-center gap-3 rounded-lg border-l-[3px] p-3 text-left text-sm",
                    i.key === item?.key ? "border-[#ff6300] bg-[#fff1e8]" : "border-transparent hover:bg-background")}>
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate font-semibold">{i.title}</span>
                    <span className="line-clamp-2 break-words text-xs text-muted-foreground">{i.number ? `#${i.number} · ` : ""}{i.name}</span>
                    {(i.date || i.stale) && <span className="text-xs">{i.stale ? t("crm.day.noDate") : dayLabel(i,today)}</span>}
                  </span>
                </button>;
              })}
            </nav>
          </div>
          {!item ? <Empty>{t("crm.day.none")}</Empty> :
          <article key={item.key} className="flex min-w-0 flex-col gap-4 break-words p-4 sm:gap-5 sm:p-6">
            <header aria-live="polite">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-amber-900">{item.title}{item.number ? ` · #${item.number}` : ""}</span>
                <span className="tabular-nums text-muted-foreground">{index+1} / {items.length}</span>
              </div>
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{item.name}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {!!r?.persons && <span className="inline-flex items-center gap-1.5"><Users className="size-4" />{r.persons} {t(r.persons === 1 ? "crm.day.person" : "crm.day.people")}</span>}
                {r?.startDate && <span>{[r.startDate, r.endDate].filter(Boolean).join(" – ")}</span>}
                {(hasTime || r) && <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="size-4" />{hasTime || t("crm.day.notBooked")}
                </span>}
                {waiting && <Badge variant="outline">{t("crm.day.replyWait")}</Badge>}
                {item.stale && <Badge variant="secondary">{t("crm.day.risk")}</Badge>}
              </div>
            </header>
            {record && !item.sms && <CaseHistory record={record} />}
            {!item.sms && <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">{t("crm.day.nextStep")}</p>
              <p className="font-medium">{item.step}</p>
            </div>}
            {(item.sms || item.renewal) && actions(item)}
            {record && <DayNote record={record} caseName={item.name} draft={notes[noteKey]}
              onChange={draft => setNotes(prev => ({ ...prev, [noteKey]: draft }))} />}
            <div className="flex flex-wrap items-center gap-2">
              {r && <Button disabled={busy} className="min-h-11" onClick={() => book(item, {
                date: later ? today : tomorrow, time: item.time || null, reason: item.step,
              }).catch(e => setError(crmErrorMessage(e)))}><CalendarPlus data-icon="inline-start" />{t(later ? "crm.day.bringBack" : "crm.day.tomorrow")}</Button>}
              {((item.owner && item.owner.source !== "rentalReview") || (item.company && !r)) && <Button disabled={busy} className="min-h-11" onClick={async () => {
                setBusy(true);
                setError("");
                try { await onSchedule(item, later); }
                catch (e) { setError(crmErrorMessage(e)); }
                finally { setBusy(false); }
              }}><CalendarPlus data-icon="inline-start" />{t(later ? "crm.day.bringBack" : "crm.day.tomorrow")}</Button>}
              {items.length > 1 && <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => {
                const next = items[(index+1)%items.length];
                choose(next.key);
                const buttons = document.querySelectorAll("#day-list button");
                buttons[(index+1)%items.length]?.scrollIntoView?.({block:"nearest"});
              }}>{t("crm.day.next")}<ArrowRight data-icon="inline-end" /></Button>}
              {(item.company || (item.owner && item.owner.source !== "rentalReview")) && <Button variant="ghost" disabled={busy} className="min-h-11" onClick={() => setBooking(item)}>{t("crm.day.plan")}</Button>}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              {item.href && <Link className="py-2 font-medium underline underline-offset-4" href={item.href}>{t(item.section === "move" ? "crm.day.checklist" : "crm.day.open")}</Link>}
              {r?.status === "matching" && <Link className="py-2 underline underline-offset-4" href={`/crm/matching/${r.id}`}>{t("crm.day.match")}</Link>}
              {phone && <a className="inline-flex items-center gap-1.5 py-2" href={`tel:${phone}`}><Phone className="size-4" />{t("crm.day.call")} {item.contact || phone}</a>}
            </div>
            {(!item.sms && item.section !== "move") && <DraftHelper item={item} />}
            {!item.sms && (item.company || item.owner) && <details>
              <summary className="cursor-pointer py-2 text-sm font-medium">{t("crm.day.actions")}</summary>
              {actions({ ...item, renewal: undefined })}
            </details>}
          </article>}
        </div>
        {error && <p role="alert" className="border-t p-4 text-sm text-destructive">{error}</p>}
        {undo && <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/50 px-4 py-2 text-sm">
          <span role="status">{undo.item.number && `#${undo.item.number} · `}{undo.item.name} · {undo.dismissalRevision
            ? t("crm.day.dismissed") : undo.saved?.followUpDate ?? t("crm.day.cleared")}</span>
          <Button variant="outline" className="min-h-11" disabled={busy} onClick={restore}><Undo2 data-icon="inline-start" />{t("crm.day.undo")}</Button>
        </div>}
      </div>
      {booking && <FollowUpModal open scope={booking.project ? booking.name + " · #" + booking.number
          : booking.company ? booking.name + " · " + t("crm.day.companyCall") : booking.name}
        initialDate={booking.date}
        initialTime={booking.time} initialReason={booking.step}
        onClose={() => setBooking(null)}
        onClear={booking.date ? () => book(booking, null) : undefined}
        onDismiss={booking.section === "openWithoutFollowUp" && isDayTask(booking.project?.status)
          ? () => dismiss(booking) : undefined}
        onSave={(date,reason,time) => book(booking,{date,reason,time:time || null})} />}
    </div>
  );
}
