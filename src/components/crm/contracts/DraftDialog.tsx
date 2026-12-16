"use client";

import { Expand, Loader2, Minimize2, Plus, Trash2, Upload, UserRoundPlus } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { agreementTitleStyle } from "@/components/signera/AgreementPaper";
import { t } from "@/data/crm-translations";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { defaultBody, defaultSubject } from "@/lib/crm/contracts/mail-text";
import type { Party } from "@/lib/crm/contracts/terms";
import { maxBytes, maxSigners, unfilledSections, type Contract, type FormatSpan, type Person } from "@/lib/crm/contracts/types";
import { crmErrorMessage, crmFetchJson } from "@/lib/crm/fetcher";
import { cn } from "@/lib/utils";
import { endpoint } from "./presentation";
import { TermsGuide } from "./TermsGuide";
import { TermFields } from "./TermFields";
import { documentText, parseBlock, parseText, termErrors } from "./term-fields";
import { AgreementEditor, type EditorHandle } from "./AgreementEditor";
import { adjustFormat, clauseHeadings } from "./rich-text";
import { LeaseFields } from "./LeaseFields";
import { leaseErrors, leaseTitle, startLease, type Lease, type LeaseStart } from "./lease";
import { createLeaseDocument, editLeaseDocument, manualFields, updateLeaseFields } from "./lease-document";

type Props = {
  leaseStart?: LeaseStart;
  draft?: Contract;
  copyFrom?: Pick<Contract, "title" | "content" | "format" | "language" | "party">;
  person?: Person;
  prefillParty?: Party;
  user?: { email?: string | null; name?: string | null };
  onClose: () => void;
  onSaved: (contract: Contract) => void;
};

const requiredLabel = "after:text-destructive after:content-['*']";
const emptyPerson = { name: "", email: "" };
const emailAddress = z.string().trim().email().max(254);
const cleanLabel = (value: string, limit: number) => value.trim().length >= 2 && value.trim().length <= limit &&
  !/[\p{Cc}\p{Cf}\p{Cs}]/u.test(value.trim());

function showField(id: string) {
  requestAnimationFrame(() => {
    const field = document.getElementById(id);
    if (!field) return;
    const group = field.closest("details");
    if (group) group.open = true;
    field.focus({ preventScroll: true });
    field.scrollIntoView?.({ block: "center" });
  });
}

