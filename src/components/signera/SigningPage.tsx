"use client";

import { useEffect, useState } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { ArrowRight, CircleCheck, LoaderCircle, LockKeyhole, Mail, MailCheck, Unlink } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Skeleton } from "@/components/ui/skeleton";
import type { Language, SigningView } from "@/lib/crm/contracts/types";
import { copy } from "./copy";
import { message, post } from "./request";
import { DocumentReview } from "./DocumentReview";

function VerifyEmail({ token, lang, expired, onVerified }: {
  token: string;
  lang: Language;
  expired: boolean;
  onVerified: (view: SigningView) => void;
}) {
  const ui = copy[lang];
  const [entering, setEntering] = useState(false);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState<"request" | "verify" | null>(null);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (error && entering && !pending && !code) document.getElementById("code")?.focus();
  }, [code, entering, error, pending]);

  useEffect(() => {
    if (!seconds) return;
    const timeout = window.setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => window.clearTimeout(timeout);
  }, [seconds]);

  async function submit(action: "request" | "verify") {
    if (pending || (action === "request" ? seconds > 0 : code.length !== 6)) return;
    setError("");
    setPending(action);
    try {
      if (action === "request") {
        await post(lang, { action, token });
        setSeconds(60);
        setEntering(true);
      } else {
        const response = await post(lang, { action, token, code });
        onVerified(await response.json());
      }
      setCode("");
    } catch (e) {
      if (action === "verify") setCode("");
      setError(message(lang, e));
    } finally {
      setPending(null);
    }
  }

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-secondary text-primary" aria-hidden>
          {entering ? <MailCheck /> : <LockKeyhole />}
        </div>
        <h1 className="text-2xl">{entering ? ui.enter : ui.verify}</h1>
        <CardDescription>{entering ? ui.enterHelp : expired ? ui.session : ui.verifyHelp}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={e => { e.preventDefault(); void submit(entering ? "verify" : "request"); }}>
          <FieldGroup className="gap-4">
            {entering && (
              <Field>
                <FieldLabel htmlFor="code">{ui.code}</FieldLabel>
                <InputOTP id="code" maxLength={6} value={code} autoFocus inputMode="numeric"
                  autoComplete="one-time-code" pattern={REGEXP_ONLY_DIGITS} disabled={!!pending}
                  pasteTransformer={text => text.replace(/\s/g, "")}
                  onChange={value => { setError(""); setCode(value); }}>
                  <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map(i => <InputOTPSlot key={i} index={i} className="w-9 sm:w-10" />)}
                  </InputOTPGroup>
                </InputOTP>
              </Field>
            )}
            {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
            <Button type="submit" size="lg" disabled={!!pending || (entering && code.length !== 6)}>
              {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : entering ? <ArrowRight aria-hidden /> : <Mail aria-hidden />}
              {entering ? ui.open : ui.request}
            </Button>
            {entering ? (
              <Button type="button" variant="link" disabled={!!pending || seconds > 0} onClick={() => submit("request")}>
                {ui.resend}{seconds > 0 && ` (${seconds} s)`}
              </Button>
            ) : (
              <Button type="button" variant="link" disabled={!!pending} onClick={() => { setEntering(true); setError(""); }}>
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
  const [declined, setDeclined] = useState(false);
  const lang = view?.language ?? language;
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
            {declined ? <CircleCheck aria-hidden /> : <Unlink aria-hidden />}
            <h1 className="text-2xl">{declined ? ui.declined : ui.invalid}</h1>
            <CardDescription>{declined ? ui.declinedInfo : ui.invalidHelp}</CardDescription>
          </CardHeader>
        </Card>
      ) : view ? (
        <DocumentReview view={view} onSigned={setView} onDeclined={() => { setView(null); setDeclined(true); }} />
      ) : (
        <div className="sm:pt-[6vh]">
          <VerifyEmail token={token} lang={lang} expired={expired} onVerified={setView} />
        </div>
      )}
      <footer className="text-center text-sm text-muted-foreground">{ui.help}</footer>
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
