"use client";

// Stämplade affärsvillkor per match: SendOfferDialog — erbjudandet till kund
// (offer_*). Stämplas när det skickas; objektets rentOut kan ändras efteråt utan
// att röra affären. Kundens erbjudandelänk visar ENDAST offer_*-fälten.
// Uthyrarens villkor (promised_*) fylls i vid det skarpa kontraktet — löftes-
// steget togs bort ur matchflödet 2026-07-13 (Kajsas beslut); kolumnerna och
// händelseloggen behålls som kontraktets underlag.

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { swrFetcher } from "@/lib/crm/fetcher";
import type { KalkylScenario } from "@/lib/crm/kalkyl";
import type { MatchEvent, Request } from "@/lib/crm/schema";
import { useState } from "react";
import useSWR from "swr";

// Det matchdialogerna behöver veta — delmängd av MatchingViews MatchRow.
export interface DealTermsMatch {
  id: string;
  propertyId: string;
  status: string;
  sentAt: string | null;
  propertyAddress: string | null;
  propertyCity: string | null;
  propertyRentIn: number | null;
  propertyRentOut: number | null;
  kalkyl: KalkylScenario[] | null;
  offerRentOut: number | null;
  offerStartDate: string | null;
  offerEndDate: string | null;
  offerOngoing: boolean | null;
  offerNote: string | null;
  promisedRentIn: number | null;
  promisedStartDate: string | null;
  promisedEndDate: string | null;
  promisedConditions: string | null;
  promisedAt: string | null;
}

export function formatKr(v: number | null | undefined): string | null {
  return v == null ? null : `${v.toLocaleString("sv-SE")} kr/mån`;
}

export function formatPeriod(start: string | null, end: string | null, ongoing: boolean | null): string | null {
  if (!start && !end && !ongoing) return null;
  const from = start ?? "?";
  return ongoing ? `${from} → tills vidare` : `${from} → ${end ?? "?"}`;
}

