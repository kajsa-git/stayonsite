"use client";

import { useEffect, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { crmErrorMessage, crmFetchJson, swrFetcher } from "@/lib/crm/fetcher";
import type { PropertyWithOwner } from "@/lib/crm/owners";
import type { ReplyGroup } from "@/lib/crm/reply-inbox";
import { smsFieldLabels, type SmsField, type SmsPreview } from "@/lib/crm/sms-property-facts";
import { PropertyImages } from "../property/PropertyImages";
import { PropertyEditForm } from "../property/PropertyEditForm";
import { SmsPublicationPanel } from "./SmsPublicationPanel";

const endpoint = "/api/crm/replies/property-update";
const overview: SmsField[] = ["bedrooms", "beds", "squareMeters", "bathrooms", "egetBoende", "furnished", "moveInFrom", "rentIn"];
function display(value: string | number | boolean | null) {
  if (value == null || value === "") return "Ej angivet";
  if (typeof value === "boolean") return value ? "Ja" : "Nej";
  return typeof value === "number" ? value.toLocaleString("sv-SE") : value;
}

function ObjectReview({ property, group, onChanged, busy, onBusy }: {
  property: PropertyWithOwner; group: ReplyGroup; onChanged: () => void; busy: boolean; onBusy: (busy: boolean) => void;
}) {
  const [preview, setPreview] = useState<SmsPreview | null>(null);
  const [selected, setSelected] = useState<SmsField[]>([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [revision, setRevision] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const scope = { propertyId: property.id, ownerId: group.ownerId, phone: group.phone, messageIds: group.sms.map((m) => m.id) };
  const body = JSON.stringify(scope);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await crmFetchJson<SmsPreview>(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: controller.signal });
        if (!controller.signal.aborted) { setPreview(result); setSelected(result.changes.map((c) => c.field)); }
      } catch (e) { if (!controller.signal.aborted) setError(crmErrorMessage(e)); }
    }, 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [body, attempt]);

  function reloadProposal() {
    setSaved(""); setPreview(null); setError(""); setSelected([]); setAttempt((n) => n + 1);
  }
  async function approve() {
    if (!selected.length || busy || !preview) return;
    onBusy(true); setError("");
    try {
      const result = await crmFetchJson<{ saved: number }>(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...scope, signature: preview.signature, changes: preview.changes, selected }) });
      setSaved(result.saved === 1 ? "En uppgift sparades på bostadskortet." : `${result.saved} uppgifter sparades på bostadskortet.`);
      setPreview({ ...preview, changes: [] }); setSelected([]); setRevision((n) => n + 1); onChanged();
    } catch (e) { setError(crmErrorMessage(e)); } finally { onBusy(false); }
  }

  async function updateManually(patch: Partial<PropertyWithOwner>) {
    onBusy(true);
    try {
      await crmFetchJson(`/api/crm/properties/${property.id}?manualPublication=1`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      reloadProposal(); setRevision((n) => n + 1); onChanged();
    } catch (e) {
      toast({ title: "Kunde inte spara bostaden", description: crmErrorMessage(e), variant: "destructive" });
      throw e;
    } finally { onBusy(false); }
  }

  if (editing) return <PropertyEditForm property={property} onClose={() => setEditing(false)} onUpdate={updateManually} />;
  return <div className="grid items-start gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
    <div className="min-w-0 space-y-4">
      <section className="rounded-lg border p-3">
        <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">Bostadsuppgifter</h3>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setEditing(true)}>Redigera bostaden</Button></div>
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          {overview.map((field) => <div key={field}><dt className="text-xs text-muted-foreground">{smsFieldLabels[field]}</dt><dd>{display(property[field])}</dd></div>)}
        </dl>
        <details className="mt-3 border-t pt-2"><summary className="cursor-pointer text-xs underline">Fler bostadsuppgifter</summary>
          <dl className="mt-2 grid grid-cols-2 gap-3 text-sm">{(Object.keys(smsFieldLabels) as SmsField[]).filter((f) =>
            !overview.includes(f) && !["address", "postalCode", "city"].includes(f)).map((field) => <div key={field}>
            <dt className="text-xs text-muted-foreground">{field === "notes" ? "Interna anteckningar" : smsFieldLabels[field]}</dt>
            <dd className="whitespace-pre-line break-words">{display(property[field])}</dd></div>)}</dl>
        </details>
      </section>
      <section className="space-y-2 rounded-lg border p-3 text-sm" aria-label="Förslag från sms">
        <h3 className="font-semibold">Förslag från sms</h3>
        <details><summary className="cursor-pointer text-xs underline">Läs sms-tråden</summary>
          {[...group.sms].reverse().map((sms) => <div className="mt-2 border-l-2 pl-2" key={sms.id}>
            {sms.repliedTo && <p className="text-xs text-muted-foreground">{sms.repliedTo.body}</p>}
            <p className="whitespace-pre-line">{sms.body}</p></div>)}
        </details>
        {!preview && !error && <p role="status">Jämför sms med bostadskortet…</p>}
        {saved && <p role="status" className="text-green-800">{saved}</p>}
        {preview?.changes.length === 0 && !saved && <p>Sms:et gav inga nya säkra bostadsuppgifter.</p>}
        {preview?.changes.map((c) => <label key={c.field} className="flex items-start gap-2 border-t pt-2">
          <input type="checkbox" className="mt-1" checked={selected.includes(c.field)} disabled={busy} onChange={(e) => setSelected(e.target.checked ? [...selected, c.field] : selected.filter((field) => field !== c.field))} />
          <span className="min-w-0"><span className="block font-medium">{smsFieldLabels[c.field]}</span>
            <span className="block break-words">{c.field !== "notes" && <>{display(c.before)} → </>}<strong>{display(c.after)}</strong></span>
            {c.field !== "notes" && <span className="block break-words text-xs text-muted-foreground">”{c.quote}”</span>}
          </span></label>)}
        {preview?.reviewFields?.some((f) => selected.includes(f)) && <p className="text-xs text-amber-800">{preview.husReview
          ? "Publiceringen pausas vid ändringen. Efter innehållskontrollen kan du publicera igen här."
          : "De ändrade bostadsuppgifterna granskas på nytt för publicering."}</p>}
        {!!preview?.changes.length && <Button size="sm" disabled={busy || !selected.length} onClick={approve}>Godkänn och spara valda uppgifter</Button>}
        {error && <p className="text-destructive" role="alert">{error} <button className="underline" disabled={busy} onClick={reloadProposal}>Hämta nytt förslag</button></p>}
      </section>
      <SmsPublicationPanel group={group} propertyId={property.id} proof={preview?.publicationProof} objection={preview?.objection} consentMessageId={preview?.consentMessageId}
        hasSelection={!!selected.length || busy} revision={revision} onBusy={onBusy} onChanged={onChanged} />
    </div>
    <div className="min-w-0 rounded-lg border p-3"><PropertyImages propertyId={property.id} /></div>
  </div>;
}

