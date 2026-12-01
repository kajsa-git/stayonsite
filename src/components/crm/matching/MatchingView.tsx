"use client";

import { Button } from "@/components/ui/button";
import { usePageTrail } from "@/components/crm/layout/PageTrail";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { matchDetails, matchesDistanceFilter, matchesPropertyFilters, unknownMatchChips, type MatchChip, type MatchSearchFilters } from "@/lib/crm/matching";
import type { KalkylScenario } from "@/lib/crm/kalkyl";
import type { Request } from "@/lib/crm/schema";
import type { PropertyWithOwner } from "@/lib/crm/owners";
import { toast } from "@/components/ui/use-toast";
import { ArrowUpRight, Loader2, Navigation, Pencil, Search, Trash2, X } from "lucide-react";
import { useDistances } from "@/hooks/use-distances";
import { useTranslation } from "@/hooks/use-translation";
import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { MatchScore } from "./MatchScore";
import { KalkylScenarioChips, MatchKalkyl } from "./MatchKalkyl";
import {
  formatKr,
  formatPeriod,
  patchMatch,
  SendOfferDialog,
  type DealTermsMatch,
} from "./DealTermsDialogs";
import { OfferLinkPanel } from "./OfferLinkPanel";
import { QasaSearchPanel } from "./QasaSearchPanel";
import { LandlordAgreementShareDialog, type LandlordShareTarget } from "./LandlordAgreementShareDialog";
import { PropertyDetailModal } from "../property/PropertyDetailModal";
import { PropertyEditModal } from "../property/PropertyEditModal";
import { LandlordLogDialog } from "./LandlordLogDialog";
import { PhoneActions } from "@/components/crm/PhoneActions";
import { formatPhoneSv } from "@/lib/crm/phone-links";
import { swrFetcher } from "@/lib/crm/fetcher";
import { todayStockholm } from "@/lib/crm/date";
import { isRentalReviewDue } from "@/lib/crm/rental-review-date";
import { isOwnerSearchCity, type OwnerSearchLead } from "@/lib/crm/owner-search-leads";
import { OwnerSearchLeads } from "@/components/crm/owner/OwnerSearchLeads";

interface Props {
  request: Request;
  companyName: string;
  companyInvoiceEmail: string | null;
}

interface MatchRow extends DealTermsMatch {
  id: string;
  propertyId: string;
  status: string;
  matchScore: number | null;
  sentExternally: boolean;
  followUpDate: string | null;
  followUpReason: string | null;
  kalkyl: KalkylScenario[] | null;
  propertyAddress: string | null;
  propertyCity: string | null;
  propertyRentIn: number | null;
  propertyRentOut: number | null;
  propertyOwnerId: string | null;
  landlordSignedName: string | null;
  landlordSignedAt: string | null;
  withdrawnAt: string | null;
  withdrawnSentAt: string | null;
}


const fetcher = swrFetcher;