export async function patchMatch(id: string, body: Record<string, unknown>): Promise<void> {
  const res = await fetch(`/api/crm/matches/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const result = await res.json().catch(() => ({}));
    throw new Error(result.error || "Kunde inte spara erbjudandet");
  }
}

// Förhandlingshistorik i dialogerna: tidigare stämplingar av samma villkorsgrupp,
// nyast först. Priser/löptid snurrar mellan visning och slutgiltigt avtal —
// här syns vad som erbjöds/lovades när.
function TermsHistory({ matchId, type }: { matchId: string; type: "offer_terms" | "promised_terms" }) {
  const { data: events } = useSWR<MatchEvent[]>(`/api/crm/matches/${matchId}/events`, swrFetcher);
  const rows = (events ?? []).filter((e) => e.type === type);
  if (rows.length === 0) return null;

  const line = (e: MatchEvent): string => {
    const d = (e.data ?? {}) as Record<string, unknown>;
    const kr = typeof d.rentOut === "number" ? d.rentOut : typeof d.rentIn === "number" ? d.rentIn : null;
    const period = d.ongoing
      ? `${d.startDate ?? "?"} → tills vidare`
      : d.startDate || d.endDate
        ? `${d.startDate ?? "?"} → ${d.endDate ?? "?"}`
        : null;
    const extra = (d.note ?? d.conditions) as string | null;
    return [kr != null ? `${kr.toLocaleString("sv-SE")} kr/mån` : "—", period, extra].filter(Boolean).join(" · ");
  };

  return (
    <div className="rounded-md border bg-muted/30 px-3 py-2">
      <p className="text-xs font-medium text-muted-foreground mb-1">
        Historik ({rows.length} {rows.length === 1 ? "stämpling" : "stämplingar"})
      </p>
      <ul className="space-y-0.5 max-h-28 overflow-y-auto">
        {rows.slice(0, 8).map((e) => (
          <li key={e.id} className="text-xs text-muted-foreground">
            <span className="tabular-nums text-nordic-500">{(e.createdAt ?? "").slice(0, 16)}</span> — {line(e)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SendOfferDialog({
  match,
  request,
  onClose,
  onSaved,
}: {
  match: DealTermsMatch | null;
  request: Request;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  // Nycklad på match-id så fälten förifylls om när en annan match öppnas.
  return (
    <Dialog open={!!match} onOpenChange={(o) => !o && !saving && onClose()}>
      {match && (
        <SendOfferForm
          key={match.id}
          match={match}
          request={request}
          saving={saving}
          setSaving={setSaving}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}

function SendOfferForm({
  match,
  request,
  saving,
  setSaving,
  onClose,
  onSaved,
}: {
  match: DealTermsMatch;
  request: Request;
  saving: boolean;
  setSaving: (v: boolean) => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const publishOffer = match.status === "suggested" || (match.status === "sent" && !match.sentAt);
  const isUpdate = !publishOffer && match.offerRentOut != null;
  // Kalkylens Bas-scenario vinner över objektets listpris — samma regel som vinn-flödet.
  const [rentOut, setRentOut] = useState(
    (match.offerRentOut ?? match.kalkyl?.[0]?.rentOut ?? match.propertyRentOut)?.toString() ?? ""
  );
  const [startDate, setStartDate] = useState(match.offerStartDate ?? request.startDate ?? "");
  const [ongoing, setOngoing] = useState(match.offerOngoing ?? !!request.endDateOngoing);
  const [endDate, setEndDate] = useState(match.offerEndDate ?? request.endDate ?? "");
  const [note, setNote] = useState(match.offerNote ?? "");

  async function save() {
    const parsed = parseFloat(rentOut.replace(/\s/g, "").replace(",", "."));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast({ title: "Ange pris till kund (kr/mån)", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await patchMatch(match.id, {
        ...(publishOffer ? { status: "sent" } : {}),
        offerRentOut: parsed,
        offerStartDate: startDate || null,
        offerEndDate: ongoing ? null : endDate || null,
        offerOngoing: ongoing,
        offerNote: note.trim() || null,
      });
      toast({ title: isUpdate ? "Erbjudandet uppdaterat" : "Erbjudande skickat — villkoren stämplade" });
      onSaved();
      onClose();
    } catch (error) {
      toast({ title: error instanceof Error ? error.message : "Kunde inte spara erbjudandet", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{isUpdate ? "Ändra erbjudande till kund" : "Skicka erbjudande till kund"}</DialogTitle>
      </DialogHeader>

      <div className="rounded-md border bg-muted/40 p-3 text-sm">
        <div className="font-medium">{match.propertyAddress ?? "(bostad)"}</div>
        {match.propertyCity && <div className="text-xs text-muted-foreground">{match.propertyCity}</div>}
      </div>

      <div className="space-y-1">
        <Label htmlFor="offer-rent">Pris till kund (kr/mån)</Label>
        <Input
          id="offer-rent"
          type="number"
          value={rentOut}
          onChange={(e) => setRentOut(e.target.value)}
          placeholder="T.ex. 24500"
        />
        {match.propertyRentOut != null && (
          <p className="text-xs text-muted-foreground">
            Objektets listpris: {formatKr(match.propertyRentOut)} — villkoret här låses på affären och påverkas inte
            av senare objektändringar.
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="offer-start">Inflytt</Label>
          <Input id="offer-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="offer-end">Utflytt</Label>
          <Input
            id="offer-end"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            disabled={ongoing}
          />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={ongoing} onCheckedChange={(v) => setOngoing(v === true)} />
        Löpande — tills vidare
      </label>

      <div className="space-y-1">
        <Label htmlFor="offer-note">Notis till kund — t.ex. vad som ingår i just den här affären</Label>
        <Textarea
          id="offer-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="T.ex. städning varannan vecka ingår"
          rows={2}
        />
      </div>

      <TermsHistory matchId={match.id} type="offer_terms" />

      <DialogFooter>
        <Button variant="ghost" onClick={onClose} disabled={saving}>
          Avbryt
        </Button>
        <Button onClick={save} disabled={saving}>
          {saving ? "Sparar…" : isUpdate ? "Spara ändringar" : "Skicka erbjudande"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