export function SmsPropertyDialog({ group, onClose, onChanged }: { group: ReplyGroup; onClose: () => void; onChanged: () => unknown }) {
  const { data: properties, error, mutate } = useSWR<PropertyWithOwner[]>(`/api/crm/properties?ownerId=${encodeURIComponent(group.ownerId)}`, swrFetcher);
  const { mutate: mutateGlobal } = useSWRConfig();
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState(false);
  const property = properties?.find((p) => p.id === choice) ?? (properties?.length === 1 ? properties[0] : null);
  function refresh() {
    void mutate();
    void mutateGlobal(`/api/crm/owners/${group.ownerId}`);
    void onChanged();
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent closeLabel="Stäng" className="max-h-[92vh] w-[96vw] max-w-5xl overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{property ? property.address || property.publicName || "Bostad utan adress" : "Välj bostad att uppdatera"}</DialogTitle>
        <DialogDescription>{[property?.postalCode, property?.city].filter(Boolean).join(" ")}{property?.city ? " · " : ""}{property?.ownerName || group.name}</DialogDescription>
      </DialogHeader>
      {error && <p role="alert">{crmErrorMessage(error)} <button className="underline" onClick={() => void mutate()}>Försök igen</button></p>}
      {!properties && !error && <p role="status">Hämtar bostadskortet…</p>}
      {properties?.length === 0 && <p>Uthyraren saknar en kopplad bostad i CRM.</p>}
      {properties?.length > 1 && <label className="text-sm font-medium">Vilken bostad gäller sms:et?
        <select className="mt-1 block w-full rounded border p-2" disabled={busy} value={choice} onChange={(e) => setChoice(e.target.value)}>
          <option value="">Välj bostad</option>{properties.map((p) => <option key={p.id} value={p.id}>{[p.address, p.city].filter(Boolean).join(", ") || p.publicName || p.id}</option>)}
        </select></label>}
      {property && <ObjectReview key={JSON.stringify([property.id, group.sms.map((m) => m.id)])} group={group} property={property} onChanged={refresh} busy={busy} onBusy={setBusy} />}
    </DialogContent>
  </Dialog>;
}
