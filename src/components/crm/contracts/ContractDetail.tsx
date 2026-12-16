"use client";

import { useEffect, useState } from "react";
import { Ban, CheckCircle2, ChevronDown, Copy, Download, Ellipsis, FileArchive, FileText, Link2, Loader2, Mail, Pencil, RotateCw, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AgreementReader } from "@/components/signera/AgreementReader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/data/crm-translations";
import { unfilledSections, type Contract, type Signer } from "@/lib/crm/contracts/types";
import { crmErrorMessage, crmFetch, crmFetchJson } from "@/lib/crm/fetcher";
import { ActionDialog, type Action } from "./ActionDialog";
import { dateTime, endpoint, OpeningStatus, signatureCount, Status } from "./presentation";

type Props = {
  contract: Contract;
  userEmail?: string | null;
  onEdit: () => void;
  onCopy: () => void;
  onChange: (contract: Contract | null) => void;
  refresh: () => void;
};

function signerStatus(person: Signer) {
  if (person.signedAt) return "Signerat " + dateTime(person.signedAt);
  if (person.failed) return "Utskicket kunde inte bekräftas";
  if (person.sentAt) return "Skickat " + dateTime(person.sentAt);
  return "Ej skickat";
}

export function ContractDetail({ contract, userEmail, onEdit, onCopy, onChange, refresh }: Props) {
  const [dialog, setDialog] = useState<{ action: Action; snapshot: Contract }>();
  const [opening, setOpening] = useState(false);
  const { status, signers, expiresAt, completedAt, events } = contract;
  const draft = status === "draft";
  const incomplete = draft ? unfilledSections(contract) : [];
  const pending = status === "pending";
  const done = status === "completed";
  const file = endpoint + "?id=" + encodeURIComponent(contract.id) + "&file=";
  const original = file + "original";
  const download = done ? file + "signed" : original;
  const confirm = (action: Action) => setDialog({ action, snapshot: contract });
  async function openSelf(signer: Signer) {
    if (opening) return;
    setOpening(true);
    try {
      const { signingUrl } = await crmFetchJson<{ signingUrl: string }>(endpoint, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "open_self", id: contract.id, revision: contract.revision, signerId: signer.id }),
      });
      window.location.assign(signingUrl);
    } catch (e) {
      setOpening(false);
      toast.error(crmErrorMessage(e));
      refresh();
    }
  }
  function actions(s: Signer) {
    const self = s.email.toLowerCase() === userEmail?.toLowerCase();
    const remind = () => confirm({ type: "remind", signer: s });
    const label = s.failed ? "Försök igen" : "Påminn";
    return (
      <div className="flex items-center gap-1">
        {self ? <Button size="sm" onClick={() => openSelf(s)} disabled={opening}>
          {opening ? <Loader2 className="animate-spin" /> : <Pencil />}{t("crm.contract.self")}
        </Button> : <Button size="sm" variant="outline" aria-label={(s.failed ? "Försök igen för " : "Påminn ") + s.name} onClick={remind}>
          <Mail />{label}
        </Button>}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button size="icon" className="size-9" variant="ghost" aria-label={t("crm.contract.moreFor").replace("{name}", () => s.name)}>
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {self && <DropdownMenuItem className="gap-2" onSelect={remind}><Mail className="size-4" />{label}</DropdownMenuItem>}
            <DropdownMenuItem className="gap-2" onSelect={() => confirm({ type: "copy_link", signer: s })}>
              <Link2 className="size-4" />{t("crm.contract.sms")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }
  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Status contract={contract} />
          <div className="flex flex-wrap items-center gap-2">
            {(status === "revoked" || status === "expired") &&
              <Button size="sm" onClick={() => confirm({ type: "renew" })}><RotateCw />{t("crm.contract.retry")}</Button>}
            {(contract.content || draft || pending) && <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline">{t("crm.contract.actions")}<ChevronDown /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {contract.content && <DropdownMenuItem className="gap-2" onSelect={onCopy}>
                  <Copy className="size-4" />Kopiera till nytt avtal
                </DropdownMenuItem>}
                {draft && <DropdownMenuItem className="gap-2 text-destructive" onSelect={() => confirm({ type: "discard" })}>
                  <Trash2 className="size-4" />Ta bort utkast
                </DropdownMenuItem>}
                {pending && <DropdownMenuItem className="gap-2 text-destructive" onSelect={() => confirm({ type: "revoke" })}>
                  <Ban className="size-4" />Återkalla signering
                </DropdownMenuItem>}
              </DropdownMenuContent>
            </DropdownMenu>}
          </div>
        </div>
        <h1 className="break-words text-2xl">{contract.title}</h1>
        <p className="text-sm text-muted-foreground">
          {draft ? "Kontrollera avtalet och mottagarna. I nästa steg granskar du mejlet."
            : done && completedAt ? "Alla har signerat. Du kan hämta avtalet med signeringsintyg."
            : pending && expiresAt ? signatureCount(contract) + " · Senast " + dateTime(expiresAt)
            : "Länkarna till avtalet är stängda."}
        </p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(21rem,1fr)]">
        <DocumentPreview key={download + contract.sha256} url={download} original={original} contract={contract} />
        <div className="contents min-w-0 flex-col gap-5 lg:flex">
          <Card className="-order-1 min-w-0 lg:order-none">
            <CardHeader>
              <CardTitle>Undertecknare</CardTitle>
              <CardDescription>
                {contract.language === "sv" ? "Svenska" : "Engelska"} · Personlig länk och engångskod via mejl
                {draft && " · " + contract.days + (contract.days === 1 ? " dag" : " dagar")}
                {!draft && <span className="mt-1 block">{t("crm.contract.openInfo")}</span>}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-4">
                {signers.map(s => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="flex items-center gap-1 font-semibold">
                        {s.signedAt && <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />}
                        <span className="min-w-0 break-words">{s.name}</span>
                      </p>
                      <p className="break-all">{s.email}</p>
                      {!draft && <p className={s.failed && !s.signedAt ? "text-destructive" : "text-muted-foreground"}>{signerStatus(s)}</p>}
                      {!draft && <OpeningStatus signers={[s]} />}
                    </div>
                    {pending && !s.signedAt && actions(s)}
                  </li>
                ))}
              </ul>
            </CardContent>
            {draft && (
              <CardFooter className="flex-wrap gap-2">
                {incomplete.length > 0 && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      {t("crm.contract.unfilled")} <strong>{new Intl.ListFormat("sv").format(incomplete)}</strong>.
                    </AlertDescription>
                  </Alert>
                )}
                <Button disabled={incomplete.length > 0} onClick={() => confirm({ type: "send" })}><Mail />Granska utskick</Button>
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
        </div>
      </div>
      {dialog && <ActionDialog contract={dialog.snapshot} action={dialog.action} onClose={() => setDialog(undefined)}
        onChange={value => {
          if (dialog.action.type !== "copy_link") setDialog(undefined);
          onChange(value);
        }} refresh={refresh} />}
    </>
  );
}

export function DocumentPreview({ url, original, contract }: { url: string; original: string; contract: Contract }) {
  const [preview, setPreview] = useState<Blob>();
  const [failed, setFailed] = useState(false);
  const completed = contract.status === "completed";

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const result = await crmFetch(url, { signal: controller.signal, cache: "no-store" });
      const blob = await result.blob();
      if (blob.type !== "application/pdf") throw new Error();
      if (!completed) {
        const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
        const hex = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
        if (hex !== contract.sha256) throw new Error();
      }
      if (!controller.signal.aborted) setPreview(blob);
    }
    void load().catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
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
          {completed && <Button asChild size="sm" variant="ghost"><a href={original} download><FileText />Hämta original</a></Button>}
        </div>
        {preview ? (
          <AgreementReader file={preview} language={contract.language} text={completed ? undefined : contract.content}
            format={contract.format} />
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
