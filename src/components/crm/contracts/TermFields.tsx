"use client";

import { useState } from "react";
import { t } from "@/data/crm-translations";
import { DraftConfirmation, type Confirmation } from "./DraftConfirmation";
import { CheckCircle2, CircleDashed, Trash2 } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { ClausePreview } from "./TermsGuide";
import { filled, termErrors, type TextBlock } from "./term-fields";

type Props = {
  blocks: TextBlock[];
  active: string;
  onActive: (key: string) => void;
  onChange: (blocks: TextBlock[]) => void;
};

export function TermFields({ blocks, active, onActive, onChange }: Props) {
  const [confirmation, setConfirmation] = useState<Confirmation>();
  const fields = blocks.flatMap(b => b.fields);
  if (!fields.length) return null;
  const errors = termErrors(blocks);
  const leftIn = (block: TextBlock, i: number) => block.fields.filter((f, j) =>
    !filled(f.value) || errors["term-" + i + "-" + j]).length;
  const remaining = blocks.reduce((count, b, i) => count + leftIn(b, i), 0);

  function update(index: number, position: number, value: string) {
    onChange(blocks.map((block, i) => i !== index ? block : {
      ...block, fields: block.fields.map((field, j) => j === position ? { ...field, value } : field),
    }));
  }

  function remove(index: number) {
    const updated = blocks.filter((_, i) => i !== index);
    onActive(String(updated.findIndex(b => b.fields.some(f => !filled(f.value)))));
    onChange(updated);
  }

  return <section aria-label="Uppgifter i avtalet" className="min-w-0 overflow-hidden rounded-xl border border-primary/20">
    <div className="flex flex-col gap-2 bg-primary/5 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h3 className="text-base font-semibold">Uppgifter i avtalet</h3>
        <span role="status" className="flex items-center gap-1.5 text-sm font-medium">
          {remaining ? <><CircleDashed className="size-4" />{remaining === 1 ? t("crm.draft.oneEmpty") : t("crm.draft.manyEmpty").replace("{count}", String(remaining))}</>
            : <><CheckCircle2 className="size-4" />Alla fält ifyllda</>}
        </span>
      </div>
      <Progress value={100 * (1 - remaining / fields.length)} aria-label="Andel ifyllda villkorsfält" className="h-1.5 bg-primary/10" />
      <p className="text-sm text-muted-foreground" id="term-hint">{remaining
        ? "Fyll i de tomma fälten före utskick. Du kan spara utkastet och fortsätta senare."
        : "Kontrollera att texten stämmer innan du skickar."}</p>
    </div>
    <Accordion type="single" collapsible value={active} onValueChange={onActive} className="px-3 sm:px-4">
      {blocks.map((block, i) => {
        if (!block.fields.length) return null;
        const { template, fields } = block;
        const left = leftIn(block, i);
        return <AccordionItem key={i} value={String(i)} className="last:border-0">
          <AccordionTrigger className="min-w-0 gap-2 text-left text-sm">
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{template?.term.title ??
              (block.source.includes("\n") && !block.source.split("\n")[0].includes("[[")
                ? block.source.split("\n")[0].slice(0, 80) : "Avtalstext, stycke " + (i + 1))}</span>
            <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
              {!left && <CheckCircle2 className="size-4" />}{fields.length - left} av {fields.length} ifyllda
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <FieldGroup className="grid min-w-0 gap-3 sm:grid-cols-2">
              {fields.map((field, j) => {
                const id = "term-" + i + "-" + j;
                const invalid = !!errors[id];
                return <Field key={id} className="min-w-0 justify-end gap-1.5" data-invalid={invalid}>
                  <FieldLabel htmlFor={id} className="[overflow-wrap:anywhere]">{field.label}</FieldLabel>
                  <Textarea id={id} rows={2} autoComplete="off" maxLength={40000}
                    className="min-h-16 resize-y px-3 py-2" value={field.value} aria-invalid={invalid}
                    aria-describedby={invalid ? id + "-error" : "term-hint"}
                    placeholder={template?.language === "en" ? "Skriv på engelska" : "Fyll i här"}
                    onChange={event => update(i, j, event.target.value.replace(/\n+/g, " "))} />
                  {invalid && <FieldError id={id + "-error"}>{errors[id]}</FieldError>}
                </Field>;
              })}
            </FieldGroup>
            <div className="mt-4 rounded-lg bg-muted/40 p-3">
              <p className="mb-1 font-medium">Så står det i avtalet</p>
              <ClausePreview block={block} />
            </div>
            {template?.text === block.source && <Button type="button" className="mt-2" variant="outline" size="sm"
              onClick={() => setConfirmation({
                title: t("crm.draft.remove"), description: t("crm.draft.removeInfo"),
                action: t("crm.draft.removeAction"), onConfirm: () => remove(i),
              })}><Trash2 data-icon="inline-start" />Ta bort villkoret</Button>}
          </AccordionContent>
        </AccordionItem>;
      })}
    </Accordion>
    <DraftConfirmation value={confirmation} onClose={() => setConfirmation(undefined)} />
  </section>;
}
