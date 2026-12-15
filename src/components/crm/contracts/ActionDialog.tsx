"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { invitation } from "@/lib/crm/contracts/mail-text";
import type { Contract, Signer } from "@/lib/crm/contracts/types";
import { crmErrorMessage, crmFetchJson } from "@/lib/crm/fetcher";
import { endpoint } from "./presentation";

export type Action = { type: "send" | "revoke" | "discard" } | { type: "remind"; signer: Signer };

const copy = {
  send: {
    title: "Granska innan du skickar",
    description: "Varje mottagare får en personlig länk för att läsa och signera samma avtal på webben. När du skickat låses avtalet och mottagarlistan.",
    button: "Skicka för signering",
    done: "Inbjudningarna har skickats.",
  },
  remind: {
    title: "Skicka en ny länk?",
    description: "Den nya länken ersätter den tidigare. Sista dagen för signering ändras inte.",
    button: "Skicka ny länk",
    done: "Den nya länken har skickats.",
  },
  revoke: {
    title: "Återkalla signeringen?",
    description: "Alla länkar stängs direkt. Historiken finns kvar. Vill du starta om behöver du skapa ett nytt avtal.",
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
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const texts = copy[action.type];
  const recipients = action.type === "send" ? contract.signers : action.type === "remind" ? [action.signer] : [];
  const mailing = recipients.length > 0;
  const marker = contract.language === "sv" ? "[personlig länk]" : "[personal link]";

  async function submit() {
    if (working || error || (mailing && !approved)) return;
    setWorking(true);
    try {
      const result = await crmFetchJson<{ contract: Contract | null; warning?: string }>(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: contract.id, revision: contract.revision, action: action.type,
          signerId: action.type === "remind" ? action.signer.id : undefined,
        }),
      });
      if (result.warning) toast.warning(result.warning);
      else toast.success(texts.done);
      onClose();
      onChange(result.contract);
    } catch (e) {
      setError(crmErrorMessage(e));
      setWorking(false);
      refresh();
    }
  }

  return (
    <AlertDialog open onOpenChange={open => { if (!open && !working) onClose(); }}>
      <AlertDialogContent className="max-h-[94dvh] w-[calc(100%-1rem)] max-w-xl overflow-y-auto rounded-lg p-4 sm:p-6">
        <AlertDialogHeader>
          <AlertDialogTitle>{texts.title}</AlertDialogTitle>
          <AlertDialogDescription>{texts.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="min-w-0 break-words">
          <p className="font-semibold">{contract.title}</p>
          <p className="break-all text-sm text-muted-foreground">{contract.filename}</p>
        </div>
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
            <Field orientation="horizontal">
              <Checkbox id="confirm-contract-mail" checked={approved} onCheckedChange={v => setApproved(v === true)} disabled={working} />
              <FieldLabel htmlFor="confirm-contract-mail">Jag har kontrollerat avtalet, mottagarna och mejlet.</FieldLabel>
            </Field>
          </>
        )}
        {error && <Alert variant="destructive"><AlertDescription>{error} Kontrollera avtalsstatus innan du försöker igen.</AlertDescription></Alert>}
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel disabled={working}>{error ? "Stäng" : "Avbryt"}</AlertDialogCancel>
          <Button variant={mailing ? "default" : "destructive"} onClick={submit} disabled={working || !!error || (mailing && !approved)}>
            {working && <Loader2 className="animate-spin" />}{texts.button}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
