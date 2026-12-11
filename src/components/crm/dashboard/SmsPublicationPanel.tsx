"use client";

import { useState } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/button";
import { crmErrorMessage, crmFetchJson } from "@/lib/crm/fetcher";
import type { ReplyGroup } from "@/lib/crm/reply-inbox";
import type { SmsPublicationState } from "@/lib/crm/sms-publication";
import { describeReviewReason } from "../property/PropertyContentReview";

const endpoint = "/api/crm/replies/property-update/publication";
function request(body: Record<string, unknown>) {
  return crmFetchJson<SmsPublicationState>(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

export function SmsPublicationPanel({ group, propertyId, proof, objection, consentMessageId, hasSelection, revision, onBusy, onChanged }: {
  group: ReplyGroup; propertyId: string; proof?: string; objection?: string; consentMessageId?: string; hasSelection: boolean; revision: number;
  onBusy: (busy: boolean) => void; onChanged: () => void;
}) {
  const scope = { ownerId: group.ownerId, phone: group.phone, propertyId, messageIds: group.sms.map((m) => m.id) };
  const { data: images } = useSWR<{ id: string }[]>(`/api/crm/properties/${propertyId}/images`);
  const { data, error: loadError, mutate } = useSWR([endpoint, scope, revision, images?.map((im) => im.id)], () => request({ ...scope, action: "check" }), {
    refreshInterval: (state) => state?.reviewStatus === "checking" || (state?.reviewStatus === "pending" && state.imageCount > 0) ? 3000 : 0, shouldRetryOnError: false,
  });
  const [action, setAction] = useState("");
  const [error, setError] = useState("");
  const [showConsent, setShowConsent] = useState(false);
  const [messageId, setMessageId] = useState("");
  const sms = group.sms.find((m) => m.id === messageId);
  async function act(kind: "review" | "consent" | "publish") {
    if (!data || action) return;
    setAction(kind); onBusy(true); setError("");
    try {
      const result = await request({ ...scope, action: kind, ...(kind === "review" ? {} : { version: kind === "consent" ? data.consentVersion : data.version, proof }),
        ...(kind === "consent" ? { messageId } : {}) });
      await mutate(result, false);
      setShowConsent(false);
      onChanged();
    } catch (e) {
      setError(crmErrorMessage(e));
      await mutate().catch(() => undefined);
    } finally { setAction(""); onBusy(false); }
  }
  const link = `/crm/properties?id=${encodeURIComponent(propertyId)}`;
  const busy = !!action || hasSelection;
  return <section className="space-y-3 rounded-lg border p-3 text-sm" aria-label="Publicering på hemsidan">
    <h3 className="font-semibold">Publicering på hemsidan</h3>
    {loadError ? <p role="alert">{crmErrorMessage(loadError)} <button className="underline" onClick={() => void mutate().catch(() => undefined)}>Försök igen</button></p>
      : !data ? <p role="status">Kontrollerar bostaden…</p> : <>
        {objection && <p className="rounded bg-amber-50 p-2" role="alert">Uthyrarens besked behöver klarläggas före publicering. ”{objection}”</p>}
        <p className="font-medium">{data.live ? "Publicerad på hemsidan" : objection || data.blockers.length ? "Återstår före publicering" : hasSelection ? "Kontrollera igen när ändringarna är sparade" : !proof ? "Inväntar granskning av sms" : data.intake.length ? "Kan publiceras med nuvarande uppgifter" : "Redo för publicering"}</p>
        {data.blockers.length > 0 && <ul className="list-disc space-y-1 pl-5">{data.blockers.map((reason) => <li key={reason}>{describeReviewReason(reason).message}</li>)}</ul>}
        {data.intake.length > 0 && <p className="text-xs text-muted-foreground">Öppna frågor i bostadsintaget: {data.intake.join(" · ")}</p>}
        <p className="text-xs text-muted-foreground">{data.imageCount} {data.imageCount === 1 ? "bild" : "bilder"} · {data.consent ? "Medgivande registrerat" : "Medgivande saknar registrering"} · {data.reviewed ? "Text och bilder godkända" : "Text och bilder inväntar godkänd kontroll"}</p>
        {data.description && <details><summary className="cursor-pointer">Visa annonstext</summary><p className="mt-1 whitespace-pre-line">{data.description}</p></details>}
        <div className="flex flex-wrap items-center gap-3">
          <a target="_blank" rel="noreferrer" className="underline" href={link}>Öppna bostadskortet i ny flik</a>
          <button type="button" className="text-xs underline" disabled={!!action} onClick={() => void mutate().catch(() => undefined)}>Hämta aktuell status</button>
          {data.live && data.slug && <a className="underline" target="_blank" rel="noreferrer" href={`/boenden/${encodeURIComponent(data.slug)}`}>Visa annonsen</a>}
        </div>
        {!data.consent && !data.live && !objection && !showConsent && <Button variant="outline" size="sm" disabled={busy || !proof} onClick={() => { setMessageId(consentMessageId || ""); setShowConsent(true); }}>{consentMessageId ? "Granska medgivandet från sms" : "Registrera medgivande från sms"}</Button>}
        {showConsent && <div className="space-y-2 rounded bg-nordic-50 p-3">
          <label className="block font-medium">Vilket sms ger medgivande till webbpublicering av den här bostaden?
            <select className="mt-2 block w-full rounded border p-2 font-normal" value={messageId} onChange={(e) => setMessageId(e.target.value)}>
              <option value="">Välj uthyrarens sms</option>
              {group.sms.map((m) => <option key={m.id} value={m.id}>{m.body}</option>)}
            </select>
          </label>
          {sms && <div className="space-y-1 text-xs">{sms.repliedTo && <p>Föregående sms från StayOnSite: {sms.repliedTo.body}</p>}<p className="whitespace-pre-line">Uthyrarens svar: ”{sms.body}”</p></div>}
          <Button size="sm" disabled={busy || !sms || !proof} onClick={() => act("consent")}>{action === "consent" ? "Sparar…" : "Bekräfta och spara medgivandet"}</Button>
        </div>}
        {!data.live && data.imageCount > 0 && !data.reviewed && <Button variant="outline" size="sm" disabled={busy || data.reviewStatus === "checking"} onClick={() => act("review")}>{action === "review" ? "Kontrollerar…" : "Kontrollera text och bilder"}</Button>}
        {data.websiteIntake && !data.live && <p className="text-xs text-muted-foreground">Vid publicering får uthyraren ett sms om bostadslänken inte redan har skickats.</p>}
        {data.publicationSms && !data.blockers.length && !objection && <p className="rounded bg-nordic-50 p-2 text-xs">Sms som köas till {data.publicationSms.phone} när du publicerar: ”{data.publicationSms.body}”</p>}
        {!data.live && <div><Button size="sm" disabled={busy || !proof || !!objection || !!data.blockers.length} onClick={() => act("publish")}>
          {action === "publish" ? "Publicerar…" : data.publicationSms ? "Publicera och köa länk-sms" : "Publicera på hemsidan"}
        </Button></div>}
    </>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
  </section>;
}
