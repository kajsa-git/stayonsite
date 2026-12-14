"use client";

import { useEffect, useState } from "react";
import { Ban, CheckCircle2, Copy, Download, ExternalLink, FileArchive, FileText, Mail, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { hasUnfilledFields, type Contract, type Signer } from "@/lib/crm/contracts/types";
import { crmFetch } from "@/lib/crm/fetcher";
import { ActionDialog, type Action } from "./ActionDialog";
import { dateTime, endpoint, signatureCount, Status } from "./presentation";

type Props = {
  contract: Contract;
  onEdit: () => void;
  onCopy: () => void;
  onChange: (contract: Contract | null) => void;
  refresh: () => void;
};

function signerStatus(person: Signer) {
  if (person.signedAt) return "Signerat " + dateTime(person.signedAt);
  if (person.failed) return "Utskicket kunde inte bekräftas";
  if (person.openedAt && (!person.sentAt || person.openedAt > person.sentAt)) return "Öppnat " + dateTime(person.openedAt);
  if (person.sentAt) return "Skickat " + dateTime(person.sentAt);
  return "Ej skickat";
}

export function ContractDetail({ contract, onEdit, onCopy, onChange, refresh }: Props) {
  const [dialog, setDialog] = useState<{ action: Action; snapshot: Contract }>();
  const { status, signers, expiresAt, completedAt, events } = contract;
  const draft = status === "draft";
  const incomplete = hasUnfilledFields(contract);
  const pending = status === "pending";
  const done = status === "completed";
  const file = endpoint + "?id=" + encodeURIComponent(contract.id) + "&file=";
  const original = file + "original";
  const download = done ? file + "signed" : original;
  const confirm = (action: Action) => setDialog({ action, snapshot: contract });
  return (
    <>
      <div className="flex flex-col gap-2">
        <Status contract={contract} />
        <h1 className="break-words text-2xl">{contract.title}</h1>
        <p className="text-sm text-muted-foreground">
          {draft ? "Kontrollera PDF och mottagare. I nästa steg granskar du mejlet."
            : done && completedAt ? "Alla har signerat. Du kan hämta avtalet med signeringsintyg."
            : pending && expiresAt ? signatureCount(contract) + " · Senast " + dateTime(expiresAt)
            : "Länkarna till avtalet är stängda."}
        </p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(21rem,1fr)]">
        <DocumentPreview key={download + contract.sha256} url={download} original={original} contract={contract} />
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Undertecknare</CardTitle>
              <CardDescription>
                {contract.language === "sv" ? "Svenska" : "Engelska"} · Personlig länk och engångskod via mejl
                {draft && " · " + contract.days + (contract.days === 1 ? " dag" : " dagar")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-4">
                {signers.map(s => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="flex items-center gap-1 font-semibold">
                        {s.signedAt && <CheckCircle2 className="size-4 shrink-0" />}
                        <span className="min-w-0 break-words">{s.name}</span>
                      </p>
                      <p className="break-all">{s.email}</p>
                      {!draft && <p className={s.failed && !s.signedAt ? "text-destructive" : "text-muted-foreground"}>{signerStatus(s)}</p>}
                    </div>
                    {pending && !s.signedAt && (
                      <Button size="sm" variant="outline" aria-label={(s.failed ? "Försök igen för " : "Påminn ") + s.name}
                        onClick={() => confirm({ type: "remind", signer: s })}>
                        <Mail />{s.failed ? "Försök igen" : "Påminn"}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
            {draft && (
              <CardFooter className="flex-wrap gap-2">
                {incomplete && <Alert variant="destructive"><AlertDescription>Välj Redigera och ersätt alla fält inom [[dubbla hakparenteser]] innan du skickar.</AlertDescription></Alert>}
                <Button disabled={incomplete} onClick={() => confirm({ type: "send" })}><Mail />Granska utskick</Button>
                <Button variant="outline" onClick={onEdit}><Pencil />Redigera</Button>
              </CardFooter>
            )}
          </Card>
          {done && (
            <Alert>
              <ShieldCheck className="size-5" />
              <AlertDescription className="flex flex-col gap-3">
                <p>Varje undertecknare kan hämta sin kopia via sin senaste länk i 30 dagar efter sista underskriften.</p>
                <p>Din avtalsmapp innehåller originalet, signerat avtal och signeringshistorik. Spara den på en plats med begränsad åtkomst.</p>
                <Button asChild size="sm" variant="outline" className="w-fit">
                  <a href={file + "archive"} download><FileArchive />Hämta avtalsmapp (ZIP)</a>
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {!!events.length && <Card>
            <CardHeader><CardTitle>Historik</CardTitle><CardDescription>Svensk tid</CardDescription></CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-4">
                {[...events].sort((a, b) => b.at.localeCompare(a.at)).map(({ at, description }, i) => (
                  <li key={at + i} className="flex flex-col gap-1 border-l-2 pl-3 text-sm">
                    <time className="text-xs text-muted-foreground" dateTime={at}>{dateTime(at)}</time>
                    <p className="break-words">{description}</p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>}
          {contract.content && <Button variant="outline" className="w-fit" onClick={onCopy}><Copy />Kopiera till nytt avtal</Button>}
          {draft && <Button variant="ghost" className="w-fit" onClick={() => confirm({ type: "discard" })}><Trash2 />Ta bort utkast</Button>}
          {pending && <Button variant="outline" className="w-fit" onClick={() => confirm({ type: "revoke" })}><Ban />Återkalla signering</Button>}
        </div>
      </div>
      {dialog && <ActionDialog contract={dialog.snapshot} action={dialog.action} onClose={() => setDialog(undefined)}
        onChange={onChange} refresh={refresh} />}
    </>
  );
}

function DocumentPreview({ url, original, contract }: { url: string; original: string; contract: Contract }) {
  const [preview, setPreview] = useState<string>();
  const [failed, setFailed] = useState(false);
  const completed = contract.status === "completed";

  useEffect(() => {
    const controller = new AbortController();
    let localUrl: string | undefined;
    async function load() {
      const result = await crmFetch(url, { signal: controller.signal, cache: "no-store" });
      const blob = await result.blob();
      if (blob.type !== "application/pdf") throw new Error();
      if (!completed) {
        const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
        const hex = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
        if (hex !== contract.sha256) throw new Error();
      }
      if (!controller.signal.aborted) {
        localUrl = URL.createObjectURL(blob);
        setPreview(localUrl);
      }
    }
    void load().catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => {
      controller.abort();
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [url, completed, contract.sha256]);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{completed ? "Avtal med signeringsintyg" : "Avtalsdokument"}</CardTitle>
        <CardDescription className="break-all">{contract.filename}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Button asChild variant={completed ? "default" : "outline"} size="sm">
            <a href={url} download><Download />{completed ? "Hämta signerat avtal" : "Hämta PDF"}</a>
          </Button>
          {preview && <Button asChild size="sm" variant="outline"><a href={preview} target="_blank" rel="noopener noreferrer">
            <ExternalLink />Öppna i ny flik
          </a></Button>}
          {completed && <Button asChild size="sm" variant="ghost"><a href={original} download><FileText />Hämta original</a></Button>}
        </div>
        {preview ? (
          <iframe title="Förhandsvisning av avtalet" className="h-[40dvh] w-full rounded-md border lg:h-[65dvh]"
            referrerPolicy="no-referrer" src={preview + "#view=FitH&navpanes=0"} />
        ) : failed ? (
          <Alert variant="destructive"><AlertDescription>Förhandsvisningen kunde inte läsas in. Uppdatera avtalet eller hämta PDF-filen för att granska den.</AlertDescription></Alert>
        ) : <Skeleton className="h-[40dvh] w-full lg:h-[65dvh]" aria-label="Laddar PDF" />}
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer">Originalets kontrollsumma (SHA-256)</summary>
          <code className="mt-1 block break-all">{contract.sha256}</code>
        </details>
      </CardContent>
    </Card>
  );
}