const MATCH_STATUS_LABEL: Record<string, string> = {
  suggested: "Förslag",
  sent: "Skickad",
  withdrawn: "Tillbakadraget",
  accepted: "Accepterad",
  rejected: "Avböjd",
};
const MATCH_STATUS_CLS: Record<string, string> = {
  suggested: "bg-nordic-100 text-nordic-700",
  sent: "bg-blue-100 text-blue-800",
  withdrawn: "bg-amber-100 text-amber-800",
  accepted: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

// Tillbakadraget är ett härlett läge: villkor stämplas bara i skickaögonblicket,
// så stämplade villkor utan sentAt kan bara betyda ett tillbakadraget erbjudande.
function displayStatus(m: MatchRow): string {
  return m.status === "suggested" && m.offerRentOut != null && !m.sentAt ? "withdrawn" : m.status;
}

// Varning på objekt som inte längre är lediga (taget av annan kund el. av marknaden)
const PROP_UNAVAILABLE: Record<string, string> = {
  reserved: "Reserverad",
  rented: "Uthyrd",
  off_market: "Av marknaden",
};

const DEFAULT_MATCH_RADIUS_KM = "30";

export function MatchingView({ request, companyName, companyInvoiceEmail }: Props) {
  const router = useRouter();
  const { t } = useTranslation();
  const matchLabel = `Matchning #${request.requestNumber ?? ""}`.trim();
  usePageTrail(
    [{ label: companyName || "Företag", href: `/crm/company/${request.companyId}` }, { label: matchLabel }],
    { kind: "request", label: `${matchLabel} · ${companyName}`, href: `/crm/matching/${request.id}` },
  );
  const [detailProperty, setDetailProperty] = useState<PropertyWithOwner | null>(null);
  const [confirmAccept, setConfirmAccept] = useState<MatchRow | null>(null);
  const [sendOffer, setSendOffer] = useState<MatchRow | null>(null);
  const [savingExternalSend, setSavingExternalSend] = useState(false);
  // Redigeringsmodalen härleds via id ur SWR-listan (inte en snapshot) — så
  // formuläret resynkas när mutate() hämtat om objektet efter sparning.
  const [editPropertyId, setEditPropertyId] = useState<string | null>(null);
  const [logPropertyId, setLogPropertyId] = useState<string | null>(null);
  const [landlordShare, setLandlordShare] = useState<LandlordShareTarget | null>(null);
  const [wonValue, setWonValue] = useState("");
  const [showCriteria, setShowCriteria] = useState(false);
  // Höger kolumn: våra egna objekt eller Qasa-sök. Qasa-panelen monteras först när
  // fliken öppnas (den söker direkt) och ligger sedan kvar dold → träffarna överlever flikbyte.
  const [source, setSource] = useState<"crm" | "qasa">("crm");
  const [qasaOpened, setQasaOpened] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MatchSearchFilters>({
    q: "",
    // Ort lämnas tom: geografisk avgränsning görs med köravstånd så närliggande
    // orter (t.ex. Oskarshamn för Mönsterås) inte sorteras bort i förväg.
    city: "",
    minBeds: request.persons?.toString() ?? "",
    maxRent: request.budgetMax?.toString() ?? "",
    minRating: "",
    maxKm: DEFAULT_MATCH_RADIUS_KM,
    nearestFirst: true,
    availableOnly: true,
    hideSuggested: false,
    furnished: !!request.furnishedRequired,
    garage: !!request.garageRequired,
    availableDates: false,
    showWeak: false,
  });
  const { data: properties = [], isLoading, mutate: mutateProperties } = useSWR<PropertyWithOwner[]>(`/api/crm/properties?q=`, fetcher);
  const { data: ownerLeads = [], error: ownerLeadsError } = useSWR<OwnerSearchLead[]>("/api/crm/owner-search-leads", fetcher);
  const editProperty = editPropertyId ? (properties.find((p) => p.id === editPropertyId) ?? null) : null;
  const { data: matches = [], mutate: mutateMatches } = useSWR<MatchRow[]>(
    `/api/crm/matches?requestId=${request.id}`,
    fetcher
  );

  const suggestedIds = new Set(matches.map((m) => m.propertyId));
  const today = todayStockholm();
  const needsReview = (p: PropertyWithOwner) => isRentalReviewDue(p, today);
  const matchNeedsReview = (propertyId: string) => {
    const property = properties.find((p) => p.id === propertyId);
    return !!property && needsReview(property);
  };
  // Ett gammalt ledigdatum kan inte bevisa att en uthyrd bostad är ledig.
  const forScoring = (p: PropertyWithOwner) => p.status === "rented" ? { ...p, moveInFrom: null } : p;

  const scored = properties
    .filter((p) => matchesPropertyFilters(p, request, filters, needsReview(p), suggestedIds))
    .map((p) => ({ property: p, ...matchDetails(request, forScoring(p)) }))
    .sort((a, b) => b.score - a.score);

  const isFiltered =
    !!filters.q ||
    !!filters.city ||
    !!filters.minBeds ||
    !!filters.maxRent ||
    !!filters.minRating ||
    !!filters.maxKm ||
    filters.nearestFirst ||
    !filters.availableOnly ||
    filters.hideSuggested ||
    filters.furnished ||
    filters.garage ||
    filters.availableDates ||
    filters.showWeak;

  // Avstånd objekt → förfrågans arbetsplatsadress (kör-avstånd via Google, klient-sidigt).
  const workplaceAddress =
    [request.street, request.postalCode, request.city].filter(Boolean).join(" ") ||
    request.addressQuery ||
    request.city ||
    "";
  const distDests = (() => {
    const byId = new Map<string, string>();
    for (const { property } of scored) {
      // Ort utan gatuadress ger inte ett tillförlitligt avstånd till bostaden.
      if (property.address?.trim()) byId.set(property.id, [property.address, property.postalCode, property.city].filter(Boolean).join(" "));
    }
    for (const m of matches) {
      if (m.propertyAddress?.trim() && !byId.has(m.propertyId)) byId.set(m.propertyId, [m.propertyAddress, m.propertyCity].filter(Boolean).join(" "));
    }
    return [...byId].map(([id, address]) => ({ id, address }));
  })();
  const { results: distances, status: distanceStatus } = useDistances(workplaceAddress, distDests);

  // Avståndsfilter + närmast-sortering appliceras EFTER scored (distanserna
  // hämtas för scored-listan — att filtrera scored på avstånd vore cirkulärt).
  // Okända avstånd behålls även när beräkningen är klar.
  const parsedMaxKm = filters.maxKm ? parseFloat(filters.maxKm) : null;
  const maxMeters = parsedMaxKm != null && Number.isFinite(parsedMaxKm) ? parsedMaxKm * 1000 : null;
  const radiusKm = parsedMaxKm != null && Number.isFinite(parsedMaxKm) ? parsedMaxKm : 30;
  const visible = scored
    // Vid API-fel visar vi de övriga matchkriterierna i stället för en falskt tom
    // lista. Varningen under filtret gör tydligt att radien då inte är applicerad.
    .filter(({ property }) => matchesDistanceFilter(
      maxMeters,
      distanceStatus === "ready",
      property.address?.trim() ? distances[property.id]?.meters ?? null : null,
    ))
    .map(({ property }) => {
      const distance = property.address?.trim() ? distances[property.id] : undefined;
      const result = matchDetails(request, forScoring(property), {
        distanceKm: distance ? distance.meters / 1000 : null,
        radiusKm,
      });
      const unknown = unknownMatchChips(request, property, filters, distance?.meters ?? null);
      const labels = new Set(result.chips.map((chip) => chip.label));
      return {
        property,
        score: result.score,
        chips: [...result.chips, ...unknown.filter((chip) => !labels.has(chip.label))],
        hasUnknown: unknown.length > 0,
      };
    })
    .filter((result) => filters.showWeak || result.score > 0 || result.hasUnknown)
    .sort((a, b) =>
      Number(needsReview(a.property)) - Number(needsReview(b.property)) || (filters.nearestFirst
        ? (distances[a.property.id]?.meters ?? Infinity) - (distances[b.property.id]?.meters ?? Infinity)
        : b.score - a.score)
    );
  const distancesPending = !!workplaceAddress
    && distDests.length > 0
    && (distanceStatus === "idle" || distanceStatus === "loading");
  const distancesUnavailable = distanceStatus === "unavailable" || distanceStatus === "error";

  function resetFilters() {
    setFilters({
      q: "",
      city: "",
      minBeds: "",
      maxRent: "",
      minRating: "",
      maxKm: "",
      nearestFirst: false,
      availableOnly: true,
      hideSuggested: false,
      furnished: false,
      garage: false,
      availableDates: false,
      showWeak: false,
    });
  }

  async function addSuggestion(propertyId: string, score: number): Promise<boolean> {
    try {
      const res = await fetch("/api/crm/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: request.id, propertyId, matchScore: score }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        toast({ title: j.error ?? "Kunde inte lägga till förslag", variant: "destructive" });
        return false;
      }
      mutateMatches();
      toast({ title: "Förslag tillagt" });
      return true;
    } catch {
      toast({ title: "Kunde inte lägga till förslag", variant: "destructive" });
      return false;
    }
  }

  // Skickad/Avböjd/Tillbakadragen här — accept hanteras av acceptMatch (vinst-kaskaden).
  // status → suggested på ett skickat erbjudande = dra tillbaka (servern nollar sentAt).
  async function setMatchStatus(id: string, status: string) {
    try {
      const res = await fetch(`/api/crm/matches/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const result = await res.json().catch(() => ({}));
        toast({ title: result.error || "Kunde inte uppdatera förslaget", variant: "destructive" });
        return;
      }
      mutateMatches();
      toast({
        title:
          status === "sent" ? "Markerat som skickad"
          : status === "suggested" ? "Erbjudandet tillbakadraget"
          : "Förslag avböjt",
      });
    } catch {
      toast({ title: "Kunde inte uppdatera förslaget", variant: "destructive" });
    }
  }

  async function updateExternalSend(id: string, action: "record" | "undo" | "restore") {
    setSavingExternalSend(true);
    try {
      await patchMatch(id, { externalSend: action });
      await mutateMatches();
      toast({ title: t(action === "undo" ? "crm.matching.externalSendUndone" : "crm.matching.sentExternally") });
    } catch (error) {
      toast({
        title: t("crm.matching.externalSendError"),
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setSavingExternalSend(false);
    }
  }

  // Acceptera ett förslag → vunnet objekt + stäng övriga utestående förslag ("hyrde annat objekt")
  async function acceptMatch(m: MatchRow) {
    if (accepting) return;
    setAccepting(true);
    setAcceptError(null);
    const patch = async (url: string, body: unknown) => {
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`${url} → ${res.status}`);
    };
    try {
      // Förfrågan blir won (Avtal) med valt objekt + värde FÖRST — om detta
      // kärnsteg fallerar avbryts hela kaskaden innan något förslag stängts.
      await patch(`/api/crm/requests/${request.id}`, {
        status: "won",
        wonPropertyId: m.propertyId,
        monthlyValue: wonValue ? parseFloat(wonValue) : undefined,
      });
      await patch(`/api/crm/matches/${m.id}`, { status: "accepted", followUpDate: null });
      const others = matches.filter((x) => x.id !== m.id && x.status !== "accepted" && x.status !== "rejected");
      await Promise.all(
        others.map((x) =>
          patch(`/api/crm/matches/${x.id}`, {
            status: "rejected",
            followUpDate: null,
            notes: "Kund valde annat objekt",
          })
        )
      );
      setConfirmAccept(null);
      mutateMatches();
      router.refresh();
      toast({ title: "Affären flyttad till Avtal" });
    } catch (err) {
      setAcceptError(
        "Något gick fel när affären skulle stängas. Kontrollera förslagens status nedan och försök igen."
      );
      mutateMatches();
      router.refresh();
      console.error("acceptMatch failed:", err);
    } finally {
      setAccepting(false);
    }
  }

  async function removeMatch(id: string) {
    await fetch(`/api/crm/matches/${id}`, { method: "DELETE" });
    mutateMatches();
    toast({ title: "Förslag borttaget" });
  }

  // Förmedlingsvillkoren hör till den aktuella matchningen, inte registreringen.
  function shareLandlordLink(m: MatchRow) {
    if (!m.propertyOwnerId) {
      toast({ title: "Objektet saknar uthyrare — koppla en uthyrare först", variant: "destructive" });
      return;
    }
    const p = properties.find((x) => x.id === m.propertyId);
    setLandlordShare({
      ownerId: m.propertyOwnerId,
      requestId: request.id,
      matchId: m.id,
      ownerName: p?.ownerName ?? null,
      ownerPhone: p?.ownerPhone ?? null,
      ownerEmail: p?.ownerEmail ?? null,
    });
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-6">
        <button
          onClick={() => router.push(`/crm/company/${request.companyId}`)}
          className="text-sm text-muted-foreground hover:text-foreground mb-2 block"
        >
          ← {companyName}
        </button>
        <h1 className="text-xl font-bold">Matcha förfrågan #{request.requestNumber}</h1>
        {/* Kriterierna är referens, inte arbetsyta — metarad som chips, hela
            listan bakom "Visa alla kriterier" (ersätter Kriterier-kortet). */}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {[
            [request.street, request.postalCode, request.city].filter(Boolean).join(" ") || request.addressQuery || request.city,
            request.persons && `${request.persons} personer`,
            (request.bedroomsFrom || request.bedroomsTo) &&
              `${request.bedroomsFrom ?? "?"}-${request.bedroomsTo ?? "?"} sovrum`,
            (request.bedsFrom || request.bedsTo) &&
              `${request.bedsFrom ?? "?"}-${request.bedsTo ?? "?"} bäddar`,
            request.budgetMax && `≤ ${request.budgetMax.toLocaleString("sv-SE")} kr`,
            request.projectDurationMonths && `${request.projectDurationMonths} mån`,
            request.startDate,
            (request.billingProjectId ?? request.requestNumber) &&
              `Projekt-id ${request.billingProjectId ?? request.requestNumber}`,
          ]
            .filter(Boolean)
            .map((chip) => (
              <span key={String(chip)} className="rounded-full bg-nordic-100 px-2.5 py-0.5 text-xs text-nordic-700">
                {chip}
              </span>
            ))}
          <button
            onClick={() => setShowCriteria((v) => !v)}
            className="text-xs text-primary-600 underline-offset-2 hover:underline"
          >
            {showCriteria ? "Dölj kriterier" : "Visa alla kriterier"}
          </button>
        </div>
      </div>

      {/* Mobil: en kolumn (affären överst, objektsök under). Desktop: två. */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: affärspanel + current proposals (kriterier bakom toggle i sidhuvudet) */}
        <div className="space-y-6">
          <OfferLinkPanel
            requestId={request.id}
            companyId={request.companyId}
            city={request.city}
            sentCount={matches.filter((m) => m.sentAt != null).length}
            hasAccepted={matches.some((m) => m.status === "accepted") || request.status === "won"}
          />

          {showCriteria && (
          <div className="bg-white rounded-xl border p-4">
            <h2 className="text-sm font-semibold mb-3">Kriterier</h2>
            <dl className="space-y-2 text-sm">
              <Row label="Ort" value={request.city} />
              <Row label="Postnummer" value={request.postalCode} />
              <Row label="Gata / plats" value={request.street} />
              <Row label="Adressökning" value={request.addressQuery} />
              <Row label="Antal personer" value={request.persons?.toString()} />
              <Row
                label="Sovrum"
                value={
                  request.bedroomsFrom || request.bedroomsTo
                    ? `${request.bedroomsFrom ?? "?"}-${request.bedroomsTo ?? "?"}`
                    : undefined
                }
              />
              <Row
                label="Bäddar"
                value={
                  request.bedsFrom || request.bedsTo
                    ? `${request.bedsFrom ?? "?"}-${request.bedsTo ?? "?"}`
                    : undefined
                }
              />
              <Row label="Budget (max)" value={request.budgetMax ? `${request.budgetMax.toLocaleString("sv-SE")} kr/mån` : undefined} />
              <Row label="Projekttid" value={request.projectDurationMonths ? `${request.projectDurationMonths} mån` : undefined} />
              <Row label="Projekt-id faktura" value={request.billingProjectId ?? request.requestNumber?.toString()} />
              <Row label="Möblerat krävs" value={request.furnishedRequired ? "Ja" : undefined} />
              <Row label="Garage krävs" value={request.garageRequired ? "Ja" : undefined} />
              <Row label="Inflytt" value={request.startDate} />
              <Row label="Utflytt" value={request.endDate} />
            </dl>
          </div>
          )}

          <div className="bg-white rounded-xl border p-4">
            {/* Räknaren visar AKTIVA förslag — avböjda ligger kvar i listan som historik
                men ska inte se ut som pågående arbete. */}
            <h2 className="text-sm font-semibold mb-3">
              Förslag ({matches.filter((m) => m.status !== "rejected").length})
              {matches.some((m) => m.status === "rejected") && (
                <span className="ml-1.5 font-normal text-xs text-muted-foreground">
                  · {matches.filter((m) => m.status === "rejected").length} avböjda
                </span>
              )}
            </h2>
            {matches.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">Inga förslag tillagda ännu.</p>
            ) : (
              <div className="space-y-2">
                {matches.map((m) => (
                  <div key={m.id} className="border rounded-lg p-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <button
                          onClick={() => setEditPropertyId(m.propertyId)}
                          className="font-medium truncate text-left hover:text-primary-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 rounded"
                          title="Redigera objektet direkt här"
                        >
                          {m.propertyAddress ?? "(bostad)"}
                        </button>
                        <button
                          onClick={() => router.push(`/crm/properties?id=${m.propertyId}`)}
                          className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                          title="Öppna i Objektsbanken"
                        >
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0 ${MATCH_STATUS_CLS[displayStatus(m)]}`}>
                        {MATCH_STATUS_LABEL[displayStatus(m)]}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mb-2">
                      {[
                        m.propertyCity,
                        m.sentAt && `skickad ${m.sentAt.slice(0, 10)}`,
                        m.sentExternally && !m.sentAt && t("crm.matching.sentExternally"),
                      ].filter(Boolean).join(" · ")}
                    </div>
                    <PropertyRents rentIn={m.propertyRentIn} rentOut={m.propertyRentOut} />
                    {matchNeedsReview(m.propertyId) && (
                      <p className="mb-2 rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-800">
                        Uthyrd – kontrollera tillgängligheten innan bostaden erbjuds kunden.
                      </p>
                    )}
                    {(() => {
                      // Uthyrarkontakten direkt på kortet — ring/SMS + kontaktlogg
                      // utan att lämna matchningen. Datat finns redan i objektlistan.
                      const p = properties.find((x) => x.id === m.propertyId);
                      if (!p?.ownerName && !p?.ownerPhone) return null;
                      return (
                        <div className="flex flex-wrap items-center gap-1.5 mb-2 text-xs text-muted-foreground">
                          <span className="truncate">
                            {p?.ownerName ?? "Uthyrare"}
                            {p?.ownerPhone ? ` · ${formatPhoneSv(p.ownerPhone)}` : ""}
                          </span>
                          {p?.ownerPhone && <PhoneActions phone={p.ownerPhone} ownerId={p.ownerId ?? undefined} />}
                          <button
                            onClick={() => setLogPropertyId(m.propertyId)}
                            className="rounded border border-input bg-white px-1.5 py-0.5 text-[11px] hover:bg-muted"
                            title="Läs och skriv kontaktlogg för uthyraren"
                          >
                            Logg
                          </button>
                        </div>
                      );
                    })()}
                    {(m.offerRentOut != null || m.landlordSignedAt) && (
                      <div className="mb-2 space-y-0.5 text-xs">
                        {m.offerRentOut != null &&
                          (displayStatus(m) === "withdrawn" ? (
                            // Historiken i klartext — villkoren ligger kvar som utgångsläge
                            // för omskick, men raden får inte läsas som ett aktivt erbjudande.
                            <div className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-amber-800">
                              Tillbakadraget erbjudande: <span className="font-medium">{formatKr(m.offerRentOut)}</span>
                              {formatPeriod(m.offerStartDate, m.offerEndDate, m.offerOngoing) &&
                                ` · ${formatPeriod(m.offerStartDate, m.offerEndDate, m.offerOngoing)}`}
                              {(m.withdrawnSentAt || m.withdrawnAt) &&
                                ` · skickat ${m.withdrawnSentAt?.slice(0, 10) ?? "?"} → tillbakadraget ${m.withdrawnAt?.slice(0, 10) ?? "?"}`}
                            </div>
                          ) : (
                            <div className="text-blue-800">
                              Erbjudet kund: <span className="font-medium">{formatKr(m.offerRentOut)}</span>
                              {formatPeriod(m.offerStartDate, m.offerEndDate, m.offerOngoing) &&
                                ` · ${formatPeriod(m.offerStartDate, m.offerEndDate, m.offerOngoing)}`}
                            </div>
                          ))}
                        {m.landlordSignedAt && (
                          <div className="text-emerald-800">
                            Uthyrarens godkännande: <span className="font-medium">godkänt av {m.landlordSignedName}</span>
                            {` · ${m.landlordSignedAt.slice(0, 10)}`}
                          </div>
                        )}
                      </div>
                    )}
                    {distances[m.propertyId] && (
                      <div className="-mt-1 mb-2 inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-primary-700">
                        <Navigation className="h-3 w-3" />
                        {distances[m.propertyId].distanceText} · {distances[m.propertyId].durationText} till arbetsplatsen
                      </div>
                    )}
                    {m.status !== "rejected" ? (
                      // Kortet visar bara OBJEKTETS egna steg i två spår: uthyrarens
                      // (förmedlingsvillkor inför aktuell förfrågan) och kundens
                      // (prisa & skicka → accept).
                      // Det gemensamma — kundlänk, uppdragsbekräftelse — bor i
                      // affärspanelen ovanför. Klart = grönt ✓, nästa steg markeras,
                      // kommande dämpas — allt förblir klickbart vid behov.
                      // Tre sammanhållna kluster som radbryts som enheter (desktop OCH
                      // mobil): uthyrarspåret, kundspåret, åtgärderna. Klart = ✓, aktuellt
                      // steg = →, kommande visas utan symbol — allt förblir klickbart.
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        {(() => {
                          const ds = displayStatus(m);
                          const steps = [
                            {
                              label: "Förmedlingsvillkor",
                              title: "Dela förmedlingsvillkoren när en kundförfrågan är aktuell",
                              done: !!m.landlordSignedAt,
                              onClick: () => shareLandlordLink(m),
                            },
                            {
                              label: m.sentAt ? "Skickat" : ds === "withdrawn" ? "Skicka igen" : "Prisa & skicka",
                              title: m.landlordSignedAt || m.sentAt
                                ? "Stämpla kundens pris och period — objektet dyker upp i kundlänken direkt"
                                : "Uthyraren behöver först godkänna förmedlingsvillkoren för förfrågan",
                              done: !!m.sentAt,
                              onClick: () => setSendOffer(m),
                            },
                            {
                              label: "Acceptera",
                              title: "Kunden har tackat ja — stäng affären som vunnen",
                              done: m.status === "accepted",
                              onClick: () => {
                                // Stämplat erbjudande vinner; annars kalkylens Bas-scenario, sedan listpris.
                                setWonValue(
                                  m.offerRentOut?.toString() ??
                                    m.kalkyl?.[0]?.rentOut?.toString() ??
                                    m.propertyRentOut?.toString() ??
                                    request.monthlyValue?.toString() ??
                                    ""
                                );
                                setConfirmAccept(m);
                              },
                            },
                          ];
                          const currentIdx = steps.findIndex((s) => !s.done);
                          const chip = (s: (typeof steps)[number], i: number) => (
                            <button
                              key={s.label}
                              onClick={s.onClick}
                              disabled={i > 0 && matchNeedsReview(m.propertyId)}
                              title={i > 0 && matchNeedsReview(m.propertyId) ? "Kontrollera tillgängligheten först" : s.title}
                              className={`text-xs px-2 py-1 rounded border flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                                s.done
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : i === currentIdx
                                    ? "border-blue-300 bg-blue-50 text-blue-800 ring-1 ring-blue-200 hover:bg-blue-100"
                                    : "border-input bg-white text-muted-foreground hover:bg-muted"
                              }`}
                            >
                              {(s.done || i === currentIdx) && (
                                <span className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                                  s.done ? "bg-emerald-600 text-white" : "bg-blue-600 text-white"
                                }`}>
                                  {s.done ? "✓" : "→"}
                                </span>
                              )}
                              {s.label}
                            </button>
                          );
                          // Varje spår är en egen mjuk zon — etiketten läses som rubrik
                          // för blocket i stället för att flyta ihop med stegtexten.
                          return (
                            <>
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-nordic-100/60 py-1 pl-2 pr-1">
                                <span className="text-[9px] font-bold uppercase tracking-wider text-nordic-500">
                                  Uthyrare
                                </span>
                                {chip(steps[0], 0)}
                              </span>
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-nordic-100/60 py-1 pl-2 pr-1">
                                <span className="text-[9px] font-bold uppercase tracking-wider text-nordic-500">
                                  Kund
                                </span>
                                {chip(steps[1], 1)}
                                {chip(steps[2], 2)}
                              </span>
                            </>
                          );
                        })()}
                        <span className="ml-auto inline-flex items-center gap-1">
                          {m.status === "suggested" && !m.sentAt && (
                            <button
                              type="button"
                              onClick={() => updateExternalSend(m.id, "record")}
                              disabled={savingExternalSend}
                              className="text-xs px-2 py-1 rounded border border-input bg-white hover:bg-muted disabled:opacity-50"
                            >
                              {t("crm.matching.markSentExternally")}
                            </button>
                          )}
                          {m.status === "sent" && m.sentExternally && !m.sentAt && (
                            <button
                              type="button"
                              onClick={() => updateExternalSend(m.id, "undo")}
                              disabled={savingExternalSend}
                              className="text-xs px-2 py-1 rounded border border-input bg-white hover:bg-muted disabled:opacity-50"
                            >
                              {t("crm.matching.undoExternalSend")}
                            </button>
                          )}
                          {m.status === "sent" && (m.sentAt || !m.sentExternally) && (
                            <button
                              onClick={() => {
                                if (!window.confirm("Dra tillbaka erbjudandet? Objektet försvinner från kundens sida tills du skickar ett nytt erbjudande. Pris och period sparas som utgångsläge."))
                                  return;
                                setMatchStatus(m.id, "suggested");
                              }}
                              title="Ångra utskicket — kortet försvinner från kundlänken, till skillnad från Avböj som lämnar det gråat"
                              className="text-xs px-2 py-1 rounded border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                            >
                              Dra tillbaka
                            </button>
                          )}
                          <button onClick={() => setMatchStatus(m.id, "rejected")} className="text-xs px-2 py-1 rounded border border-red-200 bg-red-50 text-red-700 hover:bg-red-100">
                            Avböj
                          </button>
                          <button onClick={() => removeMatch(m.id)} className="text-xs px-1.5 py-1 rounded hover:bg-muted text-muted-foreground" title="Ta bort förslag">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        <button
                          onClick={() => m.sentExternally && !m.sentAt ? updateExternalSend(m.id, "restore") : setMatchStatus(m.id, "sent")}
                          disabled={m.sentExternally && !m.sentAt ? savingExternalSend : matchNeedsReview(m.propertyId)}
                          className="text-xs px-2 py-1 rounded border border-input bg-white text-muted-foreground hover:bg-muted flex items-center gap-1 disabled:opacity-50"
                        >
                          <Pencil className="h-3 w-3" /> Ändra
                        </button>
                        <button onClick={() => removeMatch(m.id)} className="text-xs px-1.5 py-1 rounded hover:bg-muted text-muted-foreground ml-auto" title="Ta bort förslag">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                    <MatchKalkyl
                      matchId={m.id}
                      kalkyl={m.kalkyl}
                      propertyRentIn={m.propertyRentIn}
                      propertyRentOut={m.propertyRentOut}
                      request={request}
                      onSaved={() => mutateMatches()}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: available properties — egna objekt eller Qasa */}
        <div className="space-y-3">
          <div className="inline-flex rounded-lg border bg-white p-0.5 text-xs" role="tablist">
            {([["crm", "Våra bostäder"], ["qasa", "Sök på Qasa"]] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={source === key}
                onClick={() => {
                  setSource(key);
                  if (key === "qasa") setQasaOpened(true);
                }}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                  source === key ? "bg-nordic-800 text-white" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {qasaOpened && (
          <div className={source === "qasa" ? "" : "hidden"}>
            <QasaSearchPanel
              request={request}
              suggestedIds={suggestedIds}
              onSuggest={addSuggestion}
              onImported={(id) => {
                mutateProperties();
                setEditPropertyId(id);
              }}
            />
          </div>
          )}
          <div className={source === "crm" ? "space-y-3" : "hidden"}>
          <div className="bg-white rounded-xl border p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Sök bostäder</h2>
              <span className="text-xs text-muted-foreground">{visible.length} av {properties.length}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2 relative">
                <Search className="absolute left-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={filters.q}
                  onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
                  className="h-8 pl-7 text-xs"
                  placeholder="Adress, uthyrare, anteckning…"
                />
              </div>
              <Input
                value={filters.city}
                onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}
                className="h-8 text-xs"
                placeholder="Ort"
              />
              <Input
                type="number"
                min="0"
                value={filters.minBeds}
                onChange={(e) => setFilters((f) => ({ ...f, minBeds: e.target.value }))}
                className="h-8 text-xs"
                placeholder="Min bäddar"
              />
              <Input
                type="number"
                min="0"
                value={filters.maxRent}
                onChange={(e) => setFilters((f) => ({ ...f, maxRent: e.target.value }))}
                className="h-8 text-xs"
                placeholder="Max hyra (kr/mån)"
              />
              <Input
                type="number"
                min="0"
                max="10"
                value={filters.minRating}
                onChange={(e) => setFilters((f) => ({ ...f, minRating: e.target.value }))}
                className="h-8 text-xs"
                placeholder="Min betyg (0–10)"
              />
              <Input
                type="number"
                min="0"
                value={filters.maxKm}
                onChange={(e) => setFilters((f) => ({ ...f, maxKm: e.target.value }))}
                className="h-8 text-xs"
                placeholder="Max km till arbetsplatsen"
                title="Kör-avstånd från förfrågans arbetsadress"
                disabled={!workplaceAddress}
              />
            </div>
            {filters.maxKm && !workplaceAddress && (
              <p className="text-xs text-amber-700">Förfrågan saknar arbetsadress — avstånd kan inte beräknas.</p>
            )}
            {filters.maxKm && distancesPending && (
              <p className="text-xs text-muted-foreground">Hämtar kör-avstånd…</p>
            )}
            {filters.maxKm && distancesUnavailable && (
              <p className="text-xs text-amber-700">
                Avstånd kunde inte hämtas — alla övriga träffar visas utan {filters.maxKm} km-avgränsning.
              </p>
            )}
            <div className="flex flex-wrap gap-1.5">
              <FilterPill active={filters.nearestFirst} onClick={() => setFilters((f) => ({ ...f, nearestFirst: !f.nearestFirst }))}>
                Närmast först
              </FilterPill>
              <FilterPill active={filters.availableOnly} onClick={() => setFilters((f) => ({ ...f, availableOnly: !f.availableOnly }))}>
                Endast lediga
              </FilterPill>
              <FilterPill active={filters.availableDates} onClick={() => setFilters((f) => ({ ...f, availableDates: !f.availableDates }))}>
                Ledig på förfrågans datum
              </FilterPill>
              <FilterPill active={filters.furnished} onClick={() => setFilters((f) => ({ ...f, furnished: !f.furnished }))}>
                Möblerat
              </FilterPill>
              <FilterPill active={filters.garage} onClick={() => setFilters((f) => ({ ...f, garage: !f.garage }))}>
                Garage
              </FilterPill>
              <FilterPill active={filters.hideSuggested} onClick={() => setFilters((f) => ({ ...f, hideSuggested: !f.hideSuggested }))}>
                Dölj föreslagna
              </FilterPill>
              <FilterPill active={filters.showWeak} onClick={() => setFilters((f) => ({ ...f, showWeak: !f.showWeak }))}>
                Visa svaga träffar
              </FilterPill>
              {isFiltered && (
                <button
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-full border border-input px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted"
                >
                  <X className="h-3 w-3" /> Rensa
                </button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">Bostäder med okända uppgifter visas också. Kontrollera markeringarna på varje träff.</p>
          </div>
          <OwnerSearchLeads
            leads={ownerLeads}
            city={filters.city || (isOwnerSearchCity(ownerLeads, filters.q) ? "" : request.city)}
            query={filters.q}
            error={ownerLeadsError}
          />
          {isLoading || (maxMeters != null && distancesPending) ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Letar boenden…
              </div>
              {[0, 1, 2].map((i) => (
                <div key={i} className="bg-white rounded-xl border p-4 animate-pulse space-y-2">
                  <div className="h-4 w-2/3 rounded bg-nordic-100" />
                  <div className="h-3 w-1/2 rounded bg-nordic-100" />
                  <div className="h-3 w-1/3 rounded bg-nordic-100" />
                </div>
              ))}
            </div>
          ) : visible.length === 0 ? (
            <p className="text-sm text-muted-foreground italic">
              {isFiltered ? "Inga bostäder matchar filtren — justera eller rensa." : "Inga bostäder inlagda ännu."}
            </p>
          ) : (
            visible.map(({ property, score, chips }, index) => {
              const already = suggestedIds.has(property.id);
              const review = needsReview(property);
              return (
                <div key={property.id}>
                {review && (index === 0 || !needsReview(visible[index - 1].property)) && (
                  <div className="px-1 pb-2 pt-2">
                    <h3 className="text-sm font-semibold">Uthyrda – kontrollera tillgänglighet</h3>
                    <p className="text-xs text-muted-foreground">Möjliga träffar att fråga om. De är inte bekräftat lediga.</p>
                  </div>
                )}
                <div className="bg-white rounded-xl border p-4 hover:border-nordic-300 hover:shadow-sm transition-all">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <button
                        onClick={() => setDetailProperty(property)}
                        className="font-medium text-sm text-left hover:text-primary-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 rounded"
                        title="Visa alla detaljer"
                      >
                        {property.address || property.publicName || "Adress saknas"}
                      </button>
                      <div className="text-xs text-muted-foreground">
                        {[property.city, property.beds && `${property.beds} bäddar`, property.bedrooms && `${property.bedrooms} sovrum`]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                      {property.address?.trim() && distances[property.id] && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-primary-700">
                          <Navigation className="h-3 w-3" />
                          {distances[property.id].distanceText} · {distances[property.id].durationText} till arbetsplatsen
                        </div>
                      )}
                      {property.status && PROP_UNAVAILABLE[property.status] && (
                        <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-100 text-red-800">
                          ⚠️ {review ? "Uthyrd – kontrollera" : PROP_UNAVAILABLE[property.status]}
                        </span>
                      )}
                    </div>
                    <MatchScore score={score} />
                  </div>
                  {chips.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {chips.map((c, i) => (
                        <Chip key={i} chip={c} />
                      ))}
                    </div>
                  )}
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-3">
                    <Row label="Uthyrare" value={property.ownerName} />
                    <Row label="Tillgänglig" value={review ? "Ej bekräftat" : property.moveInFrom} />
                    <Row label="Status" value={property.status} />
                  </dl>
                  <PropertyRents rentIn={property.rentIn} rentOut={property.rentOut} />
                  {review && <div className="mb-2"><PhoneActions phone={property.ownerPhone} ownerId={property.ownerId ?? undefined} /></div>}
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" className="text-xs" onClick={() => setDetailProperty(property)}>
                      Detaljer
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      disabled={already || review}
                      onClick={() => addSuggestion(property.id, score)}
                    >
                      {already ? "✓ Redan föreslagen" : review ? "Kontrollera tillgänglighet först" : "Lägg till som förslag"}
                    </Button>
                  </div>
                </div>
                </div>
              );
            })
          )}
          </div>
        </div>
      </div>

      <PropertyDetailModal property={detailProperty} onClose={() => setDetailProperty(null)} />

      <PropertyEditModal
        property={editProperty}
        onClose={() => setEditPropertyId(null)}
        onSaved={() => {
          mutateProperties();
          mutateMatches();
        }}
      />

      {(() => {
        const p = logPropertyId ? properties.find((x) => x.id === logPropertyId) : null;
        return (
          <LandlordLogDialog
            propertyId={logPropertyId}
            propertyAddress={p?.address}
            ownerName={p?.ownerName}
            ownerPhone={p?.ownerPhone}
            onClose={() => setLogPropertyId(null)}
          />
        );
      })()}

      <LandlordAgreementShareDialog target={landlordShare} onClose={() => setLandlordShare(null)} />

      <SendOfferDialog
        match={sendOffer}
        request={request}
        onClose={() => setSendOffer(null)}
        onSaved={() => mutateMatches()}
      />

      <Dialog
        open={!!confirmAccept}
        onOpenChange={(o) => {
          if (!o && !accepting) {
            setConfirmAccept(null);
            setAcceptError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Acceptera objekt</DialogTitle>
          </DialogHeader>

          <div className="rounded-md border bg-muted/40 p-3 text-sm space-y-1">
            <div className="font-medium">{confirmAccept?.propertyAddress ?? "(bostad)"}</div>
            {confirmAccept?.propertyCity && (
              <div className="text-xs text-muted-foreground">{confirmAccept.propertyCity}</div>
            )}
            <div className="text-xs text-muted-foreground">
              Kund: {companyName}
              <> · Projekt-id: <span className="text-nordic-800">{request.billingProjectId ?? request.requestNumber}</span></>
              {companyInvoiceEmail ? (
                <> · Faktura: <span className="text-nordic-800">{companyInvoiceEmail}</span></>
              ) : (
                <span className="text-amber-700"> · saknar fakturamail</span>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="wonval">Månadsvärde (kr) — affärsvärde att fakturera</Label>
            <Input
              id="wonval"
              type="number"
              placeholder="T.ex. 24500"
              value={wonValue}
              onChange={(e) => setWonValue(e.target.value)}
            />
            <KalkylScenarioChips kalkyl={confirmAccept?.kalkyl} onPick={(v) => setWonValue(String(v))} />
          </div>

          <p className="text-sm text-muted-foreground">
            Affären flyttas till <strong>Avtal</strong>.
            {(() => {
              const others = matches.filter((x) => x.id !== confirmAccept?.id && x.status !== "accepted" && x.status !== "rejected").length;
              return others > 0
                ? ` ${others} övriga förslag stängs (hyrde annat objekt) och slutar jagas.`
                : "";
            })()}
          </p>

          {acceptError && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
              {acceptError}
            </p>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmAccept(null)} disabled={accepting}>
              Avbryt
            </Button>
            <Button onClick={() => confirmAccept && acceptMatch(confirmAccept)} disabled={accepting}>
              {accepting ? "Stänger affären…" : "Bekräfta — vunnen affär"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PropertyRents({ rentIn, rentOut }: { rentIn: number | null; rentOut: number | null }) {
  return (
    <dl className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs [&_dd]:font-medium [&_dd]:tabular-nums">
      <Row label="Vi hyr för" value={formatKr(rentIn) ?? "Ej angiven"} />
      <Row label="Vi hyr ut för" value={formatKr(rentOut) ?? "Ej angiven"} />
    </dl>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex gap-2">
      <dt className="text-muted-foreground shrink-0">{label}:</dt>
      <dd>{value}</dd>
    </div>
  );
}

const CHIP_CLS: Record<MatchChip["tone"], string> = {
  good: "bg-green-100 text-green-800 border-green-200",
  warn: "bg-amber-100 text-amber-800 border-amber-200",
  bad: "bg-red-100 text-red-800 border-red-200",
};

function Chip({ chip }: { chip: MatchChip }) {
  return (
    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${CHIP_CLS[chip.tone]}`}>
      {chip.label}
    </span>
  );
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
        active
          ? "border-primary-300 bg-primary-50 text-primary-800"
          : "border-input bg-white text-muted-foreground hover:bg-muted"
      }`}
    >
      {children}
    </button>
  );
}
