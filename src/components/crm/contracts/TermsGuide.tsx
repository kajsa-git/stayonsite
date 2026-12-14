"use client";

import { CheckCircle2, ChevronDown, FileText, Home, ListChecks, Plus, UserRound } from "lucide-react";
import { useId, useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { terms, type Party } from "@/lib/crm/contracts/terms";
import type { Language } from "@/lib/crm/contracts/types";
import { cn } from "@/lib/utils";
import { parseBlock, type TextBlock } from "./term-fields";

type Props = {
  party?: Party;
  language: Language;
  content?: string;
  onParty: (party: Party) => void;
  onAppend: (text: string) => void;
  onLocate: (index: number) => void;
};

const groups = [
  { id: "basics", label: "Grundvillkor" },
  { id: "home", label: "Bostaden" },
  { id: "extra", label: "Tillägg" },
];

export function ClausePreview({ block }: { block: TextBlock }) {
  const { source, fields, template } = block;
  return <p lang={template?.language} className="whitespace-pre-wrap break-words text-sm leading-6 [overflow-wrap:anywhere] first-line:font-semibold">
    {fields.map((field, i) => <span key={field.start}>
      {source.slice(fields[i - 1]?.end ?? 0, field.start)}
      <mark className={cn("rounded-sm px-0.5 text-foreground", field.value.trim() ? "bg-secondary" : "bg-accent/15")}>
        {field.value.trim() || source.slice(field.start + 2, field.end - 2) || field.label}
      </mark>
    </span>)}
    {source.slice(fields.at(-1)?.end ?? 0)}
  </p>;
}

export function TermsGuide({ party, language, content, onParty, onAppend, onLocate }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const pdf = content === undefined;
  const applicable = terms.filter(term => !term.party || term.party === party);
  const lang = language === "sv" ? "svenska" : "engelska";

  return (
    <section className="min-w-0 rounded-xl border bg-card text-sm">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-muted/50 focus-visible:outline-ring sm:p-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/5 text-primary"><ListChecks className="size-5" /></span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="font-semibold">{pdf ? "Villkor att kontrollera" : "Villkorsförslag"}</span>
            <span className="text-xs font-normal text-muted-foreground">Valfritt</span>
          </span>
          <span className="text-xs leading-5 text-muted-foreground sm:text-sm">{pdf
            ? "Jämför med din PDF. Den ändras inte här."
            : "Välj bara det som saknas i din avtalstext."}</span>
        </span>
        <ChevronDown className={cn("size-4 shrink-0", open && "rotate-180")} />
      </button>
      {open && <div id={id} className="flex min-w-0 flex-col gap-3 border-t p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">Vem gäller avtalet?</span>
          <ToggleGroup type="single" variant="outline" aria-label="Motpart" value={party ?? ""}
            className="flex-wrap justify-start" onValueChange={value => {
              if (value === "tenant" || value === "landlord") onParty(value);
            }}>
            <ToggleGroupItem value="landlord" className="gap-1.5"><Home className="size-4" />Uthyrare</ToggleGroupItem>
            <ToggleGroupItem value="tenant" className="gap-1.5"><UserRound className="size-4" />Kund (hyresgäst)</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <p className="text-sm text-muted-foreground">
          {!party && "Välj motpart för fler förslag. "}
          {pdf ? "Kontrollera själv att uppgifterna finns i filen." : "Öppna ett förslag och läs texten innan du lägger till det."}
          {" "}Förslagen visas på {lang}.
        </p>
        <Tabs defaultValue="basics" key={party} className="min-w-0">
          <TabsList className="grid h-auto w-full grid-cols-[1.25fr_1fr_0.85fr]">
            {groups.map(g => <TabsTrigger key={g.id} value={g.id} className="min-h-9 px-1 text-xs sm:text-sm">{g.label}</TabsTrigger>)}
          </TabsList>
          {groups.map(g => <TabsContent key={g.id} value={g.id}>
            <Accordion type="single" collapsible>
              {applicable.filter(t => t.group === g.id).map(term => {
                const clause = term[language];
                const heading = clause.split("\n")[0];
                const start = content === undefined ? -1 : ("\n" + content).indexOf("\n" + heading + "\n");
                const present = start >= 0;
                const tooLong = (content ? content.length + 2 : 0) + clause.length > 40_000;
                return <AccordionItem key={term.title} value={term.title} className="last:border-0">
                  <AccordionTrigger className="min-w-0 gap-2 py-3 text-left">
                    <span className="flex-1">{term.title}</span>
                    {!pdf && <span className="flex shrink-0 items-center gap-1 text-xs font-normal text-muted-foreground">
                      {present ? <><CheckCircle2 className="size-4" />Tillagt</> : term.labels.length + " fält"}
                    </span>}
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="flex flex-col gap-3">
                      <p className="text-sm leading-relaxed text-muted-foreground">{term.check}</p>
                      <div className="rounded-lg border bg-muted/30 p-3">
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                          <FileText className="size-4" />Textförslag på {lang}
                        </p>
                        <ClausePreview block={parseBlock(clause)} />
                      </div>
                      {!pdf && (present ?
                        <Button type="button" variant="outline" className="self-start" onClick={() => onLocate(start)}>Visa i avtalstexten</Button>
                        : <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0 flex-[1_1_13rem] text-sm text-muted-foreground">
                            {tooLong ? <FieldError>Texten skulle överstiga 40 000 tecken.</FieldError>
                              : "De " + term.labels.length + " markerade uppgifterna behöver fyllas i före utskick."}
                          </div>
                          <Button type="button" disabled={tooLong} onClick={() => {
                            setOpen(false);
                            onAppend(clause);
                          }}><Plus data-icon="inline-start" />Lägg till och fyll i</Button>
                        </div>)}
                    </div>
                  </AccordionContent>
                </AccordionItem>;
              })}
            </Accordion>
          </TabsContent>)}
        </Tabs>
      </div>}
    </section>
  );
}
