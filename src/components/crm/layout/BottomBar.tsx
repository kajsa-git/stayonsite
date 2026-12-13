"use client";

import { useQueueCounts } from "@/hooks/crm/useQueueCounts";
import { t } from "@/data/crm-translations";
import Link from "next/link";

// Arbetsbeskrivningarna på /crm/guide — sektions-id:n måste matcha GuideView.tsx.
const GUIDE_LINKS = [
  { label: "Förfrågan", anchor: "forfragan" },
  { label: "Matchning", anchor: "matchning" },
  { label: "Uthyrare", anchor: "uthyrare" },
  { label: "Avtal & faktura", anchor: "vinna-fakturera" },
];

export function BottomBar() {
  const { counts } = useQueueCounts();


  return (
    <div className="sticky bottom-0 hidden min-h-10 flex-wrap items-center gap-x-4 border-t bg-background px-4 text-xs md:flex">
      {(["followUps", "openWithoutFollowUp", "agreements", "toInvoice", "chaseLandlords"] as const).map((key, index) => (
        <Link key={key} href={`/crm?queue=${key}`} className="inline-flex min-h-10 items-center gap-1 hover:underline">
          <span className="font-semibold tabular-nums">{counts[key]}</span>
          {[t("crm.day.calls"), t("crm.day.cases"), t("crm.day.contract"), t("crm.day.invoice"), t("crm.day.owner")][index]}
        </Link>
      ))}
      <div className="ml-auto hidden items-center gap-4 2xl:flex">
        {GUIDE_LINKS.map((g) => (
          <Link key={g.anchor} href={`/crm/guide#${g.anchor}`} className="hover:text-foreground transition-colors">
            {g.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
