"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, Download, LoaderCircle, PenLine, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { acceptanceText, type SigningView } from "@/lib/crm/contracts/types";
import { AgreementReader } from "./AgreementReader";
import { copy } from "./copy";
import { message, post, SigningError } from "./request";

type ReviewProps = {
  view: SigningView;
  onSigned: (view: SigningView) => void;
  onDeclined: () => void;
};

function normalise(name: string) {
  return name.trim().replace(/\s+/g, " ").normalize().toLowerCase();
}

function Signature({ view, onSigned, onDeclined }: ReviewProps) {
  const ui = copy[view.language];
  const [name, setName] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [touched, setTouched] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const valid = normalise(name) === normalise(view.name);
  const wrongName = touched && !!name.trim() && !valid;

  async function submit(action: "decline" | "sign") {
    if (pending || (action === "sign" && !(valid && accepted))) return;
    setError("");
    setPending(true);
    try {
      const { session, language, sha256 } = view;
      if (action === "sign") {
        const response = await post(language, { action, session, sha256, name: name.trim(), accepted: true });
        const next: SigningView = await response.json();
        if (!next.completed && next.sha256 === sha256) {
          next.readingText = view.readingText;
          next.format = view.format;
        }
        onSigned(next);
      } else {
        await post(language, { action, session });
        onDeclined();
      }
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(message(view.language, e));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="overflow-hidden rounded-2xl">
      <CardHeader className="gap-1 bg-primary/5 p-5 sm:px-9 sm:py-6">
        <h2 className="flex items-center gap-2 text-xl"><PenLine className="size-5" aria-hidden />{ui.signing}</h2>
        <CardDescription>
          {ui.deadline} <time dateTime={view.expiresAt}>{new Date(view.expiresAt).toLocaleString(
            view.language === "sv" ? "sv-SE" : "en-GB",
            { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" },
          )}</time>
        </CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-9">
        <FieldGroup className="gap-5">
          <Field data-invalid={wrongName}>
            <FieldLabel htmlFor="full-name">{ui.name}</FieldLabel>
            <Input id="full-name" maxLength={100} value={name} disabled={pending}
              autoComplete="off" aria-invalid={wrongName} aria-describedby={wrongName ? "hint name-error" : "hint"}
              onBlur={() => setTouched(true)} onChange={event => setName(event.target.value)} />
            <FieldDescription id="hint">
              {ui.nameHint} <strong className="break-words">{view.name}</strong>.
            </FieldDescription>
          </Field>
          <Field orientation="horizontal" className="items-start">
            <Checkbox id="accept" className="mt-0.5" checked={accepted} disabled={pending}
              onCheckedChange={value => setAccepted(value === true)} />
            <FieldLabel className="cursor-pointer" htmlFor="accept">{acceptanceText(view.language)}</FieldLabel>
          </Field>
          {/* Name validation runs on blur. Keep the consent target still between touch and click. */}
          {wrongName && <p id="name-error" className="text-sm text-destructive" role="alert">{ui.wrongName}</p>}
          <FieldDescription>{ui.parties}</FieldDescription>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          {pending ? <LoaderCircle aria-label={ui.heading} className="mx-auto animate-spin" /> :
            (["sign", "decline"] as const).map(action => {
              const sign = action === "sign";
              return (
                <AlertDialog key={action}>
                  <AlertDialogTrigger asChild>
                    <Button type="button" size="lg" variant={sign ? "default" : "link"} disabled={sign && !(valid && accepted)}>
                      {sign && <PenLine aria-hidden />}{sign ? ui.sign : ui.decline}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{sign ? ui.signConfirm : ui.declineConfirm}</AlertDialogTitle>
                      <AlertDialogDescription>
                        <strong className="mb-2 block break-words">{view.title} · {view.name}</strong>
                        {sign ? ui.signInfo : ui.declineInfo}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{ui.cancel}</AlertDialogCancel>
                      <AlertDialogAction onClick={() => submit(action)}>
                        {sign ? ui.signAction : ui.declineAction}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              );
            })}
        </FieldGroup>
      </CardContent>
    </Card>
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
    <Button asChild variant="outline">
      <a ref={link} href={url} download={view.filename}><Download aria-hidden />{ui.downloadOriginal}</a>
    </Button>
  );
  const loading = requested && !error;
  return (
    <>
      <Button variant="outline" type="button" disabled={loading} onClick={error ? retry : () => setRequested(true)}>
        {loading ? <LoaderCircle aria-hidden className="animate-spin" /> : <Download aria-hidden />}
        {loading ? ui.loading : ui.downloadOriginal}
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
      {signed && (
        <Card className="min-w-0 rounded-2xl" role="status">
          <CardHeader>
            <CircleCheck aria-hidden className="mb-2 size-8 text-primary" />
            <h1 ref={heading} tabIndex={-1} className="text-2xl">{completed ? ui.done : ui.pending}</h1>
            <CardDescription>{completed ? ui.doneInfo : ui.pendingInfo}</CardDescription>
          </CardHeader>
          {completed && url && (
            <CardContent className="flex flex-col gap-3">
              <Button asChild size="lg" className="w-full">
                <a href={url} download={download}><Download aria-hidden />{ui.downloadSigned}</a>
              </Button>
              <OriginalDownload view={view} />
            </CardContent>
          )}
        </Card>
      )}
      <Card className="min-w-0 overflow-hidden rounded-2xl border-t-4 border-t-accent">
        <CardHeader className="gap-1.5 border-b p-5 sm:px-9 sm:py-7">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0" aria-hidden /><span className="break-words">{ui.verified} · {view.name}</span>
          </div>
          {signed ? <h2 className="break-words text-xl">{title}</h2> :
            <h1 ref={heading} tabIndex={-1} className="break-words text-2xl leading-tight outline-none sm:text-3xl">{title}</h1>}
          {!signed && <CardDescription className="leading-relaxed">{ui.reviewHelp}</CardDescription>}
        </CardHeader>
        <CardContent className="flex min-w-0 flex-col gap-5 p-5 sm:px-9 sm:py-7">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
              <Button className="mt-3" variant="outline" type="button" onClick={retry}>{ui.retry}</Button>
            </Alert>
          ) : !url || !blob ? (
            <div role="status"><p className="mb-3 text-sm text-muted-foreground">{ui.loading}</p><Skeleton className="h-64" /></div>
          ) : (
            <>
              <AgreementReader language={language} file={blob} text={completed ? undefined : view.readingText} format={view.format}
                controls={!completed && <Button variant="outline" size="sm" asChild>
                  <a href={url} download={download}><Download aria-hidden />{ui.download}</a>
                </Button>} />
              {completed && (
                <details className="text-xs text-muted-foreground">
                  <summary className="cursor-pointer">{ui.signedChecksum}</summary>
                  <code className="mt-2 block break-all">{view.signedHash}</code>
                </details>
              )}
              <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer">{ui.checksum}</summary>
                <code className="mt-2 block break-all">{view.sha256}</code>
              </details>
            </>
          )}
        </CardContent>
      </Card>
      {!signed && url && blob && <Signature {...props} />}
    </div>
  );
}

export function DocumentReview(props: ReviewProps) {
  // Remount the preview when a receipt becomes available so its download
  // can never point at the previous (unsigned) blob.
  const { completed, sha256, signedHash } = props.view;
  return <Review key={completed ? `signed-${signedHash}-${sha256}` : `original-${sha256}`} {...props} />;
}
