"use client";

import { AlertCircle, Building2, CheckCircle2, Home, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldError, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { t } from "@/data/crm-translations";
import type { PrefillOption } from "@/lib/crm/contracts/prefill";
import type { Party } from "@/lib/crm/contracts/terms";
import { crmErrorMessage, crmFetchJson } from "@/lib/crm/fetcher";
import { cn } from "@/lib/utils";
import { endpoint } from "./presentation";
import { LeaseDatePicker } from "./LeaseDatePicker";
import { chooseHome, leaseChoices, leaseErrors, leaseKeys, leaseLabels, startLease, type Lease, type LeaseKey } from "./lease";

export async function lookup(party: Party, params: Record<string, string>, signal?: AbortSignal) {
  const url = endpoint + "?" + new URLSearchParams({ prefill: party, ...params });
  const result = await crmFetchJson<{ options: PrefillOption[] }>(url, { cache: "no-store", signal });
  return result.options.filter(row => row.party === party);
}

function SearchCRM({ party, homes, options, onPick }: {
  party: Party;
  homes?: boolean;
  options: PrefillOption[];
  onPick: (option: PrefillOption) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PrefillOption[]>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const q = query.trim();
  const label = homes ? "Sök bostad" : party === "landlord" ? "Sök uthyrare eller bostad" : "Sök företag eller kontakt";
  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const rows = await lookup(party, homes ? { properties: "1", q } : { q }, controller.signal);
        if (!controller.signal.aborted) setResults(rows);
      } catch (e) {
        if (!controller.signal.aborted) setError(crmErrorMessage(e));
      }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q, party, homes]);

  async function pick(row: PrefillOption) {
    if (loading) return;
    setError("");
    if (!row.planId || row.monthlyAmountMinor !== undefined) return onPick(row);
    setLoading(true);
    try {
      const { planId, contactId } = row;
      const refreshed = await lookup(party, contactId ? { planId, contactId } : { planId });
      const selected = refreshed.find(r => r.contactId === contactId && r.companyId === row.companyId &&
        r.propertyId === row.propertyId && r.planId === planId);
      if (!selected) throw new Error("Uthyrningen har ändrats. Välj den igen.");
      onPick(selected);
    } catch (e) {
      setError(crmErrorMessage(e));
    } finally { setLoading(false); }
  }

  const rows = q ? results : options;
  return <div className="flex min-w-0 flex-col gap-2">
    <div className="relative">
      <Search aria-hidden className="absolute left-3 top-3 size-4 text-muted-foreground" />
      <Input type="search" className="pl-9" aria-label={label} placeholder={label + " i CRM"} autoComplete="off"
        value={query} maxLength={100} disabled={loading}
        onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }}
        onChange={e => {
          const value = e.target.value;
          if (value.trim() !== q) {
            setError("");
            setResults(undefined);
          }
          setQuery(value);
        }} />
    </div>
    {error && <FieldError>{error}</FieldError>}
    {!error && q.length >= 2 && !results?.length && <p className="text-sm text-muted-foreground" role="status">
      {results ? "Ingen träff. Prova ett annat namn eller fyll i själv." : "Söker …"}
    </p>}
    {!!rows?.length && <div className="max-h-56 divide-y overflow-y-auto rounded-lg border">
      {rows.map((row, i) => <button key={i} type="button" disabled={loading} onClick={() => void pick(row)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted">
        {row.propertyId ? <Home className="size-4 shrink-0" /> : <Building2 className="size-4 shrink-0" />}
        <span className="min-w-0 [overflow-wrap:anywhere]">{row.label || row.person.email || "Uppgift saknas"}
          {row.person.email && <span className="block text-xs text-muted-foreground">{row.person.email}</span>}
        </span>
      </button>)}
    </div>}
  </div>;
}

function leaseHint(key: LeaseKey, value: string, landlord: boolean) {
  if (key === "duration") {
    if (value === "fixed") return "Förtida uppsägning kräver en skriftlig överenskommelse.";
    if (value === "project") return "Om arbetet avslutas eller stoppas kan hyresgästen säga upp skriftligen. Avtalet upphör vid månadsskiftet efter tre månader.";
    if (value === "open") return landlord
      ? "En månads uppsägningstid från nästa månadsskifte."
      : "Tre månaders uppsägningstid från nästa månadsskifte.";
  }
  if (key === "linen") {
    if (value === "included" && landlord) return "Två uppsättningar sängkläder per person.";
    if (value === "paid") return "600 kr exkl. moms per person.";
  }
}

function prefilledKeys(lease: Lease) {
  return leaseKeys(lease).filter(k => !["name", "identity", "hasDeposit", "deposit"].includes(k) && !!lease.answers[k]);
}

