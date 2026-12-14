"use client";

import { toast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { t } from "@/data/move-in-review-translations";
import type { ReviewStatus } from "@/lib/crm/move-in-review-status";
import { MoveInReviewDialog } from "./MoveInReviewDialog";
import {
  LEGACY_MOVE_OUT_SMS_KEY,
  MOVE_IN_CHECKLIST,
  MOVE_IN_REVIEW_KEY,
  MOVE_OUT_CHECKLIST,
  MOVE_OUT_LANDLORD_MESSAGE_KEY,
  MOVE_OUT_TENANT_MESSAGE_KEY,
  isChecklistItemDone,
  isMoveInChecklistComplete,
  isMoveOutChecklistComplete,
  withSentReview,
  type ChecklistItem,
} from "@/lib/crm/move-checklists";
import { withSentMoveOutSms, type MoveOutRecipient } from "@/lib/crm/move-out-sms";
import { formatPhoneSv } from "@/lib/crm/phone-links";
import { MoveOutSmsDialog, type MoveOutContact, type MoveOutOwner } from "./MoveOutSmsDialog";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { sv } from "date-fns/locale";
import { ArrowRight, Check, LogIn, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { crmErrorMessage, swrFetcher } from "@/lib/crm/fetcher";

interface MoveItem {
  requestId: string;
  requestNumber: number | null;
  companyId: string;
  companyName: string;
  propertyId: string | null;
  address: string | null;
  city: string | null;
  status: string;
  date: string;
  checklist: string[];
  doneAt: string | null;
  review?: ReviewStatus | null;
  smsAddress?: string | null;
  requestContactId?: string | null;
  contacts?: MoveOutContact[];
  owner?: MoveOutOwner | null;
  messages?: Record<MoveOutRecipient, {
    latest: { status: string; toPhone: string; sentAt: string | null; deliveredAt: string | null };
    hasSent: boolean;
  } | null>;
}

export interface MoveData {
  moveIns: MoveItem[];
  moveOuts: MoveItem[];
}

const fetcher = swrFetcher;
const nowIso = () => new Date().toISOString();

export function MoveScheduleView() {
  const { data, mutate, isLoading, error } = useSWR<MoveData>("/api/crm/move-schedule", fetcher, {
    refreshInterval: 30000,
  });
  const ready = !!data;
  useEffect(() => {
    if (ready && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "center" });
  }, [ready]);
  const moveIns = data?.moveIns ?? [];
  const moveOuts = data?.moveOuts ?? [];

  // Räknare till rubriken: öppna (ej klarmarkerade) totalt + hur många som är på gång den
  // närmaste veckan (≤ 7 dagar) — samma fönster som "På gång"-flaggan på Min dag.
  const openCount = [...moveIns, ...moveOuts].filter((i) => !i.doneAt).length;
  const dueSoon = [...moveIns, ...moveOuts].filter(
    (i) => !i.doneAt && differenceInCalendarDays(parseISO(i.date), new Date()) <= 7,
  ).length;

  async function patch(requestId: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/crm/requests/${requestId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      toast({ title: err?.message ?? "Kunde inte spara", variant: "destructive" });
      return false;
    }
    return true;
  }

  async function applyChecklist(kind: "in" | "out", item: MoveItem, next: string[]) {
    const field = kind === "in" ? "moveInChecklist" : "moveOutChecklist";
    await mutate(
      async () => {
        const ok = await patch(item.requestId, { [field]: next });
        return ok ? undefined : data; // undefined → revalidate
      },
      {
        optimisticData: patchLocal(data, kind, item.requestId, (it) => ({ ...it, checklist: next })),
        rollbackOnError: true,
        revalidate: true,
      },
    );
  }

  async function toggleItem(kind: "in" | "out", item: MoveItem, key: string) {
    const has = item.checklist.includes(key);
    await applyChecklist(kind, item, has ? item.checklist.filter((k) => k !== key) : [...item.checklist, key]);
  }

  // Valpunkt (t.ex. skick med/utan foton): välj ett alternativ, rensa systrarna.
  // Klick på redan valt alternativ bockar av punkten helt.
  async function chooseOption(kind: "in" | "out", item: MoveItem, optionKey: string, allOptionKeys: string[]) {
    const has = item.checklist.includes(optionKey);
    const base = item.checklist.filter((k) => !allOptionKeys.includes(k));
    await applyChecklist(kind, item, has ? base : [...base, optionKey]);
  }

  async function markDone(kind: "in" | "out", item: MoveItem) {
    const field = kind === "in" ? "moveInDoneAt" : "moveOutDoneAt";
    const stamp = nowIso();
    const ok = await patch(item.requestId, { [field]: stamp });
    if (ok) {
      toast({ title: kind === "in" ? "Inflytt klarmarkerad ✓" : "Avflytt klarmarkerad ✓" });
      mutate();
    }
  }

  async function undoDone(kind: "in" | "out", item: MoveItem) {
    const field = kind === "in" ? "moveInDoneAt" : "moveOutDoneAt";
    const ok = await patch(item.requestId, { [field]: null });
    if (ok) mutate();
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-6">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold text-nordic-900">In- & avflyttningar</h1>
          {openCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full bg-nordic-200 text-nordic-800 text-sm font-bold tabular-nums">
              {openCount}
            </span>
          )}
          {dueSoon > 0 && (
            <span className="inline-flex items-center gap-1 h-6 px-2 rounded-full bg-[#ff6300] text-white text-xs font-bold tabular-nums">
              {dueSoon} på gång
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Bocka av hela checklistan innan du klarmarkerar. Brådskande poster (inom 3 dagar) är markerade.
        </p>
      </div>

      {error && !data && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span className="font-medium">Kunde inte ladda in- & avflyttningar.</span>
          <span className="text-red-700/80">{crmErrorMessage(error)}</span>
          <button
            onClick={() => mutate()}
            className="ml-auto shrink-0 rounded border border-red-300 bg-white px-2 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
          >
            Försök igen
          </button>
        </div>
      )}

      {isLoading && !data ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 2 }).map((_, c) => (
            <div key={c} className="space-y-2">
              <div className="h-4 w-40 rounded bg-nordic-100 animate-pulse mb-3" />
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-lg border bg-white p-4 space-y-2">
                  <div className="h-3.5 w-2/3 rounded bg-nordic-100 animate-pulse" />
                  <div className="h-3 w-1/2 rounded bg-nordic-100 animate-pulse" />
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Column
            kind="in"
            title="Inflyttningar"
            icon={<LogIn className="h-4 w-4 text-blue-600" />}
            template={MOVE_IN_CHECKLIST}
            items={moveIns}
            onToggle={toggleItem}
            onChooseOption={chooseOption}
            onDone={markDone}
            onUndo={undoDone}
            onSmsQueued={mutate}
          />
          <Column
            kind="out"
            title="Avflyttningar"
            icon={<LogOut className="h-4 w-4 text-rose-600" />}
            template={MOVE_OUT_CHECKLIST}
            items={moveOuts}
            onToggle={toggleItem}
            onChooseOption={chooseOption}
            onDone={markDone}
            onUndo={undoDone}
            onSmsQueued={mutate}
          />
        </div>
      )}
    </div>
  );
}

