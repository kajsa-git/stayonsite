"use client";

import { plusDaysStockholm } from "@/lib/crm/date";
import { t } from "@/data/crm-translations";
import { crmErrorMessage } from "@/lib/crm/fetcher";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { sv } from "date-fns/locale";
import { CalendarMinus } from "lucide-react";
import { useState } from "react";

interface Props {
  open: boolean;
  scope?: string;
  initialDate?: string | null;
  initialReason?: string | null;
  initialTime?: string | null;
  onClose: () => void;
  onClear?: () => Promise<void>;
  onSave: (date: string, reason: string, time: string) => Promise<void>;
}

// Snabbval för manuella återkomster — de automatiska flödena (webbförfrågan,
// skickat erbjudande) sätter sina skäl programmatiskt och går inte via modalen.
const REASON_SUGGESTIONS = [
  "Väntar svar på erbjudande",
  "Väntar besked från beställaren",
  "Ringa upp",
  "Kolla kommande behov",
];

export function FollowUpModal(props: Props) {
  return props.open ? <BookingForm {...props} /> : null;
}

export function ClearFollowUpButton({ disabled, onClick }: { disabled: boolean; onClick: () => void }) {
  return (
    <Button type="button" variant="ghost" className="min-h-11 text-red-700 hover:bg-red-50 hover:text-red-800"
      disabled={disabled} onClick={onClick}>
      <CalendarMinus data-icon="inline-start" />{t("crm.day.clear")}
    </Button>
  );
}

function BookingForm({ scope, initialDate, initialReason, initialTime, onClose, onClear, onSave }: Props) {
  const [date, setDate] = useState<Date | undefined>(() => new Date((initialDate || plusDaysStockholm(1)) + "T12:00:00"));
  const [reason, setReason] = useState(initialReason ?? "");
  const [time, setTime] = useState(initialTime || "08:00");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Skäl är obligatoriskt: en återkomst utan "varför" är bara ett datum —
  // kön ska säga vad som ska göras när dagen kommer.
  const save = date && reason.trim() ? () => onSave(format(date, "yyyy-MM-dd"), reason.trim(), time) : null;

  async function submit(action: (() => Promise<void>) | null) {
    if (!action || busy) return;
    setError("");
    setBusy(true);
    try {
      await action();
      onClose();
    } catch (e) {
      setError(crmErrorMessage(e));
    } finally { setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={(o) => !busy && !o && onClose()}>
      {/* max-h + scroll: kalender + skälfält ska funka på små mobilskärmar */}
      <DialogContent className="max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Återkomst — datum och skäl</DialogTitle>
          <DialogDescription>{scope ?? t("crm.day.plan")}</DialogDescription>
        </DialogHeader>
        {error && <p className="text-destructive" role="alert">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-11 flex-1" disabled={busy}
            onClick={() => setDate(new Date(plusDaysStockholm(1) + "T12:00:00"))}>{t("crm.day.nextDay")}</Button>
          {onClear && <ClearFollowUpButton disabled={busy} onClick={() => submit(onClear)} />}
        </div>
        <Calendar key={date?.getTime()} defaultMonth={date} mode="single" selected={date} onSelect={setDate} locale={sv} className="rounded-md border mx-auto" />
        <div className="space-y-1">
          <Label htmlFor="time">Klockslag</Label>
          <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-32" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="followup-reason">Skäl till återkomsten *</Label>
          <div className="flex flex-wrap gap-1.5">
            {REASON_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setReason(s)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  reason === s
                    ? "border-amber-400 bg-amber-100 text-amber-900"
                    : "border-input bg-white text-muted-foreground hover:bg-muted"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <Input
            id="followup-reason"
            value={reason} maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            placeholder="T.ex. 'Väntar besked om projektstart'"
            className="min-h-11"
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" disabled={busy} onClick={onClose}>Avbryt</Button>
          <Button onClick={() => submit(save)} disabled={!save || busy} title={!save ? "Välj datum och ange skäl" : undefined}>
            Spara återkomst
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