export function LeaseFields({ lease, options, onChange, onChoose, selecting, onManual, manual = [], markers = 0, showFields = true }: {
  showFields?: boolean;
  markers?: number;
  manual?: LeaseKey[];
  selecting: boolean;
  onManual: () => void;
  lease: Lease;
  options: PrefillOption[];
  onChange: (next: Lease) => void;
  onChoose: (next: Lease, homeOnly: boolean) => void;
}) {
  const { party, answers, source } = lease;
  const landlord = party === "landlord";
  const [search, setSearch] = useState<"person" | "home" | null>(source ? null : "person");
  const [prefilled] = useState(() => prefilledKeys(lease));
  const details = useRef<HTMLDetailsElement>(null);
  const keys = leaseKeys(lease).filter(k => !manual.includes(k));
  const missing = keys.filter(k => !answers[k]?.trim());
  const included = keys.filter(k => prefilled.includes(k));
  const errors = leaseErrors(lease, manual);
  const invalid = Object.keys(errors).length;
  const remaining = Math.max(missing.length, markers);
  const needsReview = included.some(key => errors[key] || missing.includes(key));
  const period = answers.start && !errors.start && !errors.end ? answers.start + (
    answers.duration === "open" ? " – tills vidare" : keys.includes("end") && answers.end ? " – " + answers.end : ""
  ) : "";
  useEffect(() => {
    if (needsReview && details.current) details.current.open = true;
  }, [needsReview, selecting, source, showFields]);
  const suggested = options.filter(o => !source || (o.planId && o.planId !== source.planId && o.contactId === source.contactId));
  function pick(row: PrefillOption, homeOnly: boolean) {
    const next = homeOnly ? chooseHome(lease, row) : startLease(party, row);
    onChoose(next, homeOnly);
  }
  function input(key: LeaseKey): React.ReactNode {
    const items = leaseChoices(key, landlord);
    const value = answers[key] ?? "";
    const id = "lease-" + key;
    const update = (v: string) => {
      const next = { ...answers, [key]: v };
      if (key === "hasDeposit" && v !== "yes") delete next.deposit;
      onChange({ ...lease, answers: next });
    };
    const kind = key === "invoice" ? "email" : key === "phone" ? "tel" : "text";
    const error = errors[key];
    const hint = leaseHint(key, value, landlord);
    const describedBy = error ? id + "-error" : hint ? id + "-hint" : undefined;
    if (key === "hasDeposit" && items) {
      return <FieldGroup key={key} className="grid min-w-0 grid-cols-2 items-start gap-3 sm:col-span-2">
        <FieldSet className="min-w-0 gap-0">
          <FieldLegend variant="label" id={id + "-label"} className="mb-1.5">{leaseLabels[key]}</FieldLegend>
          <ToggleGroup type="single" id={id} aria-labelledby={id + "-label"} value={value}
            className="h-11 rounded-md border bg-muted/50 p-1" onValueChange={v => { if (v) update(v); }}>
            {Object.entries(items).map(([v, label]) => (
              <ToggleGroupItem key={v} value={v} className="h-full min-w-0 flex-1 px-2 text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </FieldSet>
        {keys.includes("deposit") && input("deposit")}
      </FieldGroup>;
    }
    return <Field key={key} data-invalid={!!error}
      className={cn("min-w-0 gap-1.5", (key === "name" || key === "identity") && "justify-end", ["duration", "excluded", "address", "postal"].includes(key) && "sm:col-span-2")}>
      <FieldLabel htmlFor={id}>{leaseLabels[key]}</FieldLabel>
      {key === "start" || key === "end" ? (
        <LeaseDatePicker id={id} label={leaseLabels[key]} value={value} onChange={update} invalid={!!error}
          min={key === "end" ? answers.start : undefined} describedBy={describedBy}
          calendarLabel={t("crm.day.plan")} clearLabel={t("crm.lease.clearDate")} />
      ) : items ? <Select value={value} onValueChange={v => update(v === "clear" ? "" : v)}>
        <SelectTrigger id={id} aria-invalid={!!error} aria-describedby={describedBy}
          className="h-11 min-w-0 gap-2 text-left data-[placeholder]:text-muted-foreground aria-invalid:border-destructive [&>svg]:shrink-0">
          <SelectValue placeholder={t("crm.lease.choose")} />
        </SelectTrigger>
        <SelectContent align="start" collisionPadding={12}
          className="max-h-[var(--radix-select-content-available-height)] w-[var(--radix-select-trigger-width)]">
          <SelectGroup>
            {Object.entries(items).map(([v, label]) => <SelectItem key={v} value={v} className="min-h-10 cursor-pointer data-[state=checked]:font-medium">{label}</SelectItem>)}
            {value && <><SelectSeparator /><SelectItem value="clear" className="min-h-10 cursor-pointer text-muted-foreground">{t("crm.lease.clearChoice")}</SelectItem></>}
          </SelectGroup>
        </SelectContent>
      </Select> : <Input id={id} value={value} autoComplete="off" type={kind} maxLength={key === "excluded" ? 800 : 300}
        inputMode={key === "residents" ? "numeric" : key === "deposit" ? "decimal" : undefined}
        aria-invalid={!!error} aria-describedby={describedBy}
        onChange={e => update(e.target.value)}
        placeholder={key === "rent" && !landlord ? "Kundens pris och eventuell moms" : undefined} />}
      {error ? <FieldError id={id + "-error"}>{error}</FieldError>
        : hint && <FieldDescription id={id + "-hint"}>{hint}</FieldDescription>}
    </Field>;
  }
  return <div className="flex min-w-0 flex-col gap-4">
    <div className="flex min-w-0 flex-col gap-2 rounded-lg border bg-muted/30 p-3">
      {source && <div className="flex items-start justify-between gap-3">
        <dl className="grid min-w-0 flex-1 gap-2 text-sm [overflow-wrap:anywhere]">
          <div>
            <dt className="text-xs text-muted-foreground">{landlord ? t("crm.lease.owner") : t("crm.lease.tenant")}</dt>
            <dd className="font-medium">{manual.includes("name") ? t("crm.lease.direct") : answers.name?.trim() || t("crm.lease.noName")}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{t("crm.lease.home")}</dt>
            <dd className="font-medium">{manual.includes("address") ? t("crm.lease.direct") : answers.address?.trim() || t("crm.lease.noAddress")}</dd>
          </div>
        </dl>
        <Button type="button" size="sm" variant="outline" onClick={() => setSearch(search === "person" ? null : "person")}>
          {search === "person" ? "Stäng sökningen" : "Byt"}
        </Button>
      </div>}
      {!landlord && source?.planId && !selecting && <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm [overflow-wrap:anywhere]">
        {period && !manual.includes("duration") && <span>Hyrestid <strong>{period}</strong></span>}
        {answers.rent && !errors.rent && !manual.includes("rent") && <span>Månadshyra i SEK <strong>{answers.rent}</strong></span>}
      </div>}
      {search === "person" && <SearchCRM key="person" party={party} options={source ? [] : suggested} onPick={row => pick(row, false)} />}
      {!landlord && search !== "person" && <>
        {!source?.planId && !!suggested.length && <SearchCRM key="plans" party={party} homes options={suggested} onPick={row => pick(row, !row.planId)} />}
        {(source?.planId || !suggested.length) && (search === "home"
          ? <SearchCRM key="home" party={party} homes options={[]} onPick={row => pick(row, true)} />
          : <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => setSearch("home")}>
              <Home />{answers.address ? "Byt bostad" : "Hämta bostad från CRM"}
            </Button>)}
      </>}
      {!source && <Button type="button" variant="link" size="sm" className="self-start px-0"
        onClick={() => { onManual(); setSearch(search === "person" ? null : "person"); }}>
        {search === "person" ? "Fyll i själv" : "Sök motpart i CRM"}
      </Button>}
    </div>
    {!selecting && showFields && <>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">Uppgifter för avtalet</h3>
      <span className="text-sm text-muted-foreground" role="status">
        {remaining === 1 ? t("crm.draft.oneEmpty") : remaining > 1
          ? t("crm.draft.manyEmpty").replace("{count}", String(remaining)) : invalid === 0 && "Alla avtalsfält ifyllda"}
        {invalid > 0 && <span className="text-destructive">{remaining > 0 && " · "}{invalid} att rätta</span>}
      </span>
    </div>
    {!!manual.length && <FieldDescription>
      {t("crm.lease.direct")} · {manual.filter(k => leaseKeys(lease).includes(k)).map(key => leaseLabels[key]).join(", ")}
    </FieldDescription>}
    <FieldGroup className="grid min-w-0 gap-3 sm:grid-cols-2">{keys.filter(k => !prefilled.includes(k) && k !== "deposit").map(input)}</FieldGroup>
    {!!included.length && <details ref={details} className="min-w-0 rounded-lg border p-3">
      <summary className="cursor-pointer text-sm font-medium">
        {needsReview ? <AlertCircle aria-hidden className="mr-1 inline size-4 text-destructive" />
          : <CheckCircle2 aria-hidden className="mr-1 inline size-4" />}
        Förifyllt · kontrollera eller ändra ({included.length})
      </summary>
      <FieldGroup className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">{included.map(input)}</FieldGroup>
    </details>}
    </>}
  </div>;
}
