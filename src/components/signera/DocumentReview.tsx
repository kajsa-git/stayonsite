"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, CircleCheck, Download, LoaderCircle, PenLine, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { acceptanceText, type SigningView } from "@/lib/crm/contracts/types";
import { AgreementPaper, agreementTitleStyle } from "./AgreementPaper";
import { AgreementReader } from "./AgreementReader";
import { copy, signingEmail } from "./copy";
import { message, post, SigningError } from "./request";

type ReviewProps = {
  view: SigningView;
  onSigned: (view: SigningView) => void;
  onDeclined: () => void;
};

function Signature({ view, onSigned, onDeclined }: ReviewProps) {
  const ui = copy[view.language];
  const [accepted, setAccepted] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState<"sign" | "decline" | null>(null);
  const inFlight = useRef(false);
  const [error, setError] = useState("");
  const [consentError, setConsentError] = useState(false);
  const checkbox = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [showJump, setShowJump] = useState(true);

  useEffect(() => {
    const target = card.current;
    if (!target || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      setShowJump(!entry.isIntersecting && entry.boundingClientRect.top > 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  async function submit(action: "decline" | "sign") {
    if (inFlight.current) return;
    if (action === "sign" && !accepted) {
      setConsentError(true);
      checkbox.current?.focus();
      return;
    }
    // Lock both actions immediately, including taps before React rerenders.
    inFlight.current = true;
    setError("");
    setPending(action);
    try {
      const { session, language, sha256, name } = view;
      if (action === "sign") {
        const response = await post(language, { action, session, sha256, name, accepted: true });
        const next: SigningView = await response.json();
        if (!next.completed && next.sha256 === sha256) {
          next.readingText = view.readingText;
          next.format = view.format;
        }
        onSigned(next);
      } else {
        await post(language, { action, session, reason: reason.trim() || undefined });
        onDeclined();
      }
      window.scrollTo({ top: 0 });
    } catch (e) {
      inFlight.current = false;
      setPending(null);
      setError(message(view.language, e));
    }
  }

  return (
    <>
      {showJump && !declining && (
        <div className="fixed inset-x-0 bottom-0 border-t bg-background px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:hidden">
          {/* A fragment link would replace the personal signing token. */}
          <Button type="button" className="w-full" size="lg" onClick={() => {
            card.current?.focus({ preventScroll: true });
            card.current?.scrollIntoView?.({ block: "start" });
            setShowJump(false);
          }}>
            <ArrowDown data-icon="inline-start" aria-hidden />{ui.jump}
          </Button>
        </div>
      )}
      <Card ref={card} role="region" aria-labelledby="signature-title" tabIndex={-1}
        className="scroll-mt-4 overflow-hidden rounded-2xl focus-visible:ring-2 focus-visible:ring-ring">
        <CardHeader className="gap-1 bg-primary/5 p-5 sm:px-9 sm:py-6">
          <h2 id="signature-title" className="flex items-center gap-2 text-xl"><PenLine className="size-5" aria-hidden />{ui.signing}</h2>
          <CardDescription>
            {ui.deadline} <time dateTime={view.expiresAt}>{new Date(view.expiresAt).toLocaleString(
              view.language === "sv" ? "sv-SE" : "en-GB",
              { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm", timeZoneName: "short" },
            )}</time>
          </CardDescription>
        </CardHeader>
        <CardContent className="p-5 sm:px-9 sm:py-7">
          <FieldGroup className="gap-5">
            <div className="flex min-w-0 flex-col gap-1">
              <p>{ui.name} <strong className="[overflow-wrap:anywhere]">{view.name}</strong></p>
              <FieldDescription>
                {ui.nameHint} <a className="underline underline-offset-2" href={"mailto:" + signingEmail}>{ui.contact}</a>
              </FieldDescription>
            </div>
            <FieldDescription>{ui.parties}</FieldDescription>
            <Field orientation="horizontal" className="items-start" data-disabled={!!pending} data-invalid={consentError}>
              <Checkbox ref={checkbox} id="accept" className="mt-0.5 size-5" checked={accepted} disabled={!!pending}
                aria-invalid={consentError} aria-describedby={consentError ? "consent-error" : undefined}
                onCheckedChange={value => { setAccepted(value === true); setConsentError(false); }} />
              <FieldContent>
                <FieldLabel className="cursor-pointer" htmlFor="accept">{acceptanceText(view.language)}</FieldLabel>
                {consentError && <FieldError id="consent-error">{ui.consentError}</FieldError>}
              </FieldContent>
            </Field>
            {error && !declining && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
            <Button type="button" size="lg" disabled={!!pending || !view.name.trim()} aria-busy={pending === "sign"}
              onClick={() => void submit("sign")}>
              {pending === "sign" ? <LoaderCircle data-icon="inline-start" className="animate-spin" aria-hidden /> :
                <PenLine data-icon="inline-start" aria-hidden />}
              {ui.sign}
            </Button>
            <FieldDescription>{ui.next}</FieldDescription>
            <Separator />
            <AlertDialog open={declining} onOpenChange={open => {
              if (inFlight.current) return;
              setDeclining(open);
              setError("");
              if (!open) setReason("");
            }}>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="link" disabled={!!pending}>{ui.decline}</Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="max-h-[92dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
                <AlertDialogHeader>
                  <AlertDialogTitle>{ui.declineConfirm}</AlertDialogTitle>
                  <AlertDialogDescription>
                    <strong className="mb-2 block [overflow-wrap:anywhere]">{view.title} · {view.name}</strong>
                    {ui.declineInfo}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Field data-disabled={!!pending}>
                  <FieldLabel htmlFor="decline-reason">{ui.declineReason}</FieldLabel>
                  <Textarea id="decline-reason" maxLength={500} rows={3} disabled={!!pending} autoComplete="off"
                    value={reason} onChange={event => setReason(event.target.value)} />
                </Field>
                {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={!!pending}>{ui.cancel}</AlertDialogCancel>
                  <AlertDialogAction disabled={!!pending} aria-busy={pending === "decline"} onClick={event => {
                    event.preventDefault();
                    void submit("decline");
                  }}>
                    {pending === "decline" && <LoaderCircle data-icon="inline-start" className="animate-spin" aria-hidden />}
                    {ui.declineAction}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </FieldGroup>
        </CardContent>
      </Card>
    </>
  );
}

function useDocument({ language, session, sha256, signedHash }: SigningView, file: "original" | "signed" | null) {
  const [document, setDocument] = useState<{ url: string; blob: Blob }>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!file) return;
    const controller = new AbortController();
    let blobUrl: string;
    async function load() {
      // The completed copy includes a certificate and must have its own hash.
      // Never use the original's digest as a fallback for a missing receipt.
      const expected = file === "signed" ? signedHash : sha256;
      const mismatch = file === "signed" ? copy[language].signedMismatch : copy[language].mismatch;
      if (!expected || (file === "signed" && expected === sha256)) throw new SigningError(mismatch);
      if (!globalThis.crypto?.subtle) throw new SigningError(copy[language].browser);
      const response = await post(language, { action: "file", session, file }, controller.signal);
      const bytes = await response.arrayBuffer();
      if (!bytes.byteLength || response.headers.get("content-type")?.split(";")[0] !== "application/pdf") {
        throw new SigningError(mismatch);
      }
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      const hex = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
      if (hex !== expected) throw new SigningError(mismatch);
      if (controller.signal.aborted) return;
      const blob = new Blob([bytes], { type: "application/pdf" });
      blobUrl = URL.createObjectURL(blob);
      setDocument({ url: blobUrl, blob });
    }
    // A render can be superseded before the request even starts.
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) return load();
    }).catch(e => {
      if (!controller.signal.aborted) setError(message(language, e));
    });
    return () => {
      controller.abort();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [session, file, language, sha256, signedHash, attempt]);

  return { url: document?.url, blob: document?.blob, error, retry: () => { setError(""); setAttempt(n => n + 1); } };
}

function OriginalDownload({ view }: { view: SigningView }) {
  const ui = copy[view.language];
  const [requested, setRequested] = useState(false);
  const { url, error, retry } = useDocument(view, requested ? "original" : null);
  const link = useRef<HTMLAnchorElement>(null);

  // Only after an explicit request and a successful hash check. Keep a real
  // download link for browsers that block a delayed click after the fetch.
  useEffect(() => { if (url) link.current?.click(); }, [url]);

  if (url) return (
    <Button asChild variant="outline" size="sm">
      <a ref={link} href={url} download={view.filename}><Download aria-hidden />{ui.downloadOriginal}</a>
    </Button>
  );
  const loading = requested && !error;
  return (
    <>
      <Button variant="outline" size="sm" type="button" disabled={loading} onClick={error ? retry : () => setRequested(true)}>
        {loading ? <LoaderCircle aria-hidden className="animate-spin" /> : <Download aria-hidden />}
        {ui.downloadOriginal}
      </Button>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    </>
  );
}

function Review(props: ReviewProps) {
  const { view } = props;
  const { title, filename, language, completed, signed } = view;
  const ui = copy[language];
  const { url, blob, error, retry } = useDocument(view, completed ? "signed" : "original");
  const download = completed ? filename.replace(/\.pdf$/i, "") + (language === "en" ? "-signed.pdf" : "-signerat.pdf") : filename;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [signed]);

  return (
    <div className="mx-auto flex w-full max-w-[52rem] flex-col gap-5">
      <AgreementPaper header={<>
        {signed ? (
          <div className="flex flex-col gap-2" role="status">
            <div className="flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700" aria-hidden>
              <CircleCheck />
            </div>
            <h1 ref={heading} tabIndex={-1} className="text-2xl">{completed ? ui.done : ui.pending}</h1>
            <p className="break-words font-medium">{title}</p>
            <h2 className="mt-2 text-base">{ui.afterSigning}</h2>
            <CardDescription>{completed ? ui.doneInfo : ui.pendingInfo}</CardDescription>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
              <p className="flex min-w-0 items-center gap-2">
                <ShieldCheck className="size-4 shrink-0" aria-label={ui.verified} />
                <span className="[overflow-wrap:anywhere]">{ui.recipient(view.name)}</span>
              </p>
              <Badge variant="secondary">{ui.deadline}&nbsp;<time dateTime={view.expiresAt}>
                {new Date(view.expiresAt).toLocaleDateString(language === "sv" ? "sv-SE" : "en-GB",
                  { day: "numeric", month: "short", timeZone: "Europe/Stockholm" }).replace(/\.$/, "")}
              </time></Badge>
            </div>
            <h1 ref={heading} tabIndex={-1} className={agreementTitleStyle}>{title}</h1>
            <CardDescription>{ui.reviewHelp}</CardDescription>
          </>
        )}
        {!!view.participants?.length && (
          <div className="flex flex-col gap-1 pt-2 text-sm">
            <p id="participants" className="font-medium">{ui.participants}</p>
            <ul aria-labelledby="participants" className="flex flex-wrap gap-x-5 gap-y-2">
              {view.participants.map(({ name, signed }, i) => (
                <li key={i} className="flex min-w-0 items-center gap-2">
                  <span className="[overflow-wrap:anywhere]">{name}</span>
                  <Badge className="shrink-0" variant={signed ? "secondary" : "outline"}>
                    {signed ? ui.signed : ui.waiting}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </>}>
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
            <Button className="mt-3" variant="outline" type="button" onClick={retry}>{ui.retry}</Button>
          </Alert>
        ) : !url || !blob ? (
          <div role="status"><p className="mb-3 text-sm text-muted-foreground">{ui.loading}</p><Skeleton className="h-16" /></div>
        ) : (
          <AgreementReader key={signed ? "receipt" : "review"} startCollapsed={signed}
            language={language} file={blob} text={completed ? undefined : view.readingText} format={view.format}
            controls={<>
              <Button variant={completed ? "default" : "outline"} size="sm" asChild>
                <a href={url} download={download}>
                  <Download data-icon="inline-start" aria-hidden />{completed ? ui.downloadSigned : ui.download}
                </a>
              </Button>
              {completed && <OriginalDownload view={view} />}
            </>} />
        )}
      </AgreementPaper>
      {!signed && !completed && url && blob && <Signature {...props} />}
      {url && blob && (
        <details className="text-sm text-muted-foreground">
          <summary className="cursor-pointer">{ui.technical}</summary>
          <dl className="mt-3 flex flex-col gap-1 text-xs">
            {completed && <>
              <dt>{ui.signedChecksum}</dt>
              <dd className="mb-2 break-all"><code>{view.signedHash}</code></dd>
            </>}
            <dt>{ui.checksum}</dt>
            <dd className="break-all"><code>{view.sha256}</code></dd>
          </dl>
        </details>
      )}
    </div>
  );
}

export function DocumentReview(props: ReviewProps) {
  // Remount the preview when a receipt becomes available so its download
  // can never point at the previous (unsigned) blob.
  const { completed, sha256, signedHash } = props.view;
  return <Review key={completed ? `signed-${signedHash}-${sha256}` : `original-${sha256}`} {...props} />;
}
