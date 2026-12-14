"use client";

import { ChevronDown, ListChecks, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { terms, type Party } from "@/lib/crm/contracts/terms";
import type { Language } from "@/lib/crm/contracts/types";

type Props = {
  party?: Party;
  language: Language;
  content?: string;
  onParty: (party: Party) => void;
  onAppend: (text: string) => void;
};

export function TermsGuide({ party, language, content, onParty, onAppend }: Props) {
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const applicable = terms.filter(term => !term.party || term.party === party);
  const selected = applicable.find(term => term.title === topic);
  const clause = selected?.[language];
  const duplicate = !!clause && content?.includes(clause);
  const addition = (content ? "\n\n" : "") + (clause ?? "");
  const tooLong = (content?.length ?? 0) + addition.length > 40_000;

  return (
    <div className="rounded-lg border bg-muted/40">
      <Button type="button" variant="ghost" aria-expanded={open} className="w-full justify-start" onClick={() => setOpen(!open)}>
        <ListChecks className="size-4" />Villkor att kontrollera
        <ChevronDown className={open ? "ml-auto rotate-180" : "ml-auto"} />
      </Button>
      {open && <div className="flex min-w-0 flex-col gap-3 px-3 pb-3 text-sm">
        <p className="text-muted-foreground">Internt stöd. Välj motpart för att se relevanta villkor.</p>
        <ToggleGroup type="single" variant="outline" aria-label="Motpart" value={party ?? ""}
          className="flex-wrap justify-start" onValueChange={value => {
            if (value === "tenant" || value === "landlord") {
              setTopic("");
              onParty(value);
            }
          }}>
          <ToggleGroupItem value="landlord">Uthyrare</ToggleGroupItem>
          <ToggleGroupItem value="tenant">Kund (hyresgäst)</ToggleGroupItem>
        </ToggleGroup>
        <div className="flex flex-wrap gap-2">
          {applicable.map(term => (
            <Button key={term.title} type="button" size="sm" variant={term === selected ? "default" : "outline"}
              className="h-auto min-h-9 whitespace-normal" aria-pressed={term === selected} onClick={() => setTopic(term.title)}>
              {term.title}
            </Button>
          ))}
        </div>
        {selected && clause && (
          <div className="flex flex-col gap-2 rounded-md border bg-background p-3">
            <p className="font-medium">{selected.check}</p>
            <p className="text-xs text-muted-foreground">Textförslag på {language === "sv" ? "svenska" : "engelska"}</p>
            <p lang={language} className="whitespace-pre-wrap break-words leading-relaxed">{clause}</p>
            {content === undefined ? (
              <p className="text-muted-foreground">Kontrollera villkoret i originalet. Din uppladdade PDF ändras aldrig här.</p>
            ) : (
              <>
                <p className="text-muted-foreground">Anpassa texten och ersätt varje [[…]] med rätt uppgift i avtalet.</p>
                {tooLong && !duplicate && <p role="alert">Texten skulle överstiga 40 000 tecken.</p>}
                <Button type="button" size="sm" variant="outline" className="w-fit max-w-full" disabled={duplicate || tooLong}
                  onClick={() => onAppend(addition)}>
                  {!duplicate && <Plus />}{duplicate ? "Finns i avtalet" : "Lägg till sist i avtalet"}
                </Button>
              </>
            )}
          </div>
        )}
      </div>}
    </div>
  );
}
