"use client";

import { useRef } from "react";
import useSWR from "swr";
import { Check, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { t } from "@/data/crm-translations";
import { crmErrorMessage, crmFetchJson, swrFetcher } from "@/lib/crm/fetcher";
import { useRefreshNotes } from "./CaseHistory";
import type { DayRecord } from "./day-items";

export type NoteDraft = {
  text: string;
  saving?: boolean;
  saved?: boolean;
  error?: string;
};

const labels = {
  company: t("crm.day.companyNote"),
  property: t("crm.day.propertyNote"),
  owner: t("crm.day.ownerNote"),
};

type Props = {
  record: DayRecord;
  caseName: string;
  draft?: NoteDraft;
  onChange: (draft: NoteDraft) => void;
};

export function DayNote({ record, caseName, draft = { text: "" }, onChange }: Props) {
  const refreshNotes = useRefreshNotes();
  const field = useRef<HTMLTextAreaElement>(null);
  const id = encodeURIComponent(record.id);
  const ownerUrl = record.kind === "owner" ? `/api/crm/owners/${id}` : null;
  // The landlord card has a single notes field separate from its SMS/mail history.
  const { data: owner } = useSWR<{ notes?: string | null }>(ownerUrl, swrFetcher);
  const content = draft.text.trim();

  async function save() {
    if (!content || draft.saving) return;
    onChange({ text: draft.text, saving: true });
    const url = ownerUrl ?? (record.kind === "property" ? `/api/crm/properties/${id}/notes` : "/api/crm/notes");
    const body = ownerUrl ? { appendNote: content } : {
      companyId: record.kind === "company" ? record.id : undefined,
      channel: "anteckning", content,
    };
    try {
      await crmFetchJson(url, {
        method: ownerUrl ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch (error) {
      const message = crmErrorMessage(error);
      onChange({ text: draft.text, error: message });
      if (!field.current) toast({ title: `${t("crm.day.noteError")} · ${caseName}`, description: message, variant: "destructive" });
      return;
    }

    onChange({ text: "", saved: true });
    refreshNotes(record);
  }

  return (
    <form className="flex flex-col gap-1.5" onSubmit={event => { event.preventDefault(); void save(); }}>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <label htmlFor="day-note" className="inline-flex items-center gap-1.5 text-sm font-medium">
          <NotebookPen className="size-4 text-muted-foreground" aria-hidden="true" />
          {labels[record.kind]}
        </label>
        <span role="status" className="inline-flex items-center gap-1 text-xs text-green-800">
          {draft.saved && <><Check className="size-4" aria-hidden="true" />{t("crm.day.noteSaved")}</>}
        </span>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <Textarea ref={field} id="day-note" rows={2} className="min-h-16 resize-y px-3 py-2" value={draft.text}
          readOnly={draft.saving} onChange={event => onChange({ text: event.target.value })}
          aria-keyshortcuts="Meta+Enter Control+Enter"
          onKeyDown={event => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (!event.repeat) void save();
            }
          }} />
        <Button type="submit" className="min-h-11" variant="outline" disabled={!content || draft.saving}
          title="⌘ + Enter / Ctrl + Enter">
          {t(draft.saving ? "crm.day.noteSaving" : "crm.day.saveNote")}
        </Button>
      </div>
      {draft.error && <p role="alert" className="text-sm text-destructive">{draft.error}</p>}
      {owner?.notes && <details className="text-sm">
        <summary className="cursor-pointer py-1 underline underline-offset-4">{t("crm.day.ownerNotes")}</summary>
        <p className="max-h-48 overflow-auto whitespace-pre-wrap">{owner.notes}</p>
      </details>}
    </form>
  );
}
