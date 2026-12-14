"use client";

import { Expand, Loader2, Minimize2, Plus, Trash2, Upload, UserRoundPlus } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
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
import { maxBytes, maxSigners, unfilledSections, type Contract, type Person } from "@/lib/crm/contracts/types";
import { crmErrorMessage, crmFetchJson } from "@/lib/crm/fetcher";
import { endpoint } from "./presentation";
import { TermsGuide } from "./TermsGuide";
import { TermFields } from "./TermFields";
import { documentText, parseBlock, parseText } from "./term-fields";

type Props = {
  draft?: Contract;
  copyFrom?: Pick<Contract, "title" | "content" | "language" | "party">;
  person?: Person;
  prefillParty?: Party;
  user?: { email?: string | null; name?: string | null };
  onClose: () => void;
  onSaved: (contract: Contract) => void;
};

const requiredLabel = "after:text-destructive after:content-['*']";
const emptyPerson = { name: "", email: "" };

export function DraftDialog({ draft, copyFrom, person, prefillParty, user, onClose, onSaved }: Props) {
  const [file, setFile] = useState<File>();
  const [title, setTitle] = useState(draft?.title ?? copyFrom?.title ?? "");
  const [blocks, setBlocks] = useState(() => parseText(draft?.content ?? copyFrom?.content ?? ""));
  const content = documentText(blocks);
  const [active, setActive] = useState(() => String(blocks.findIndex(b => b.fields.length)));
  const [party, setParty] = useState(draft?.party ?? copyFrom?.party ?? prefillParty);
  const editor = useRef<HTMLTextAreaElement>(null);
  const [textMode, setTextMode] = useState(!!content);
  const [expanded, setExpanded] = useState(false);
  const [people, setPeople] = useState<Person[]>(draft?.signers.map(({ name, email }) => ({ name, email })) ?? [person ?? emptyPerson]);
  const [language, setLanguage] = useState(draft?.language ?? copyFrom?.language ?? "sv");
  const [days, setDays] = useState(String(draft?.days ?? 14));
  const [custom, setCustom] = useState(!!draft?.subject);
  const [subject, setSubject] = useState(draft?.subject || undefined);
  const [body, setBody] = useState(draft?.body || undefined);
  const [message, setMessage] = useState(draft?.message ?? "");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const emails = people.map(p => p.email.trim().toLowerCase()).filter(Boolean);
  const duplicate = emails.length > new Set(emails).size;
  const savedPdf = draft && !draft.content ? draft.filename : null;
  const fileError = !textMode && file && (file.size === 0 || file.size > maxBytes || !/\.pdf$/i.test(file.name))
    ? "Välj en PDF som är högst 5 MB och inte tom." : "";
  const tooLong = textMode && content.length > 40_000;
  const unfinished = unfilledSections({
    title, content: textMode ? content : undefined, message: custom ? "" : message,
    subject: custom ? subject ?? defaultSubject(language, title) : undefined,
    body: custom ? body ?? message : undefined,
  });
  const looseMarker = textMode && /\[\[|\]\]/.test(content.replace(/\[\[[^\[\]\n]*\]\]/g, ""));
  const mismatch = textMode && blocks.some(({ template }) => template && (template.language !== language ||
    (party && template.term.party && template.term.party !== party)));
  const me = user?.email?.trim() ?? "";
  const blank = people.findIndex(p => !p.email.trim() && !p.name.trim());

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
    setPeople(people.map((p, i) => i === index ? { ...p, ...patch } : p));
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
    setBlocks([...previous, parseBlock(clause)]);
    setActive(String(previous.length));
    requestAnimationFrame(() => {
      const first = document.getElementById("term-" + previous.length + "-0");
      first?.focus({ preventScroll: true });
      first?.closest("section")?.scrollIntoView?.({ block: "start" });
    });
  }

  function locateClause(start: number) {
    editor.current?.focus();
    editor.current?.setSelectionRange(start, content.indexOf("\n", start));
    editor.current?.scrollIntoView?.({ block: "center" });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (duplicate || fileError || tooLong || saving) return;
    if (!textMode && !savedPdf && !file) { setError("Välj en PDF för avtalet."); return; }
    const form = new FormData(event.currentTarget);
    form.set("title", title.trim());
    form.set("signers", JSON.stringify(people.map(p => ({ name: p.name.trim(), email: p.email.trim() }))));
    form.set("language", language);
    if (party) form.set("party", party);
    if (textMode) form.set("content", content);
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

  return (
    <Dialog open onOpenChange={open => { if (!open) close(); }}>
      <DialogContent closeLabel="Stäng" className="max-h-[94dvh] w-[calc(100%-1rem)] max-w-3xl overflow-y-auto rounded-lg p-4 sm:p-6"
        onInteractOutside={event => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{draft ? "Redigera utkast" : copyFrom ? "Nytt avtal från kopia" : "Nytt avtal"}</DialogTitle>
          <DialogDescription>Fält med * krävs för att spara utkastet. Du granskar PDF och mejl före utskick.</DialogDescription>
        </DialogHeader>
        <form className="flex min-w-0 flex-col gap-5" onSubmit={save} onChange={() => setDirty(true)}>
          <FieldGroup className="gap-4">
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
                  className="absolute inset-0 h-full cursor-pointer opacity-0" aria-invalid={!!fileError}
                  onChange={event => {
                    const next = event.target.files?.[0];
                    setFile(next);
                    if (next && !title.trim()) setTitle(next.name.replace(/\.pdf$/i, "").replace(/_/g, " ").slice(0, 140));
                  }} />
              </FieldLabel>
              <FieldError>{fileError}</FieldError>
            </Field>}
            <Field>
              <FieldLabel className={requiredLabel} htmlFor="contract-title">Avtalets namn</FieldLabel>
              <Input id="contract-title" minLength={2} maxLength={140} required value={title}
                onChange={event => setTitle(event.target.value)} placeholder="Till exempel Hyresavtal, Storgatan 4" />
            </Field>
            {textMode && <Field>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FieldLabel className={requiredLabel} htmlFor="agreement-content">Avtalstext</FieldLabel>
                <Button type="button" size="sm" variant="outline" onClick={() => setExpanded(!expanded)}>
                  {expanded ? <><Minimize2 />Minska textytan</> : <><Expand />Utöka textytan</>}
                </Button>
              </div>
              {copyFrom && <Alert><AlertDescription>Granska namn, adresser, datum och belopp i kopian. Mottagare och mejl har nollställts.</AlertDescription></Alert>}
              <Textarea ref={editor} id="agreement-content" aria-describedby="content-hint" value={content}
                className={expanded ? "h-[60dvh] resize-y" : "h-60 resize-y"} required maxLength={40000}
                aria-invalid={tooLong} onChange={event => {
                  const parsed = parseText(event.target.value);
                  setBlocks(parsed);
                  setActive(String(parsed.findIndex(b => b.fields.length)));
                }} placeholder="Skriv eller klistra in avtalstexten här." />
              <FieldDescription id="content-hint">
                Avtalets namn blir rubrik i PDF-filen. Texten sparas som ren text med radbrytningar. {content.length.toLocaleString("sv-SE")} av 40 000 tecken.
              </FieldDescription>
              {looseMarker && <FieldError>Rätta ofullständiga markeringar med [[ eller ]] i avtalstexten före utskick.</FieldError>}
              {tooLong && <FieldError>Avtalstexten är för lång. Korta den till högst 40 000 tecken.</FieldError>}
            </Field>}
            {mismatch && <Alert><AlertDescription>Det finns villkor för en annan motpart eller på ett annat språk. Granska avtalstexten. Dina val ändrar bara nya förslag.</AlertDescription></Alert>}
            {textMode && <TermFields blocks={blocks} active={active} onActive={setActive}
              onChange={updated => { setDirty(true); setBlocks(updated); }} />}
            <TermsGuide onLocate={locateClause} language={language} party={party} content={textMode ? content : undefined}
              onParty={value => { setDirty(true); setParty(value); }} onAppend={appendClause} />
          </FieldGroup>
          <FieldSet className="min-w-0 gap-3">
            <FieldLegend>Vem ska signera?</FieldLegend>
            {person && <FieldDescription>Kontrollera namnet och adressen från CRM. Ändringar här gäller bara avtalet.</FieldDescription>}
            {people.map((person, i) => (
              <FieldGroup key={i} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_auto]">
                <Field>
                  <FieldLabel className={requiredLabel} htmlFor={"sign-name-" + i}>För- och efternamn {i + 1}</FieldLabel>
                  <Input id={"sign-name-" + i} autoComplete="off" minLength={2} maxLength={100} required
                    value={person.name} onChange={event => updatePerson(i, { name: event.target.value })} />
                </Field>
                <Field className="col-span-2 sm:col-span-1">
                  <FieldLabel className={requiredLabel} htmlFor={"sign-email-" + i}>E-post {i + 1}</FieldLabel>
                  <Input id={"sign-email-" + i} type="email" autoComplete="off" maxLength={254} required
                    value={person.email} onChange={event => updatePerson(i, { email: event.target.value })} />
                </Field>
                {people.length > 1 && <Button variant="ghost" type="button" size="icon" className="col-start-2 row-start-1 sm:col-start-3"
                  aria-label={"Ta bort mottagare " + (i + 1)} onClick={() => { setDirty(true); setPeople(people.filter((_, n) => n !== i)); }}>
                  <Trash2 />
                </Button>}
              </FieldGroup>
            ))}
            {duplicate && <FieldError>Varje person behöver en egen e-postadress.</FieldError>}
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" disabled={people.length >= maxSigners}
                onClick={() => { setDirty(true); setPeople([...people, emptyPerson]); }}><Plus />Lägg till mottagare</Button>
              {me && <Button type="button" size="sm" variant="outline" onClick={addMe}
                disabled={emails.includes(me.toLowerCase()) || (blank < 0 && people.length >= maxSigners)}>
                <UserRoundPlus />Lägg till mig
              </Button>}
            </div>
            <FieldDescription>Alla får samma PDF. Kontrollera att rätt pris och villkor visas för just den här parten. Skapa separata avtal för uthyrare och hyresgäst när villkoren skiljer sig.</FieldDescription>
          </FieldSet>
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
              <Input type="number" id="agreement-days" name="days" min={1} max={30} value={days}
                onChange={event => setDays(event.target.value)} required />
            </Field>
          </FieldGroup>
          <Field orientation="horizontal">
            <Checkbox id="custom-email" checked={custom} onCheckedChange={value => { setDirty(true); setCustom(value === true); }} />
            <FieldLabel htmlFor="custom-email">Redigera ämne och mejltext</FieldLabel>
          </Field>
          {custom ? <FieldGroup className="gap-4">
            <Field>
              <FieldLabel className={requiredLabel} htmlFor="custom-subject">Ämne</FieldLabel>
              <Input id="custom-subject" name="subject" required maxLength={180}
                value={subject ?? defaultSubject(language, title)} onChange={event => setSubject(event.target.value)} />
            </Field>
            <Field>
              <FieldLabel className={requiredLabel} htmlFor="custom-body">Mejltext</FieldLabel>
              <Textarea id="custom-body" name="body" required maxLength={3000} rows={7}
                value={body ?? [defaultBody(language, Number(days) || 14), message].filter(Boolean).join("\n\n")}
                onChange={event => setBody(event.target.value)} />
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
          {unfinished.length > 0 && <Alert role="status"><AlertDescription>
            <strong>Kvar före utskick</strong> · {unfinished.join(", ")}. Fyll i eller ta bort markeringarna. Du kan spara utkastet nu.
          </AlertDescription></Alert>}
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={close} disabled={saving}>Avbryt</Button>
            <Button type="submit" disabled={saving || tooLong || duplicate || !!fileError}>
              {saving && <Loader2 className="animate-spin" />}Spara utkast och granska
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
