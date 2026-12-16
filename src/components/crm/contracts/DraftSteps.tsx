"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { t } from "@/data/crm-translations";
import { cn } from "@/lib/utils";

const steps = [
  { id: 1, title: t("crm.draft.people") },
  { id: 2, title: t("crm.draft.document") },
  { id: 3, title: t("crm.draft.review") },
] as const;

export type DraftStep = typeof steps[number]["id"];

export function stepForField(id: string): DraftStep {
  if (id.startsWith("sign-")) return 1;
  if (id === "agreement-days" || id.startsWith("custom-")) return 3;
  return 2;
}

export function DraftSteps({ current, complete, selecting, saving, onStep }: {
  current: DraftStep;
  complete: Record<DraftStep, boolean>;
  selecting: boolean;
  saving: boolean;
  onStep: (step: DraftStep) => void;
}) {
  return (
    <nav aria-label={t("crm.draft.steps")} className="min-w-0 border-b bg-muted/40">
      <ol className="mx-auto grid max-w-3xl grid-cols-[1fr_0.75fr_1.4fr] sm:grid-cols-3">
        {steps.map(({ id, title }) => {
          const active = id === current;
          const done = id < current && complete[id];
          return (
            <li key={id} className={cn("min-w-0 border-b-2", active ? "border-accent bg-background" : "border-transparent")}>
              <Button type="button" variant="ghost" id={"draft-step-" + id} aria-current={active ? "step" : undefined}
                className="h-full min-h-11 w-full flex-col gap-1 whitespace-normal rounded-none px-1 sm:flex-row sm:gap-2 sm:px-3"
                disabled={saving || (selecting && id !== 1)} onClick={() => onStep(id)}>
                <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-full text-xs font-semibold sm:size-6",
                  active ? "bg-primary text-primary-foreground" : "border border-current")}>
                  {done ? <Check /> : id}
                </span>
                <span className="text-xs leading-tight sm:text-sm">{title}</span>
              </Button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
