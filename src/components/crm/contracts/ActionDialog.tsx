"use client";

import { Copy, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { t } from "@/data/crm-translations";
import { invitation } from "@/lib/crm/contracts/mail-text";
import type { Contract, Signer } from "@/lib/crm/contracts/types";
import { crmErrorMessage, crmFetchJson } from "@/lib/crm/fetcher";
import { endpoint } from "./presentation";

export type Action = { type: "send" | "revoke" | "discard" | "renew" } | { type: "remind" | "copy_link"; signer: Signer };

const copy = {
  send: {
    title: "Granska innan du skickar",
    description: "Varje mottagare får en personlig länk för att läsa och signera samma avtal på webben. När du skickat låses avtalet och mottagarlistan.",
    button: "Skicka för signering",
    done: "Inbjudningarna har skickats.",
  },
  remind: {
    title: t("crm.contract.remindTitle"),
    description: t("crm.contract.remindHelp"),
    button: t("crm.contract.remindButton"),
    done: t("crm.contract.remindDone"),
  },
  renew: {
    title: t("crm.contract.retryTitle"),
    description: t("crm.contract.retryHelp"),
    button: t("crm.contract.retryButton"),
    done: t("crm.contract.retryDone"),
  },
  copy_link: {
    title: t("crm.contract.smsTitle"),
    description: t("crm.contract.smsHelp"),
    button: t("crm.contract.smsCreate"),
    done: t("crm.contract.smsDone"),
  },
  revoke: {
    title: "Återkalla signeringen?",
    description: "Alla länkar stängs direkt. Historiken finns kvar. Du kan välja Skicka igen för att skapa ett nytt utkast.",
    button: "Återkalla signering",
    done: "Signeringen har återkallats.",
  },
  discard: {
    title: "Ta bort utkastet?",
    description: "PDF och mottagarlista tas bort permanent.",
    button: "Ta bort utkast",
    done: "Utkastet är borttaget.",
  },
};

type Props = {
  contract: Contract;
  action: Action;
  onClose: () => void;
  onChange: (contract: Contract | null) => void;
  refresh: () => void;
};

export function ActionDialog({ contract, action, onClose, onChange, refresh }: Props) {
  const [approved, setApproved] = useState(false);
  const [autoRemind, setAutoRemind] = useState(true);
  const [link, setLink] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const texts = copy[action.type];
  const recipients = action.type === "send" ? contract.signers : action.type === "remind" ? [action.signer] : [];
  const mailing = recipients.length > 0;
  const destructive = action.type === "revoke" || action.type === "discard";
  const marker = contract.language === "sv" ? "[personlig länk]" : "[personal link]";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success(t("crm.contract.smsDone"));
      onClose();
    } catch {
      input.current?.select();
      setManualCopy(true);
    }
  }

  async function submit() {
    if (working || error || (mailing && !approved)) return;
    setWorking(true);
    try {
      const result = await crmFetchJson<{ contract: Contract | null; warning?: string; signingUrl?: string }>(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: contract.id, revision: contract.revision, action: action.type,
          signerId: "signer" in action ? action.signer.id : undefined,
          autoRemind: action.type === "send" ? autoRemind : undefined,
        }),
      });
      if (action.type === "copy_link") {
        if (!result.signingUrl) throw new Error("Länken kunde inte skapas.");
        setLink(result.signingUrl);
        setWorking(false);
        onChange(result.contract);
        return;
      }
      if (result.warning) toast.warning(result.warning);
      else toast.success(texts.done);
      onChange(result.contract);
    } catch (e) {
      setError(crmErrorMessage(e));
      setWorking(false);
      refresh();
    }
  }

  return (
    <AlertDialog open onOpenChange={open => { if (!open && !working) onClose(); }}>
      <AlertDialogContent className="flex max-h-[94dvh] w-[calc(100%-1rem)] max-w-xl flex-col gap-0 overflow-hidden rounded-lg p-0">
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-4 sm:p-6">
        <AlertDialogHeader>
          <AlertDialogTitle>{texts.title}</AlertDialogTitle>
          <AlertDialogDescription>{texts.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="min-w-0 break-words">
          <p className="font-semibold">{contract.title}</p>
          <p className="break-all text-sm text-muted-foreground">{contract.filename}</p>
        </div>
        {action.type === "copy_link" && <div className="flex min-w-0 flex-col gap-2 break-words rounded-lg border p-3 text-sm">
          <strong>{action.signer.name}</strong>
          <span className="break-all text-muted-foreground">{action.signer.email}</span>
          {link && <Input ref={input} readOnly aria-label={texts.title} value={link} onFocus={e => e.currentTarget.select()} />}
          {manualCopy && <p role="status">{t("crm.contract.smsManual")}</p>}
        </div>}
        {action.type === "renew" && <ul className="grid gap-1 break-words text-sm">
          {contract.signers.map(person => <li key={person.id}>{person.name} · {person.email}</li>)}
        </ul>}
        {mailing && (
          <>
            <div className="flex min-w-0 flex-col gap-2">
              {recipients.map((person, i) => {
                const mail = invitation(contract, person, marker, action.type === "remind");
                return (
                  <details key={person.id} open={i === 0} className="rounded-lg border p-3 text-sm">
                    <summary className="cursor-pointer break-words font-medium">
                      {person.name} <span className="break-all font-normal text-muted-foreground">{person.email}</span>
                    </summary>
                    <div className="mt-3 flex flex-col gap-2 break-words border-t pt-3" lang={contract.language}>
                      <p className="font-medium">{mail.subject}</p>
                      <p className="whitespace-pre-wrap">{mail.text}</p>
                    </div>
                  </details>
                );
              })}
            </div>
            {action.type === "send" && <p className="text-sm text-muted-foreground">
              När alla signerat får de ett mejl och kan hämta avtalet i 30 dagar. Intyget visar alla undertecknares namn och e-postadresser.
            </p>}
            {action.type === "send" && <div className="flex items-start gap-3 rounded-lg border bg-muted/40 p-3">
              <Switch id="auto-remind" checked={autoRemind} onCheckedChange={v => { setAutoRemind(v); setApproved(false); }}
                aria-describedby="auto-description" disabled={working} />
              <div className="grid gap-1 text-sm">
                <label htmlFor="auto-remind" className="cursor-pointer font-medium">{contract.days > 3
                  ? t("crm.contract.automatic") : t("crm.contract.shortNotice")}</label>
                <p id="auto-description" className="text-muted-foreground">{contract.days > 3
                  ? t("crm.contract.autoHelp") : t("crm.contract.noticeHelp")}</p>
              </div>
            </div>}
            <Field orientation="horizontal">
              <Checkbox id="confirm-contract-mail" checked={approved} onCheckedChange={v => setApproved(v === true)} disabled={working} />
              <FieldLabel htmlFor="confirm-contract-mail">Jag har kontrollerat avtalet, mottagarna och mejlet.</FieldLabel>
            </Field>
          </>
        )}
        {error && <Alert variant="destructive"><AlertDescription>{error} Kontrollera avtalsstatus innan du försöker igen.</AlertDescription></Alert>}
        </div>
        <AlertDialogFooter className="gap-2 border-t p-4">
          <AlertDialogCancel disabled={working}>{error || link ? "Stäng" : "Avbryt"}</AlertDialogCancel>
          {link ? <Button onClick={copyLink}><Copy />{t("crm.contract.smsCopy")}</Button>
          : <Button variant={destructive ? "destructive" : "default"} onClick={submit} disabled={working || !!error || (mailing && !approved)}>
            {working && <Loader2 className="animate-spin" />}{texts.button}
          </Button>}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
