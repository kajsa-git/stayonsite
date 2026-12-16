"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { ArrowRight, CircleCheck, Clock, LoaderCircle, LockKeyhole, Mail, MailCheck, Phone, Unlink, type LucideIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Skeleton } from "@/components/ui/skeleton";
import { COMPANY_FACTS } from "@/data/constants";
import type { Language, SigningView } from "@/lib/crm/contracts/types";
import { copy, signingEmail } from "./copy";
import { message, post, SigningError } from "./request";
import { verificationCopy } from "./verification-copy";
import { DocumentReview } from "./DocumentReview";

function StepIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-secondary text-primary" aria-hidden>
      <Icon />
    </div>
  );
}

function VerifyEmail({ token, lang, expired, onVerified }: {
  token: string;
  lang: Language;
  expired: boolean;
  onVerified: (view: SigningView) => void;
}) {
  const ui = copy[lang];
  const text = verificationCopy[lang];
  const [delivery, setDelivery] = useState<"expired" | "existing" | "sending" | "sent" | "reused" | "waiting" | "failed" | "invalid">(
    expired ? "expired" : "sending",
  );
  const requested = useRef(false);
  const resendAt = useRef(0);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const entering = delivery !== "expired";
  const pending = delivery === "sending" || verifying;
  const coolingDown = seconds > 0;

  const requestCode = useCallback(async (automatic: boolean) => {
    try {
      const response = await post(lang, automatic
        ? { action: "request", token, automatic: true }
        : { action: "request", token });
      const { reused, retryAfter } = await response.json();
      const wait = Number.isFinite(retryAfter) ? Math.max(0, Math.ceil(retryAfter)) : 60;
      resendAt.current = Date.now() + wait * 1000;
      setSeconds(wait);
      setDelivery(reused ? "reused" : "sent");
    } catch (e) {
      if (automatic && e instanceof SigningError && e.retryAfter !== undefined) {
        resendAt.current = Date.now() + e.retryAfter * 1000;
        setSeconds(e.retryAfter);
        setDelivery("waiting");
        return;
      }
      setDelivery(e instanceof SigningError && e.status === 410 ? "invalid" : "failed");
      setError(message(lang, e));
    }
  }, [lang, token]);

  useEffect(() => {
    if (expired) return;
    // One automatic request per link, even when Strict Mode replays effects.
    function whenVisible() {
      if (requested.current || document.visibilityState !== "visible" || document.hidden ||
        ("prerendering" in document && document.prerendering)) return;
      requested.current = true;
      void requestCode(true);
    }
    whenVisible();
    document.addEventListener("visibilitychange", whenVisible);
    document.addEventListener("prerenderingchange", whenVisible);
    return () => {
      document.removeEventListener("visibilitychange", whenVisible);
      document.removeEventListener("prerenderingchange", whenVisible);
    };
  }, [expired, requestCode]);

  useEffect(() => {
    if (error && entering && !pending && !code) document.getElementById("code")?.focus();
  }, [code, entering, error, pending]);

  useEffect(() => {
    if (!coolingDown) return;
    const update = () => setSeconds(Math.max(0, Math.ceil((resendAt.current - Date.now()) / 1000)));
    const timer = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [coolingDown]);

  function resend() {
    if (pending || coolingDown) return;
    setCode("");
    setError("");
    setDelivery("sending");
    void requestCode(false);
  }

  async function verify() {
    if (pending || code.length !== 6) return;
    setError("");
    setVerifying(true);
    try {
      const response = await post(lang, { action: "verify", token, code });
      onVerified(await response.json());
    } catch (e) {
      if (e instanceof SigningError && e.status === 410) setDelivery("invalid");
      setCode("");
      setError(message(lang, e));
    } finally {
      setVerifying(false);
    }
  }

  if (delivery === "waiting") {
    const countdown = seconds > 60 ? Math.floor(seconds / 60) + " min " + seconds % 60 + " s" : seconds + " s";
    return (
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <StepIcon icon={Clock} />
          <h1 className="text-2xl">{ui.verify}</h1>
          <CardDescription role="status">{coolingDown ? ui.codeWait : ui.codeReady}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" className="w-full" size="lg" disabled={coolingDown} onClick={resend}>
            <Mail aria-hidden />{ui.resend}{coolingDown && " (" + countdown + ")"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (delivery === "invalid") return (
    <Card className="mx-auto max-w-md" role="alert">
      <CardHeader>
        <StepIcon icon={Unlink} />
        <h1 className="text-2xl">{text.invalid}</h1>
        <CardDescription>{text.newLink}</CardDescription>
      </CardHeader>
    </Card>
  );

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <StepIcon icon={entering ? MailCheck : LockKeyhole} />
        <h1 className="text-2xl">{entering ? ui.enter : ui.verify}</h1>
        <CardDescription role="status">{delivery === "expired" ? ui.session : text[delivery]}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={e => { e.preventDefault(); if (entering) void verify(); else resend(); }}>
          <FieldGroup className="gap-4">
            {entering && (
              <Field>
                <FieldLabel htmlFor="code">{ui.code}</FieldLabel>
                <InputOTP id="code" maxLength={6} value={code} autoFocus inputMode="numeric"
                  autoComplete="one-time-code" pattern={REGEXP_ONLY_DIGITS} disabled={verifying}
                  aria-describedby={error ? "code-help code-error" : "code-help"}
                  pasteTransformer={value => value.replace(/[\s-]/g, "")}
                  onChange={value => { setError(""); setCode(value); }}>
                  <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map(i => <InputOTPSlot key={i} index={i} className="w-9 sm:w-10" />)}
                  </InputOTPGroup>
                </InputOTP>
                <FieldDescription id="code-help">{text.help}</FieldDescription>
              </Field>
            )}
            {error && <Alert id="code-error" variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
            <Button type="submit" size="lg" disabled={pending || (entering && code.length !== 6)}>
              {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : entering ? <ArrowRight aria-hidden /> : <Mail aria-hidden />}
              {entering ? ui.open : ui.request}
            </Button>
            {entering ? (
              <Button type="button" variant="link" disabled={pending || coolingDown} onClick={resend}>
                {ui.resend}{coolingDown && ` (${seconds} s)`}
              </Button>
            ) : (
              <Button type="button" variant="link" onClick={() => setDelivery("existing")}>
                {ui.haveCode}
              </Button>
            )}
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter>
        <p className="text-sm text-muted-foreground">{ui.privacy}</p>
      </CardFooter>
    </Card>
  );
}

function SigningFlow({ token, language }: { token: string; language: Language }) {
  const [view, setView] = useState<SigningView | null>(null);
  const [expired, setExpired] = useState(false);
  const [declined, setDeclined] = useState<Language>();
  const lang = view?.language ?? declined ?? language;
  const ui = copy[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `StayOnSite · ${ui.heading}`;
  }, [lang, ui.heading]);

  // Clear the private PDF and details after the short signing session, even
  // if the tab was suspended while the recipient was reading elsewhere.
  const session = view?.session;
  useEffect(() => {
    if (!session) return;
    const duration = 20 * 60 * 1000;
    const deadline = Date.now() + duration;
    const expire = () => { setExpired(true); setView(null); };
    const check = () => { if (Date.now() >= deadline) expire(); };
    const timer = window.setTimeout(expire, duration);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
    };
  }, [session]);

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:gap-8 sm:px-8 sm:py-10">
      <header className="flex items-center justify-center gap-4">
        <img src="/stayonsite-logo.png" alt="StayOnSite" width="136" height="36" />
        <span className="border-l border-input pl-4 text-sm font-medium text-muted-foreground">{ui.heading}</span>
      </header>
      {!/^[A-Za-z0-9_-]{43}$/.test(token) || declined ? (
        <Card className="mx-auto max-w-md" role="status">
          <CardHeader>
            <StepIcon icon={declined ? CircleCheck : Unlink} />
            <h1 className="text-2xl">{declined ? ui.declined : ui.invalid}</h1>
            <CardDescription>{declined ? ui.declinedInfo : ui.invalidHelp}</CardDescription>
          </CardHeader>
        </Card>
      ) : view ? (
        <DocumentReview view={view} onSigned={next => setView(current => current?.session === view.session ? next : current)}
          onDeclined={() => { setView(null); setDeclined(lang); }} />
      ) : (
        <div className="sm:pt-[6vh]">
          <VerifyEmail token={token} lang={lang} expired={expired} onVerified={setView} />
        </div>
      )}
      <footer className="flex flex-col items-center gap-2 text-center text-sm text-muted-foreground">
        <p>{ui.help}</p>
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          <a className="flex items-center gap-1.5 underline underline-offset-2" href={COMPANY_FACTS.phoneHref}>
            <Phone className="size-4" aria-hidden />{COMPANY_FACTS.phoneDisplay}
          </a>
          <a className="flex items-center gap-1.5 underline underline-offset-2" href={"mailto:" + signingEmail}>
            <Mail className="size-4" aria-hidden />{signingEmail}
          </a>
        </div>
      </footer>
    </main>
  );
}

export function SigningPage() {
  const [link, setLink] = useState<{ token: string; language: Language; id: number } | null>(null);

  useEffect(() => {
    function readLink(change?: HashChangeEvent) {
      const token = location.hash.slice(1);
      const language = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "sv";
      // Keep secrets in memory only. Neither Next nor the web server needs a
      // token in a request URL, including during client-side navigation.
      if (token) history.replaceState(null, "", location.pathname + location.search);
      setLink(previous => previous && !change && !token ? previous : {
        token, language, id: (previous?.id ?? 0) + 1,
      });
    }
    readLink();
    window.addEventListener("hashchange", readLink);
    return () => window.removeEventListener("hashchange", readLink);
  }, []);

  if (!link) return <Skeleton className="mx-auto mt-24 h-72 w-10/12 max-w-md" />;
  return <SigningFlow key={link.id} token={link.token} language={link.language} />;
}
