"use client";

import { format, parseISO } from "date-fns";
import { sv } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { isBillingDate } from "@/lib/crm/billing-calendar";

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  invalid: boolean;
  describedBy?: string;
  label: string;
  calendarLabel: string;
  clearLabel: string;
};

// DayPicker uses local calendar dates. Keep date-only values out of UTC.
function localDate(value?: string) {
  return value && isBillingDate(value) && !value.startsWith("0000") ? parseISO(value) : undefined;
}

export function LeaseDatePicker({ id, value, onChange, min, invalid, describedBy, label, calendarLabel, clearLabel }: Props) {
  const [open, setOpen] = useState(false);
  const selected = localDate(value);
  const earliest = localDate(min);
  const triggerLabel = calendarLabel + " · " + label.toLocaleLowerCase("sv");
  const monthLabel = (month?: Date) => month ? format(month, "MMMM yyyy", { locale: sv }) : calendarLabel;

  function choose(date?: Date) {
    onChange(date ? format(date, "yyyy-MM-dd") : "");
    setOpen(false);
  }

  return <FieldGroup className="min-w-0 flex-row gap-1">
    <Input id={id} type="date" lang="sv" autoComplete="off" value={value} min={earliest ? min : undefined}
      aria-invalid={invalid} aria-describedby={describedBy} aria-keyshortcuts="Alt+ArrowDown"
      className="min-w-0 flex-1 appearance-none px-2 aria-invalid:border-destructive [&::-webkit-calendar-picker-indicator]:hidden"
      onChange={event => onChange(event.target.value)}
      onKeyDown={event => {
        if (event.altKey && event.key === "ArrowDown") {
          event.preventDefault();
          setOpen(true);
        }
      }} />
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="icon" className="size-11 shrink-0"
          aria-label={triggerLabel} title={triggerLabel}>
          <CalendarDays data-icon="inline-start" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" collisionPadding={8} aria-label={triggerLabel}
        className="max-h-[var(--radix-popover-content-available-height)] w-auto max-w-[calc(100vw-1rem)] overflow-y-auto p-0"
        onOpenAutoFocus={event => event.preventDefault()}>
        <Calendar mode="single" locale={sv} weekStartsOn={1} required initialFocus
          classNames={{ cell: "relative size-9 p-0 text-center text-sm" }}
          selected={selected} defaultMonth={selected ?? earliest} fromDate={earliest} onSelect={choose}
          labels={{ labelPrevious: monthLabel, labelNext: monthLabel }} />
        {value && <div className="border-t p-1">
          <Button type="button" variant="ghost" className="w-full" onClick={() => choose()}>{clearLabel}</Button>
        </div>}
      </PopoverContent>
    </Popover>
  </FieldGroup>;
}