export function DraftDialog({ draft, copyFrom, person, prefillParty, leaseStart, user, onClose, onSaved }: Props) {
  const [leaseDoc, setLeaseDoc] = useState(() => {
    if (!leaseStart) return;
    const { party, options } = leaseStart;
    // Only the explicit contact can be chosen automatically. A plan or a second
    // home requires a deliberate selection even when the recipient is the same.
    const single = options.length === 1 ? options[0] : undefined;
    const contact = options.filter(o => !o.planId && o.contactId);
    const lease = startLease(party, single ?? (contact.length === 1 ? contact[0] : undefined));
    return createLeaseDocument(leaseStart.template, lease, lease.source?.person ?? person ?? emptyPerson);
  });
  const lease = leaseDoc?.lease;
  const manual = manualFields(leaseDoc?.manual ?? []);
  const [edition, setEdition] = useState(0);
  const [selecting, setSelecting] = useState(!!lease && !lease.source);
  const split = !!lease && !selecting;
  const [file, setFile] = useState<File>();
  const [customTitle, setTitle] = useState(draft?.title ?? copyFrom?.title);
  const title = customTitle ?? (lease ? leaseTitle(lease) : "");
  const [blocks, setBlocks] = useState(() => parseText(draft?.content ?? copyFrom?.content ?? ""));
  const [people, setPeople] = useState<Person[]>(draft?.signers.map(({ name, email }) => ({ name, email })) ??
    [lease?.source?.person ?? person ?? emptyPerson]);
  const content = leaseDoc?.text ?? documentText(blocks);
  const [storedFormat, setFormat] = useState<FormatSpan[]>(draft?.format ?? copyFrom?.format ?? []);
  const format = leaseDoc?.format ?? storedFormat;
  const [active, setActive] = useState(() => String(blocks.findIndex(b => b.fields.length)));
  const [party, setParty] = useState(draft?.party ?? copyFrom?.party ?? leaseStart?.party ?? prefillParty);
  const editor = useRef<EditorHandle>(null);
  const [textMode, setTextMode] = useState(!!content);
  const [expanded, setExpanded] = useState(false);
  const [language, setLanguage] = useState(draft?.language ?? copyFrom?.language ?? "sv");
  const [days, setDays] = useState(String(draft?.days ?? 14));
  const [custom, setCustom] = useState(!!draft?.subject);
  const [subject, setSubject] = useState(draft?.subject || undefined);
  const [body, setBody] = useState(draft?.body || undefined);
  const [message, setMessage] = useState(draft?.message ?? "");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const emails = people.map(p => p.email.trim().toLowerCase()).filter(Boolean);
  const duplicate = emails.length > new Set(emails).size;
  const savedPdf = draft && !draft.content ? draft.filename : null;
  const fileError = !textMode && file && (file.size === 0 || file.size > maxBytes || !/\.pdf$/i.test(file.name))
    ? "Välj en PDF som är högst 5 MB och inte tom." : "";
  const tooLong = textMode && content.length > 40_000;
  const mailSubject = subject ?? defaultSubject(language, title);
  const mailBody = body ?? [defaultBody(language, Number(days) || 14), message].filter(Boolean).join("\n\n");
  const issues: Record<string, string> = {};
  const leaseIssues = lease ? leaseErrors(lease, manual) : {};
  for (const [key, why] of Object.entries(leaseIssues)) if (why) issues["lease-" + key] = why;
  if (!cleanLabel(title, 140)) issues["contract-title"] = "Ange ett avtalsnamn med 2–140 tecken.";
  if (textMode) {
    if (!content.trim()) issues["agreement-content"] = "Skriv eller klistra in avtalstexten.";
    if (tooLong) issues["agreement-content"] = "Avtalstexten är för lång. Korta den till högst 40 000 tecken.";
    if (format.length > 1000) issues["agreement-content"] = "För många formateringar. Förenkla texten eller klistra in som vanlig text.";
    if (!lease) Object.assign(issues, termErrors(blocks));
  } else if (fileError || (!savedPdf && !file)) issues["agreement-file"] = fileError || "Välj en PDF för avtalet.";
  people.forEach((p, i) => {
    if (!cleanLabel(p.name, 100) || !/\p{L}/u.test(p.name)) issues["sign-name-" + i] = "Ange mottagarens namn med 2–100 tecken.";
    if (!emailAddress.safeParse(p.email).success) issues["sign-email-" + i] = "Ange en giltig e-postadress, till exempel namn@foretag.se.";
    else if (people.slice(0, i).some(other => other.email.trim().toLowerCase() === p.email.trim().toLowerCase())) {
      issues["sign-email-" + i] = "Varje person behöver en egen e-postadress.";
    }
  });
  if (!/^(?:[1-9]|[12]\d|30)$/.test(days)) issues["agreement-days"] = "Ange ett heltal mellan 1 och 30.";
  if (custom) {
    if (!mailSubject.trim() || mailSubject.length > 180) issues["custom-subject"] = "Skriv ett ämne med högst 180 tecken.";
    if (!mailBody.trim() || mailBody.length > 3000) issues["custom-body"] = "Skriv en mejltext med högst 3 000 tecken.";
  }
  function issue(id: string) {
    const immediate = (id === "agreement-file" && fileError) ||
      (id === "agreement-content" && (tooLong || format.length > 1000)) ||
      (id.startsWith("sign-email-") && duplicate);
    return submitted || touched.has(id) || immediate ? issues[id] : undefined;
  }
  function validation(id: string) {
    return { "aria-invalid": !!issue(id), "aria-describedby": issue(id) ? id + "-error" : undefined };
  }
  function feedback(id: string) {
    return issue(id) && <FieldError id={id + "-error"}>{issue(id)}</FieldError>;
  }
  const unfinished = unfilledSections({
    title, content: textMode ? content : undefined, message: custom ? "" : message,
    subject: custom ? subject ?? defaultSubject(language, title) : undefined,
    body: custom ? body ?? message : undefined,
  });
  const looseMarker = textMode && /\[\[|\]\]/.test(content.replace(/\[\[[^\[\]\n]*\]\]/g, ""));
  const mismatch = textMode && blocks.some(({ template }) => template && (template.language !== language ||
    (party && template.term.party && template.term.party !== party)));
  const me = user?.email?.trim() ?? "";
  // In a template the first address also identifies the other contracting party.
  const blank = people.findIndex((p, i) => (!lease || i !== 0) && !p.email.trim() && !p.name.trim());

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function close() {
    if (!saving && (!dirty || window.confirm("Stäng utan att spara ändringarna?"))) onClose();
  }

  function updatePerson(index: number, patch: Partial<Person>) {
    if (leaseDoc && index === 0 && patch.email !== undefined) {
      setLeaseDoc(updateLeaseFields(leaseDoc, leaseDoc.lease, { ...people[0], ...patch }));
    }
    setPeople(people.map((p, i) => i === index ? { ...p, ...patch } : p));
  }

  function choose(next: Lease, homeOnly: boolean) {
    if (!leaseStart) return false;
    if (dirty && !window.confirm((homeOnly
      ? "Byta bostad och nollställa hyrestid, belopp och bostadsvillkor?"
      : "Byta till den här CRM-posten? Det ersätter uppgifterna, mottagarna och mejltexten i utkastet.") + " " + t("crm.lease.reset"))) return false;
    setLeaseDoc(createLeaseDocument(leaseStart.template, next, homeOnly ? people[0] : next.source?.person ?? emptyPerson));
    // Discard the previous counterparty's editor undo history as well.
    setEdition(n => n + 1);
    setSelecting(false);
    setSubmitted(false);
    setTouched(new Set());
    setTitle(undefined);
    setError("");
    if (!homeOnly) {
      setPeople([next.source?.person ?? emptyPerson]);
      setMessage("");
      setCustom(false);
      setSubject(undefined);
      setBody(undefined);
    }
    return true;
  }

  function editText(text: string, nextFormat: FormatSpan[]) {
    setDirty(true);
    if (leaseDoc) {
      setLeaseDoc(editLeaseDocument(leaseDoc, text, nextFormat));
      return;
    }
    const parsed = parseText(text);
    setFormat(nextFormat);
    setBlocks(parsed);
    setActive(String(parsed.findIndex(b => b.fields.length)));
  }

  function addMe() {
    setDirty(true);
    const own = { name: user?.name ?? "", email: me };
    if (blank >= 0) updatePerson(blank, own);
    else setPeople([...people, own]);
  }

  function appendClause(clause: string) {
    setDirty(true);
    const previous = content ? blocks : [];
    const start = content ? content.length + 2 : 0;
    setFormat([...format, ...clauseHeadings(clause).map(s => ({ ...s, from: s.from + start, to: s.to + start }))]);
    setBlocks([...previous, parseBlock(clause)]);
    setActive(String(previous.length));
    requestAnimationFrame(() => {
      const first = document.getElementById("term-" + previous.length + "-0");
      first?.focus({ preventScroll: true });
      first?.closest("section")?.scrollIntoView?.({ block: "start" });
    });
  }

  function locateClause(start: number) {
    editor.current?.focus(start);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || selecting) return;
    setSubmitted(true);
    const invalid = Object.keys(issues)[0];
    if (invalid) {
      if (invalid.startsWith("term-")) setActive(invalid.split("-")[1]);
      showField(invalid);
      return;
    }
    const form = new FormData(event.currentTarget);
    form.set("title", title.trim());
    form.set("signers", JSON.stringify(people.map(p => ({ name: p.name.trim(), email: p.email.trim() }))));
    form.set("language", language);
    if (party) form.set("party", party);
    if (textMode) {
      const current = leaseDoc && updateLeaseFields(leaseDoc, leaseDoc.lease);
      form.set("content", current?.text ?? content);
      form.set("format", JSON.stringify(current?.format ?? format));
    }
    else if (file) form.set("file", file);
    if (draft) {
      form.set("id", draft.id);
      form.set("revision", String(draft.revision));
    }
    setSaving(true);
    setError("");
    try {
      const result = await crmFetchJson<{ contract: Contract }>(endpoint, { method: draft ? "PUT" : "POST", body: form });
      onSaved(result.contract);
    } catch (e) {
      setError(crmErrorMessage(e));
      setSaving(false);
    }
  }

  const titleField = (
    <Field className="min-w-0 gap-1.5" data-invalid={!!issue("contract-title")}>
      <FieldLabel className={requiredLabel} htmlFor="contract-title">Avtalets namn</FieldLabel>
      <Input id="contract-title" minLength={2} maxLength={140} required value={title} {...validation("contract-title")}
        onChange={event => setTitle(event.target.value)} placeholder="Till exempel Hyresavtal, Storgatan 4" />
      {feedback("contract-title")}
    </Field>
  );
  const documentHeading = (
    <Field data-invalid={!!issue("contract-title")}>
      <FieldLabel className="sr-only" htmlFor="contract-title">Avtalets namn</FieldLabel>
      <div className={cn(agreementTitleStyle, "relative grid min-w-0")}>
        <span className="invisible whitespace-pre-wrap [overflow-wrap:anywhere]" aria-hidden>{title || "Avtalets namn"}</span>
        <Textarea id="contract-title" rows={1} required minLength={2} maxLength={140} value={title}
          className="absolute inset-0 h-full min-h-0 resize-none overflow-hidden border-0 p-0 [font:inherit] [overflow-wrap:anywhere] md:[font:inherit]"
          placeholder="Avtalets namn" {...validation("contract-title")}
          onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
          onChange={event => setTitle(event.target.value.replace(/[\r\n]+/g, " "))} />
      </div>
      {feedback("contract-title")}
    </Field>
  );
  const textEditor = (
    <Field className={cn("min-w-0", split && "min-h-0 flex-1 gap-2")} data-invalid={!!issue("agreement-content")}>
      <div className={split ? "sr-only" : "flex flex-wrap items-center justify-between gap-2"}>
        <FieldLabel className={requiredLabel} htmlFor="agreement-content">Avtalstext</FieldLabel>
        {!split && <Button type="button" size="sm" variant="outline" onClick={() => setExpanded(!expanded)}>
          {expanded ? <><Minimize2 />Minska textytan</> : <><Expand />Utöka textytan</>}
        </Button>}
      </div>
      {copyFrom && <Alert><AlertDescription>Granska namn, adresser, datum och belopp i kopian. Mottagare och mejl har nollställts.</AlertDescription></Alert>}
      <AgreementEditor key={edition} header={documentHeading} ref={editor} text={content} format={format} expanded={expanded} fill={split}
        invalid={!!issue("agreement-content")} onChange={editText} />
      <FieldDescription id="content-hint">
        {split ? t("crm.lease.hint") : "Mottagaren läser och signerar på webben."} {content.length.toLocaleString("sv-SE")} av 40 000 tecken.
      </FieldDescription>
      {looseMarker && <FieldError>Rätta ofullständiga markeringar med [[ eller ]] i avtalstexten före utskick.</FieldError>}
      <FieldError id="content-error">{issue("agreement-content")}</FieldError>
    </Field>
  );

  return (
    <Dialog open onOpenChange={open => { if (!open) close(); }}>
      <DialogContent closeLabel="Stäng" className={cn("max-h-[94dvh] w-[calc(100%-1rem)] rounded-lg",
        split ? "h-[94dvh] max-w-[94rem] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:w-[calc(100%-3rem)]"
          : "max-w-5xl overflow-y-auto p-4 sm:p-6")}
        onInteractOutside={event => event.preventDefault()}>
        <DialogHeader className={cn("pr-6", split && "border-b py-4 pl-4 pr-10 sm:pl-6")}>
          <DialogTitle>{lease ? lease.party === "landlord" ? "Avtal med uthyrare" : "Avtal med hyresgäst"
            : draft ? "Redigera utkast" : copyFrom ? "Nytt avtal från kopia" : "Nytt avtal"}</DialogTitle>
          <DialogDescription>{selecting ? "Välj i CRM så fylls standardmallen i."
            : "Fält med * krävs för att spara utkastet. Inget skickas när du sparar."}</DialogDescription>
        </DialogHeader>
        <form noValidate className={cn("flex min-h-0 min-w-0 flex-col", !split && "gap-5")} onSubmit={save} onBlur={event => {
          const id = event.target.id;
          if (id === "agreement-content" && leaseDoc) {
            setLeaseDoc(updateLeaseFields(leaseDoc, leaseDoc.lease));
          }
          if (id && !touched.has(id)) setTouched(prev => new Set(prev).add(id));
        }} onChange={event => {
          if (!(event.target instanceof HTMLInputElement && event.target.type === "search")) setDirty(true);
        }}>
          <div className={split
            ? "min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[minmax(25rem,38%)_minmax(0,1fr)] lg:grid-rows-1 lg:overflow-hidden"
            : "contents"}>
          <div className={split ? "flex min-w-0 flex-col gap-5 p-4 sm:p-6 lg:overflow-y-auto lg:border-r" : "contents"}
            onFocus={event => {
              const id = event.target.closest("[id^='lease-'], #sign-email-0")?.id;
              if (!leaseDoc || !id) return;
              const range = leaseDoc.ranges.find(({ key }) => id === "sign-email-0"
                ? key === "email" : manualFields([key]).some(field => id === "lease-" + field));
              if (range) editor.current?.reveal(range.from);
            }}>
          {leaseDoc && leaseStart && <LeaseFields lease={leaseDoc.lease} options={leaseStart.options} manual={manual}
            markers={content.match(/\[\[[^\[\]\n]*\]\]/g)?.length || Number(looseMarker)}
            onChange={next => {
              setDirty(true);
              setLeaseDoc(updateLeaseFields(leaseDoc, next));
            }}
            selecting={selecting} onManual={() => setSelecting(false)} onChoose={choose} />}
          {!selecting && <>
          {lease?.party === "landlord" && <p className="text-sm text-muted-foreground">
            Inflyttningschecklistan som nämns i mallen behöver du skicka separat.
          </p>}
          {!lease && <FieldGroup className="gap-4">
            <ToggleGroup type="single" variant="outline" aria-label="Dokumenttyp" className="flex-wrap justify-start"
              value={textMode ? "text" : "pdf"} onValueChange={value => {
                if (!value) return;
                setTextMode(value === "text");
                setError("");
              }}>
              <ToggleGroupItem value="pdf">Ladda upp PDF</ToggleGroupItem>
              <ToggleGroupItem value="text">Skriv eller klistra in</ToggleGroupItem>
            </ToggleGroup>
            {!textMode && <Field data-invalid={!!fileError}>
              <FieldLabel htmlFor="agreement-file"
                className="relative flex cursor-pointer flex-wrap items-center justify-center rounded-lg border border-dashed bg-muted p-4 text-center focus-within:ring-2 focus-within:ring-ring">
                <Upload className="size-5 shrink-0" />
                <span className="min-w-0 break-all">{file?.name ?? savedPdf ?? "Välj eller dra hit en PDF *"}</span>
                <span className="text-xs text-muted-foreground">{file || savedPdf ? "Byt PDF" : "Högst 5 MB"}</span>
                <Input id="agreement-file" type="file" accept=".pdf,application/pdf" aria-label="Avtal som PDF" required={!savedPdf && !file}
                  className="absolute inset-0 h-full cursor-pointer opacity-0" {...validation("agreement-file")}
                  onChange={event => {
                    const next = event.target.files?.[0];
                    setFile(next);
                    if (next && !title.trim()) setTitle(next.name.replace(/\.pdf$/i, "").replace(/_/g, " ").slice(0, 140));
                  }} />
              </FieldLabel>
              {feedback("agreement-file")}
            </Field>}
            {textMode ? textEditor : titleField}
            {mismatch && <Alert><AlertDescription>Det finns villkor för en annan motpart eller på ett annat språk. Granska avtalstexten. Dina val ändrar bara nya förslag.</AlertDescription></Alert>}
            {textMode && <TermFields blocks={blocks} active={active} onActive={setActive}
              onChange={updated => {
                setDirty(true);
                setFormat(adjustFormat(content, documentText(updated), format));
                setBlocks(updated);
              }} />}
            <TermsGuide onLocate={locateClause} language={language} party={party} content={textMode ? content : undefined}
              onParty={value => { setDirty(true); setParty(value); }} onAppend={appendClause} />
          </FieldGroup>}
          <FieldSet className="min-w-0 gap-3">
            <FieldLegend>Vem ska signera?</FieldLegend>
            {leaseDoc?.manual.includes("email") && <Alert><AlertDescription>{t("crm.lease.emailEdited")}</AlertDescription></Alert>}
            {person && <FieldDescription>Kontrollera namnet och adressen från CRM. Ändringar här gäller bara avtalet.</FieldDescription>}
            {people.map((person, i) => (
              <FieldGroup key={i} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_auto]">
                <Field>
                  <FieldLabel className={requiredLabel} htmlFor={"sign-name-" + i}>För- och efternamn {i + 1}</FieldLabel>
                  <Input id={"sign-name-" + i} autoComplete="off" minLength={2} maxLength={100} required {...validation("sign-name-" + i)}
                    value={person.name} onChange={event => updatePerson(i, { name: event.target.value })} />
                  {feedback("sign-name-" + i)}
                </Field>
                <Field className="col-span-2 sm:col-span-1">
                  <FieldLabel className={requiredLabel} htmlFor={"sign-email-" + i}>E-post {i + 1}</FieldLabel>
                  <Input id={"sign-email-" + i} type="email" autoComplete="off" maxLength={254} required {...validation("sign-email-" + i)}
                    value={person.email} onChange={event => updatePerson(i, { email: event.target.value })} />
                  {feedback("sign-email-" + i)}
                </Field>
                {people.length > 1 && (!lease || i !== 0) && <Button variant="ghost" type="button" size="icon" className="col-start-2 row-start-1 sm:col-start-3"
                  aria-label={"Ta bort mottagare " + (i + 1)} onClick={() => { setDirty(true); setPeople(people.filter((_, n) => n !== i)); }}>
                  <Trash2 />
                </Button>}
              </FieldGroup>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" disabled={people.length >= maxSigners}
                onClick={() => { setDirty(true); setPeople([...people, emptyPerson]); }}><Plus />Lägg till mottagare</Button>
              {me && <Button type="button" size="sm" variant="outline" onClick={addMe}
                disabled={emails.includes(me.toLowerCase()) || (blank < 0 && people.length >= maxSigners)}>
                <UserRoundPlus />Lägg till mig
              </Button>}
            </div>
            <FieldDescription>Varje person får en egen länk till samma avtal. Håll uthyrarens och hyresgästens priser i separata avtal.</FieldDescription>
          </FieldSet>
          <details open={lease ? undefined : true} className={lease ? "rounded-lg border p-3" : "contents"}>
          <summary className={lease ? "cursor-pointer text-sm font-medium" : "hidden"}>Mejl och signering · {language === "sv" ? "svenska" : "engelska"} · {days} dagar</summary>
          <div className={lease ? "mt-3 flex flex-col gap-4" : "contents"}>
          {lease && <p className="text-sm text-muted-foreground">Avtalstexten är på svenska. Språkvalet gäller mejlet och signeringssidan.</p>}
          <FieldGroup className="flex-row flex-wrap items-start gap-4">
            <Field className="w-auto">
              <FieldLabel htmlFor="agreement-language">Mejl och signeringssida</FieldLabel>
              <ToggleGroup type="single" variant="outline" id="agreement-language" aria-label="Mejl och signeringssida"
                value={language} onValueChange={value => { if (value === "sv" || value === "en") { setDirty(true); setLanguage(value); } }}>
                <ToggleGroupItem value="sv">Svenska</ToggleGroupItem>
                <ToggleGroupItem value="en">Engelska</ToggleGroupItem>
              </ToggleGroup>
            </Field>
            <Field className="w-auto">
              <FieldLabel className={requiredLabel} htmlFor="agreement-days">Dagar att signera (1–30)</FieldLabel>
              <Input type="number" id="agreement-days" name="days" min={1} max={30} value={days} {...validation("agreement-days")}
                onChange={event => setDays(event.target.value)} required />
              {feedback("agreement-days")}
            </Field>
          </FieldGroup>
          <Field orientation="horizontal">
            <Checkbox id="custom-email" checked={custom} onCheckedChange={value => { setDirty(true); setCustom(value === true); }} />
            <FieldLabel htmlFor="custom-email">Redigera ämne och mejltext</FieldLabel>
          </Field>
          {custom ? <FieldGroup className="gap-4">
            <Field>
              <FieldLabel className={requiredLabel} htmlFor="custom-subject">Ämne</FieldLabel>
              <Input id="custom-subject" name="subject" required maxLength={180} {...validation("custom-subject")}
                value={mailSubject} onChange={event => setSubject(event.target.value)} />
              {feedback("custom-subject")}
            </Field>
            <Field>
              <FieldLabel className={requiredLabel} htmlFor="custom-body">Mejltext</FieldLabel>
              <Textarea id="custom-body" name="body" required maxLength={3000} rows={7} {...validation("custom-body")}
                value={mailBody}
                onChange={event => setBody(event.target.value)} />
              {feedback("custom-body")}
              <FieldDescription>
                [förnamn] ersätts med mottagarens förnamn. Länk och säkerhetsinformation läggs till automatiskt.
                Kontrollera språk och antal dagar om du ändrar dem.
              </FieldDescription>
            </Field>
          </FieldGroup> : <Field>
            <FieldLabel htmlFor="contract-msg">Personligt meddelande till alla (valfritt)</FieldLabel>
            <Textarea id="contract-msg" name="message" rows={3} maxLength={1500} value={message} onChange={e => setMessage(e.target.value)}
              placeholder="Lägg till några rader i inbjudan" />
          </Field>}
          </div>
          </details>
          {!lease && unfinished.length > 0 && <Alert role="status"><AlertDescription>
            <strong>Kvar före utskick</strong> · {unfinished.join(", ")}. Fyll i eller ta bort markeringarna. Du kan spara utkastet nu.
          </AlertDescription></Alert>}
          </>}
          </div>
          {split && <FieldGroup className="min-h-0 min-w-0 gap-4 border-t bg-muted/50 px-3 py-3 sm:px-4 lg:border-t-0">
            {textEditor}
          </FieldGroup>}
          </div>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <DialogFooter className={cn("gap-2", split && "flex-row flex-wrap justify-end gap-1 border-t px-2 py-3 sm:gap-2 sm:px-6")}>
            <Button type="button" variant="outline" onClick={close} disabled={saving}>Avbryt</Button>
            {!selecting && <Button type="submit" disabled={saving || tooLong || duplicate || !!fileError}>
              {saving && <Loader2 className="animate-spin" />}Spara utkast och granska
            </Button>}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