function Column({
  kind,
  title,
  icon,
  template,
  items,
  onToggle,
  onChooseOption,
  onDone,
  onUndo,
  onSmsQueued,
}: {
  kind: "in" | "out";
  title: string;
  icon: React.ReactNode;
  template: ChecklistItem[];
  items: MoveItem[];
  onToggle: (kind: "in" | "out", item: MoveItem, key: string) => void;
  onChooseOption: (kind: "in" | "out", item: MoveItem, optionKey: string, allOptionKeys: string[]) => void;
  onDone: (kind: "in" | "out", item: MoveItem) => void;
  onUndo: (kind: "in" | "out", item: MoveItem) => void;
  onSmsQueued: () => Promise<unknown>;
}) {
  const [showDone, setShowDone] = useState(false);
  const open = items.filter((i) => !i.doneAt);
  const done = items.filter((i) => i.doneAt);

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="ml-auto text-xs font-bold text-muted-foreground bg-muted rounded-full px-2 py-0.5">
          {open.length}
        </span>
      </div>
      <div className="space-y-3">
        {open.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">Inget på gång</p>
        ) : (
          open.map((item) => (
            <MoveCard key={item.requestId} kind={kind} item={item} template={template} onToggle={onToggle} onChooseOption={onChooseOption} onDone={onDone} onSmsQueued={onSmsQueued} />
          ))
        )}
      </div>

      {done.length > 0 && (
        <div className="mt-5">
          <button
            onClick={() => setShowDone((v) => !v)}
            className="text-xs text-muted-foreground hover:text-foreground underline"
          >
            {showDone ? "Dölj" : "Visa"} klara ({done.length})
          </button>
          {showDone && (
            <div className="space-y-2 mt-2">
              {done.map((item) => (
                <div key={item.requestId} className="rounded-lg border bg-nordic-50 px-4 py-2.5 flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{item.companyName}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {[item.address, item.city].filter(Boolean).join(" · ")} · {item.date}
                    </div>
                  </div>
                  <button
                    onClick={() => onUndo(kind, item)}
                    className="ml-auto text-[11px] text-muted-foreground hover:text-foreground underline shrink-0"
                  >
                    Ångra
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MoveCard({
  kind,
  item,
  template,
  onToggle,
  onChooseOption,
  onDone,
  onSmsQueued,
}: {
  kind: "in" | "out";
  item: MoveItem;
  template: ChecklistItem[];
  onToggle: (kind: "in" | "out", item: MoveItem, key: string) => void;
  onChooseOption: (kind: "in" | "out", item: MoveItem, optionKey: string, allOptionKeys: string[]) => void;
  onDone: (kind: "in" | "out", item: MoveItem) => void;
  onSmsQueued: () => Promise<unknown>;
}) {
  const router = useRouter();
  const [messageFor, setMessageFor] = useState<MoveOutRecipient | null>(null);
  const effectiveChecklist = kind === "out" ? withSentMoveOutSms(item.checklist, {
    tenant: item.messages?.tenant?.hasSent ?? false,
    landlord: item.messages?.landlord?.hasSent ?? false,
  }) : withSentReview(item.checklist, item.review?.status === "sent");
  const complete = kind === "in" ? isMoveInChecklistComplete(effectiveChecklist) : isMoveOutChecklistComplete(effectiveChecklist);
  const checkedCount = template.filter((t) => isChecklistItemDone(t, effectiveChecklist)).length;

  const diff = differenceInCalendarDays(parseISO(item.date), new Date());
  const overdue = diff < 0;
  const within = diff >= 0 && diff <= 3;
  const dateLabel =
    diff < 0 ? `Försenad · ${Math.abs(diff)} d` : diff === 0 ? "Idag" : diff === 1 ? "Imorgon" : `Om ${diff} dagar`;
  const dateCls = overdue
    ? "bg-red-100 text-red-800"
    : within
      ? "bg-amber-100 text-amber-800"
      : "bg-nordic-100 text-nordic-700";

  return (
    <div id={`${kind}-${item.requestId}`} className={`rounded-lg border bg-white ${within || overdue ? "border-amber-300" : "border-border"}`}>
      <div className="p-4 pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-medium text-sm">{item.companyName}</div>
            <div className="text-xs text-muted-foreground truncate">
              {[item.address, item.city].filter(Boolean).join(" · ") || "—"}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${dateCls}`}>{dateLabel}</span>
            <span className="text-[11px] text-muted-foreground">
              {format(parseISO(item.date), "d MMM yyyy", { locale: sv })}
            </span>
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          {template.map((t) => {
            if (kind === "in" && t.key === MOVE_IN_REVIEW_KEY) {
              return <ReviewItem key={t.key} item={item} onToggle={() => onToggle(kind, item, t.key)} onSent={onSmsQueued} />;
            }
            if (kind === "out" && (t.key === MOVE_OUT_TENANT_MESSAGE_KEY || t.key === MOVE_OUT_LANDLORD_MESSAGE_KEY)) {
              const recipient: MoveOutRecipient = t.key === MOVE_OUT_TENANT_MESSAGE_KEY ? "tenant" : "landlord";
              const message = item.messages?.[recipient];
              const pending = message?.latest.status === "queued" || message?.latest.status === "sending";
              const sent = isChecklistItemDone(t, effectiveChecklist);
              const manuallyMarked = item.checklist.includes(t.key);
              const status = pending ? "Sms köat för skickning"
                : message?.latest.status === "failed" ? (message.hasSent ? "Tidigare skickat · senaste försöket misslyckades" : "Sms:et kunde inte skickas")
                : message?.hasSent ? `Sms skickat till ${formatPhoneSv(message.latest.toPhone) ?? message.latest.toPhone}${message.latest.deliveredAt ? " · levererat" : " · leverans okänd"}`
                : manuallyMarked ? "Markerat som skickat" : "";
              return (
                <div key={t.key} className="text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span aria-hidden="true" className={`h-4 w-4 shrink-0 rounded border flex items-center justify-center text-[10px] ${sent ? "bg-[#ff6300] border-[#ff6300] text-white" : "border-nordic-300"}`}>
                      {sent ? "✓" : ""}
                    </span>
                    <span className={sent ? "text-muted-foreground" : ""}>{t.label}</span>
                    <span className="sr-only">{sent ? "Skickat" : "Inte skickat"}</span>
                    <button
                      type="button"
                      aria-label={`${sent ? "Skicka igen" : "Skriv och skicka"} till ${recipient === "tenant" ? "hyresgäst" : "uthyrare"}`}
                      onClick={() => setMessageFor(recipient)}
                      disabled={pending}
                      className="text-[11px] px-2 py-0.5 rounded border border-orange-300 bg-orange-50 text-orange-800 hover:bg-orange-100 font-medium disabled:opacity-40"
                    >
                      {sent ? "Skicka igen" : "Skriv och skicka"}
                    </button>
                  </div>
                  <div className="ml-6 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    {status && <span role={message?.latest.status === "failed" ? "alert" : undefined}>{status}</span>}
                    {manuallyMarked && !message?.hasSent ? (
                      <button type="button" aria-label={`Ångra markering för ${recipient === "tenant" ? "hyresgäst" : "uthyrare"}`} className="underline hover:text-foreground" onClick={() => onToggle(kind, item, t.key)}>Ångra markering</button>
                    ) : !sent && !pending ? (
                      <button type="button" aria-label={`Markera skickat manuellt till ${recipient === "tenant" ? "hyresgäst" : "uthyrare"}`} className="underline hover:text-foreground" onClick={() => onToggle(kind, item, t.key)}>Markera skickat manuellt</button>
                    ) : null}
                  </div>
                </div>
              );
            }
            // Valpunkt: rubrik + två ömsesidigt uteslutande knappar (t.ex. skick med/utan foton).
            if (t.options) {
              const allKeys = t.options.map((o) => o.key);
              const done = isChecklistItemDone(t, item.checklist);
              return (
                <div key={t.key} className="text-sm">
                  <div className="flex items-center gap-2">
                    <span className={`h-4 w-4 shrink-0 rounded border flex items-center justify-center text-[10px] ${done ? "bg-[#ff6300] border-[#ff6300] text-white" : "border-nordic-300"}`}>
                      {done ? "✓" : ""}
                    </span>
                    <span className={done ? "line-through text-muted-foreground" : ""}>{t.label}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1 ml-6">
                    {t.options.map((o) => {
                      const active = item.checklist.includes(o.key);
                      return (
                        <button
                          key={o.key}
                          onClick={() => onChooseOption(kind, item, o.key, allKeys)}
                          className={`text-[11px] px-2 py-0.5 rounded-full border transition-colors ${
                            active
                              ? "bg-[#ff6300] text-white border-[#ff6300] font-medium"
                              : "bg-white text-nordic-700 border-input hover:bg-nordic-100"
                          }`}
                        >
                          {active ? "✓ " : ""}{o.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            }
            const checked = item.checklist.includes(t.key);
            return (
              <label key={t.key} className="flex items-center gap-2 text-sm cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(kind, item, t.key)}
                  className="h-4 w-4 rounded border-nordic-300 accent-[#ff6300]"
                />
                <span className={checked ? "line-through text-muted-foreground" : ""}>{t.label}</span>
              </label>
            );
          })}
          {kind === "out" && item.checklist.includes(LEGACY_MOVE_OUT_SMS_KEY)
            && (!effectiveChecklist.includes(MOVE_OUT_TENANT_MESSAGE_KEY) || !effectiveChecklist.includes(MOVE_OUT_LANDLORD_MESSAGE_KEY)) && (
            <p className="text-xs text-amber-800">Ett utflyttnings-sms var tidigare markerat manuellt. Kontrollera vilka mottagare som har fått det.</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 px-4 py-2.5 border-t bg-nordic-50/50 rounded-b-lg">
        <span className="text-[11px] text-muted-foreground">
          {checkedCount}/{template.length} klart
        </span>
        <button
          onClick={() => router.push(`/crm/company/${item.companyId}`)}
          className="ml-auto inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
        >
          Öppna uppdrag <ArrowRight className="h-3 w-3" />
        </button>
        <button
          onClick={() => onDone(kind, item)}
          disabled={!complete}
          title={complete ? "Klarmarkera" : "Bocka av hela checklistan först"}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border border-green-300 bg-green-50 text-green-800 hover:bg-green-100 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Check className="h-3.5 w-3.5" />
          {kind === "in" ? "Klarmarkera inflytt" : "Klarmarkera avflytt"}
        </button>
      </div>
      {messageFor && (
        <MoveOutSmsDialog
          requestId={item.requestId}
          companyName={item.companyName}
          address={item.smsAddress ?? null}
          date={item.date}
          contacts={item.contacts ?? []}
          requestContactId={item.requestContactId ?? null}
          owner={item.owner ?? null}
          recipient={messageFor}
          onOpenChange={(open) => { if (!open) setMessageFor(null); }}
          onQueued={onSmsQueued}
        />
      )}
    </div>
  );
}

function ReviewItem({ item, onToggle, onSent }: { item: MoveItem; onToggle: () => void; onSent: () => Promise<unknown> }) {
  const [dialog, setDialog] = useState<{ retryOf?: string } | null>(null);
  const { review } = item;
  const pending = review?.status === "queued" || review?.status === "sending";
  const sent = review?.status === "sent";
  const checked = sent || item.checklist.includes(MOVE_IN_REVIEW_KEY);
  const failed = review?.status === "failed" || review?.status === "uncertain";
  const status = sent ? (review.channel === "sms" ? t("moveInReview.smsSent") : t("moveInReview.sent"))
    : checked ? t("moveInReview.done")
    : review?.status === "queued" ? t("moveInReview.queued")
    : pending ? t("moveInReview.sending")
    : review?.status === "uncertain" ? t("moveInReview.uncertain")
    : failed ? t("moveInReview.failed") : null;
  const destination = review?.channel === "sms" ? formatPhoneSv(review.to) : review?.to;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={checked} disabled={pending || sent} onChange={onToggle}
            className="size-4 rounded border-nordic-300 accent-[#ff6300]" />
          <span className={checked ? "line-through text-muted-foreground" : ""}>{t("moveInReview.title")}</span>
        </label>
        {!checked && !pending && (
          <Button type="button" size="sm" variant="outline" onClick={() => {
            if (review?.status === "uncertain" && !window.confirm(t("moveInReview.confirmRetry"))) return;
            setDialog({ retryOf: review?.retryOf });
          }}>{failed ? t("moveInReview.retry") : t("moveInReview.preview")}</Button>
        )}
      </div>
      {status && <span role={failed && !checked ? "alert" : "status"} className="ml-6 break-words text-xs text-muted-foreground">
        {[status, (sent || pending) && destination].filter(Boolean).join(" · ")}
      </span>}
      {dialog && !checked && !pending && dialog.retryOf === review?.retryOf && (
        <MoveInReviewDialog requestId={item.requestId} companyName={item.companyName}
          retryOf={dialog.retryOf} onClose={() => setDialog(null)} onSent={onSent} />
      )}
    </div>
  );
}

// Optimistisk lokal patch av SWR-datan (uppdaterar rätt post i rätt lista).
function patchLocal(
  data: MoveData | undefined,
  kind: "in" | "out",
  requestId: string,
  fn: (item: MoveItem) => MoveItem,
): MoveData {
  const empty: MoveData = { moveIns: [], moveOuts: [] };
  const d = data ?? empty;
  const apply = (arr: MoveItem[]) => arr.map((it) => (it.requestId === requestId ? fn(it) : it));
  return kind === "in" ? { ...d, moveIns: apply(d.moveIns) } : { ...d, moveOuts: apply(d.moveOuts) };
}
