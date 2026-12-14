"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, FolderOpen, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { t } from "@/data/crm-translations";
import { BackupError, saveArchive } from "@/lib/crm/contracts/local-backup";
import type { Contract } from "@/lib/crm/contracts/types";

type Props = { items: Pick<Contract, "title" | "id">[]; onClose: () => void };
type FolderPicker = { showDirectoryPicker?: (options: { mode: "readwrite" }) => Promise<FileSystemDirectoryHandle> };

export function BackupDialog({ items, onClose }: Props) {
  const active = useRef<AbortController | null>(null);
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState("");
  const [counts, setCounts] = useState({ saved: 0, existing: 0 });
  const checked = counts.saved + counts.existing;
  const done = checked === items.length;
  const picker = (window as FolderPicker).showDirectoryPicker;
  useEffect(() => () => active.current?.abort(), []);

  async function start() {
    if (!picker || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setWorking(true);
    setProblem("");
    const progress = { saved: 0, existing: 0 };
    setCounts({ ...progress });
    let picking = true;
    try {
      const directory = await picker.call(window, { mode: "readwrite" });
      picking = false;
      // Fetch one archive at a time. Never append newly signed agreements to
      // the selection that the user has just reviewed.
      for (const item of items) {
        const outcome = await saveArchive(directory, item.id, controller.signal);
        progress[outcome]++;
        setCounts({ ...progress });
      }
    } catch (error) {
      if (controller.signal.aborted) setProblem(t("crm.backup.stopped"));
      else if (picking && error instanceof DOMException && error.name === "AbortError") return;
      else setProblem(error instanceof BackupError ? t(`crm.backup.${error.kind}`) : t("crm.backup.error"));
    } finally {
      active.current = null;
      setWorking(false);
    }
  }

  function close() {
    if (active.current) active.current.abort();
    else onClose();
  }

  return (
    <AlertDialog open onOpenChange={open => { if (!open) close(); }}>
      <AlertDialogContent className="max-h-[92dvh] grid-cols-1 overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("crm.backup.title")} ({items.length})</AlertDialogTitle>
          <AlertDialogDescription>{t("crm.backup.guide")}</AlertDialogDescription>
        </AlertDialogHeader>
        <details className="min-w-0 text-sm">
          <summary className="cursor-pointer">{t("crm.backup.files")}</summary>
          <ul className="mt-2 max-h-48 divide-y overflow-y-auto">
            {items.map(item => <li key={item.id} className="break-words py-2">
              {item.title}<div className="break-all text-xs text-muted-foreground">StayOnSite-{item.id}.zip</div>
            </li>)}
          </ul>
        </details>
        {!picker && <p className="text-sm">{t("crm.backup.fallback")}</p>}
        <div role="status" className="flex flex-col gap-1 text-sm empty:hidden">
          {done && <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-4" />{t("crm.backup.done")}</p>}
          {(working || !!problem || done) && <>
            <p>{t("crm.backup.count")} {checked}/{items.length} · {t("crm.backup.saved")} {counts.saved} · {t("crm.backup.existing")} {counts.existing}</p>
            {!done && <p className="break-words text-muted-foreground">{items[checked].title}</p>}
          </>}
        </div>
        {problem && <Alert variant="destructive"><AlertDescription>{problem}</AlertDescription></Alert>}
        <AlertDialogFooter>
          <Button variant="outline" onClick={close}>{working ? t("crm.backup.stop") : t("crm.backup.close")}</Button>
          {picker && !done && <Button disabled={working} onClick={start}>
            {working ? <><Loader2 className="animate-spin" />{t("crm.backup.run")}</> : <><FolderOpen />{t("crm.backup.pick")}</>}
          </Button>}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
