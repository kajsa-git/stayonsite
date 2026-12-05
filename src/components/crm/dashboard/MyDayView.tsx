"use client";

import { format } from "date-fns";
import { sv } from "date-fns/locale";
import useSWR from "swr";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarClock, Check, EyeOff, FileSignature, LogIn, LogOut, MessageSquare, NotebookPen, Phone, Send, Undo2, X } from "lucide-react";
import { PhoneActions } from "@/components/crm/PhoneActions";
import { toast } from "@/components/ui/use-toast";
import { useQueueCounts } from "@/hooks/crm/useQueueCounts";
import { crmErrorMessage, swrFetcher } from "@/lib/crm/fetcher";
import { formatPhoneSv, normalizePhoneE164 } from "@/lib/crm/phone-links";
import { REQUEST_STATUS_LABEL, REQUEST_STATUS_STYLE } from "@/lib/crm/request-status";
import { LOST_REASONS } from "@/lib/crm/lost-reasons";
import { plusDaysStockholm, todayStockholm } from "@/lib/crm/date";
import {
  hasMoveInContractSent,
  hasSignedMoveInContract,
  withMoveInContractSent,
  withSignedMoveInContract,
} from "@/lib/crm/move-checklists";
import { ownerFollowUpSms } from "@/lib/crm/sms-templates";
import { crmFetchJson } from "@/lib/crm/fetcher";
import { DraftsPanel } from "./DraftsPanel";
import { RenewalsPanel, type RenewalRow } from "./RenewalsPanel";
import { ReplyInbox } from "./ReplyInbox";
import type { ReplyInbox as ReplyInboxData } from "@/lib/crm/reply-inbox";
import { AnimatePresence, motion } from "framer-motion";
function fireConfetti() {
  import("canvas-confetti").then((mod) =>
    mod.default({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors: ["#ff6300", "#ffd700", "#22c55e", "#3b82f6"] }),
  );
}

// En mjuk skur av guldstjärnor från Jesus i nedre högra hörnet. Större "big"-variant
// var femte välsignelse som en liten milstolpe.
function sprinkleBlessing(big = false) {
  import("canvas-confetti").then((mod) =>
    mod.default({
      particleCount: big ? 70 : 32,
      spread: big ? 95 : 62,
      startVelocity: big ? 40 : 26,
      gravity: 0.55,
      scalar: big ? 1.1 : 0.85,
      ticks: 130,
      angle: 110,
      origin: { x: 0.9, y: 0.86 },
      colors: ["#ff6300", "#ffd700", "#ffffff", "#fcd34d"],
      shapes: ["star", "circle"],
    }),
  );
}

// Varma hälsningar i pratbubblan innan första klicket (slumpas vid sidladdning).
const GREETINGS = [
  "Jag är med dig, Kajsa! ✝️",
  "Heja dig idag, Kajsa! 🙌",
  "Du klarar det här 💪",
  "En fin dag önskas dig ☀️",
  "Frid över din dag 🕊️",
];

const CHASE_TOAST: Record<string, string> = {
  snooze3: "Uppskjuten 3 dagar",
  snooze7: "Uppskjuten 7 dagar",
  answered: "Markerad: fick svar",
  off_market: "Objektet markerat som av marknaden",
};

// Skrivna för någon som ALDRIG använt systemet — inga interna begrepp utan
// förklaring. Korten är små (text-xs), håll varje text till 2–3 rader.
const STEPS = [
  { emoji: "📥", title: "Att svara på", text: "SMS från kunder och uthyrare, en rad per nummer. Svara och avsluta med ett beslut — återkomst, till avtal eller ny förfrågan — så landar det i kolumnerna nedan. Öppna uthyrarens bostad med ”Uppdatera CRM enligt senaste info”, godkänn uppgifterna från sms:et och publicera när bostaden är redo." },
  { emoji: "🔁", title: "Förlängningar", text: "Pågående uthyrningar som snart når sitt slutdatum. Fråga kunden om förlängning innan avtalet rinner ut — färdigt SMS finns." },
  { emoji: "📞", title: "Återkomster", text: "Företag du bokat att höra av dig till idag — skälet står på kortet. Avsluta alltid med ett beslut: ny återkomst, avtal/fakturering eller nej." },
  { emoji: "📋", title: "Öppna uppdrag", text: "Företag med aktiv förfrågan men ingen bokad återkomst — utan datum glöms de bort. Boka en återkomst så flyttas de till Återkomster." },
  { emoji: "📝", title: "Avtal", text: "Affärer där kunden tackat ja men det skarpa avtalet återstår. Markera skickat och sedan signerat — då flyttas affären vidare." },
  { emoji: "🧾", title: "Ska faktureras", text: "Affärer med signerat avtal. Skicka fakturan och markera som fakturerad — då är affären i hamn." },
  { emoji: "☎️", title: "Följ upp uthyrare", text: "Uthyrare (husägare med bostäder) som vi väntar på något ifrån — bilder, pris, ok att publicera eller godkänt publiceringsmedgivande. Kortet visar vad som väntas; ring eller SMS:a och bocka av." },
  { emoji: "✉️", title: "Utkast", text: "Sparade meddelanden som aldrig skickades — skicka eller släng dem." },
];

// Kanoniska status-etiketter + färger (delas med övriga vyer).
const STATUS_LABEL = REQUEST_STATUS_LABEL;
const STATUS_STYLE = REQUEST_STATUS_STYLE;

const VERSES: { text: string; ref: string }[] = [
  { text: "Var inte rädd, för jag är med dig.", ref: "Jesaja 41:10" },
  { text: "Herren är min herde, mig ska inget fattas.", ref: "Psaltaren 23:1" },
  { text: "Allt förmår jag genom honom som ger mig kraft.", ref: "Filipperbrevet 4:13" },
  { text: "Var stark och modig … Herren din Gud är med dig vart du än går.", ref: "Josua 1:9" },
  { text: "Kom till mig, alla ni som är tyngda av bördor, så ska jag ge er vila.", ref: "Matteus 11:28" },
  { text: "Kasta alla era bekymmer på honom, för han har omsorg om er.", ref: "1 Petrus 5:7" },
  { text: "Jag vet vilka tankar jag har för er: tankar om frid, framtid och hopp.", ref: "Jeremia 29:11" },
  { text: "Herren är nära alla som ropar till honom.", ref: "Psaltaren 145:18" },
  { text: "Gud är vår tillflykt och styrka, en hjälp i nöden.", ref: "Psaltaren 46:2" },
  { text: "Min nåd är nog för dig.", ref: "2 Korinthierbrevet 12:9" },
  { text: "Frid lämnar jag åt er, min frid ger jag er.", ref: "Johannes 14:27" },
  { text: "Se, jag är med er alla dagar till tidens slut.", ref: "Matteus 28:20" },
  { text: "Detta är dagen som Herren har gjort, låt oss jubla och vara glada.", ref: "Psaltaren 118:24" },
  { text: "Förtrösta på Herren av hela ditt hjärta, så ska han göra dina stigar jämna.", ref: "Ordspråksboken 3:5–6" },
  { text: "Gör er inga bekymmer, utan låt Gud i allt få veta era önskningar genom bön.", ref: "Filipperbrevet 4:6" },
  { text: "Min Gud ska fylla alla era behov av sin rikedom och härlighet.", ref: "Filipperbrevet 4:19" },
  { text: "Vi vet att allt samverkar till det bästa för dem som älskar Gud.", ref: "Romarbrevet 8:28" },
  { text: "Om Gud är för oss, vem kan då vara emot oss?", ref: "Romarbrevet 8:31" },
  { text: "Ingenting kan skilja oss från Guds kärlek i Kristus Jesus.", ref: "Romarbrevet 8:39" },
  { text: "Herren är mitt ljus och min frälsning, vem skulle jag frukta?", ref: "Psaltaren 27:1" },
  { text: "Herren är min styrka och min sköld, på honom förtröstar mitt hjärta.", ref: "Psaltaren 28:7" },
  { text: "Jag sökte Herren och han svarade mig, han räddade mig ur all min fruktan.", ref: "Psaltaren 34:5" },
  { text: "Överlämna din väg åt Herren, förtrösta på honom, han ska göra det.", ref: "Psaltaren 37:5" },
  { text: "Kasta din börda på Herren, han ska uppehålla dig.", ref: "Psaltaren 55:23" },
  { text: "Den dag jag är rädd förtröstar jag på dig.", ref: "Psaltaren 56:4" },
  { text: "Om än min kropp tynar bort är Gud mitt hjärtas klippa för evigt.", ref: "Psaltaren 73:26" },
  { text: "Den som bor i den Högstes skydd vilar under den Allsmäktiges skugga.", ref: "Psaltaren 91:1" },
  { text: "Han ska befalla sina änglar att bevara dig på alla dina vägar.", ref: "Psaltaren 91:11" },
  { text: "Lova Herren, min själ, och glöm inte alla hans välgärningar.", ref: "Psaltaren 103:2" },
  { text: "Min hjälp kommer från Herren, som har gjort himmel och jord.", ref: "Psaltaren 121:2" },
  { text: "Herren ska bevara din utgång och din ingång, nu och för evigt.", ref: "Psaltaren 121:8" },
  { text: "Jag tackar dig för att jag är så underbart skapad.", ref: "Psaltaren 139:14" },
  { text: "Han helar dem som har förkrossade hjärtan och förbinder deras sår.", ref: "Psaltaren 147:3" },
  { text: "De som hoppas på Herren får ny kraft, de lyfter med vingar som örnar.", ref: "Jesaja 40:31" },
  { text: "Jag är Herren din Gud som håller dig vid din högra hand.", ref: "Jesaja 41:13" },
  { text: "När du går genom vatten är jag med dig, floderna ska inte dränka dig.", ref: "Jesaja 43:2" },
  { text: "Den som har ett fast sinne bevarar du i frid, för han förtröstar på dig.", ref: "Jesaja 26:3" },
  { text: "Välsignad är den som förtröstar på Herren och har Herren till sin trygghet.", ref: "Jeremia 17:7" },
  { text: "Herrens nåd är ny varje morgon, stor är din trofasthet.", ref: "Klagovisorna 3:23" },
  { text: "Herren din Gud är hos dig, han gläder sig över dig med jubel.", ref: "Sefanja 3:17" },
  { text: "Gör er inga bekymmer för morgondagen, varje dag har nog av sin egen plåga.", ref: "Matteus 6:34" },
  { text: "Be, så ska ni få. Sök, så ska ni finna.", ref: "Matteus 7:7" },
  { text: "För människor är det omöjligt, men för Gud är allting möjligt.", ref: "Matteus 19:26" },
  { text: "Allt vad ni ber om, tro att ni har fått det, så ska det bli ert.", ref: "Markus 11:24" },
  { text: "Så älskade Gud världen att han gav sin enfödde Son.", ref: "Johannes 3:16" },
  { text: "Jag är världens ljus, den som följer mig ska ha livets ljus.", ref: "Johannes 8:12" },
  { text: "I världen möter ni lidande, men var vid gott mod: jag har övervunnit världen.", ref: "Johannes 16:33" },
  { text: "Var glada i hoppet, tåliga i lidandet, uthålliga i bönen.", ref: "Romarbrevet 12:12" },
  { text: "Hoppets Gud ska fylla er med all glädje och frid i tron.", ref: "Romarbrevet 15:13" },
  { text: "Nu består tro, hopp och kärlek, men störst av dem är kärleken.", ref: "1 Korinthierbrevet 13:13" },
  { text: "Låt allt ni gör ske i kärlek.", ref: "1 Korinthierbrevet 16:14" },
  { text: "Låt oss inte tröttna på att göra gott, vi får skörda när tiden är inne.", ref: "Galaterbrevet 6:9" },
  { text: "Han kan göra långt mer än allt vi ber om eller tänker.", ref: "Efesierbrevet 3:20" },
  { text: "Han som har börjat ett gott verk i dig ska fullborda det.", ref: "Filipperbrevet 1:6" },
  { text: "Vad ni än gör, gör det av hjärtat, så som för Herren.", ref: "Kolosserbrevet 3:23" },
  { text: "Var alltid glada, be ständigt och tacka Gud i allt.", ref: "1 Thessalonikerbrevet 5:16–18" },
  { text: "Gud har gett oss kraftens, kärlekens och självbehärskningens ande.", ref: "2 Timotheosbrevet 1:7" },
  { text: "Tron är en visshet om det man hoppas och en övertygelse om det man inte ser.", ref: "Hebreerbrevet 11:1" },
  { text: "Jag ska aldrig lämna dig eller överge dig.", ref: "Hebreerbrevet 13:5" },
  { text: "Jesus Kristus är densamme igår, idag och i evighet.", ref: "Hebreerbrevet 13:8" },
  { text: "Om någon brister i vishet ska han be till Gud, som ger åt alla villigt.", ref: "Jakobsbrevet 1:5" },
  { text: "Den fullkomliga kärleken driver ut all fruktan.", ref: "1 Johannesbrevet 4:18" },
];

const plusDays = plusDaysStockholm;
const UNDO_MS = 5000;

interface OpenRequest {
  id: string;
  requestNumber: number | null;
  companyId: string;
  city?: string | null;
  status: string;
  moveInChecklist?: string[] | null;
}

interface CompanyCard {
  id: string;
  name: string;
  followUpDate?: string | null;
  followUpReason?: string | null;
  followUpTime?: string | null;
  contactName?: string | null;
  contactPhone?: string | null;
  lastContactAt?: string | null;
  openRequests: OpenRequest[];
}

interface ChaseRow {
  source: "property" | "owner" | "rentalReview";
  propertyId: string | null;
  address: string | null;
  ownerId: string | null;
  ownerName: string | null;
  ownerPhone: string | null;
  earliestDate: string | null;
  earliestTime: string | null;
  reason: string | null;
  /** Bostadskortet bär även uthyrarens återkomst — snabbvalen flyttar båda. */
  includesOwnerFollowUp?: boolean;
}

interface QueueData {
  followUps: CompanyCard[];
  openWithoutFollowUp: CompanyCard[];
  agreements: CompanyCard[];
  toInvoice: CompanyCard[];
  chaseLandlords: ChaseRow[];
  rentalReviews: ChaseRow[];
  renewals: RenewalRow[];
}

const fetcher = swrFetcher;

export function MyDayView() {
  const router = useRouter();
  const today = todayStockholm();
  const [showHelp, setShowHelp] = useState(true);
  const [verse, setVerse] = useState<{ text: string; ref: string } | null>(null);
  const [blessCount, setBlessCount] = useState(0);
  const [greeting, setGreeting] = useState(GREETINGS[0]);

  function blessKajsa() {
    const pool = VERSES.filter((v) => v.ref !== verse?.ref);
    setVerse(pool[Math.floor(Math.random() * pool.length)]);
    const next = blessCount + 1;
    setBlessCount(next);
    try { localStorage.setItem(`crm_bless_${today}`, String(next)); } catch { /* privat läge */ }
    sprinkleBlessing(next % 5 === 0);
  }

  useEffect(() => {
    if (localStorage.getItem("crm_minday_help") === "hidden") setShowHelp(false);
    setGreeting(GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
    const saved = Number(localStorage.getItem(`crm_bless_${today}`) || 0);
    if (saved > 0) setBlessCount(saved);
  }, [today]);

  function dismissHelp() {
    localStorage.setItem("crm_minday_help", "hidden");
    setShowHelp(false);
  }
  function openHelp() {
    localStorage.removeItem("crm_minday_help");
    setShowHelp(true);
  }

  const { data, mutate, isLoading, error } = useSWR<QueueData>("/api/crm/queues", fetcher, { refreshInterval: 15000 });
  const queues = data ?? { followUps: [], openWithoutFollowUp: [], agreements: [], toInvoice: [], chaseLandlords: [], rentalReviews: [], renewals: [] };

  // Att svara på: SMS som väntar på svar, per nummer. Samma data märker
  // korten i kolumnerna nedan ("svar väntar") så att ingen hanteras två gånger.
  const replies = useSWR<ReplyInboxData>("/api/crm/replies", fetcher, { refreshInterval: 15000 });
  const replyCompanyIds = new Set((replies.data?.groups ?? []).map((g) => g.companyId).filter(Boolean) as string[]);
  const replyOwnerIds = new Set((replies.data?.groups ?? []).map((g) => g.ownerId).filter(Boolean) as string[]);
  const loading = isLoading && !data;

  // Flytt-flagga: in-/avflyttningar på gång den närmaste veckan (≤ 7 dagar, samma räknare som fliken).
  const { counts } = useQueueCounts();
  const moveData = useSWR<{ moveIns: { date: string; doneAt: string | null }[]; moveOuts: { date: string; doneAt: string | null }[] }>(
    "/api/crm/move-schedule",
    fetcher,
    { refreshInterval: 30000 },
  ).data;
  const dueSoon = (kind: "moveIns" | "moveOuts") =>
    (moveData?.[kind] ?? []).filter((i) => !i.doneAt && i.date <= plusDays(7)).length;
  const moveInsSoon = dueSoon("moveIns");
  const moveOutsSoon = dueSoon("moveOuts");

  // Dagens aktivitet — kompakt sammanfattning av vad som hänt idag.
  const todayStats = useSWR<{ notes: number; calls: number; owners: number; ownerLogs: number; ownerCalls: number; newCompanies: number; newRequests: number; won: number; lost: number }>(
    "/api/crm/today",
    fetcher,
    { refreshInterval: 30000 },
  ).data;

  async function chaseAction(item: ChaseRow, action: string) {
    try {
      if (item.source === "rentalReview") {
        if (!item.propertyId || !["snooze3", "snooze7", "snooze2months"].includes(action)) return;
        const res = await fetch(`/api/crm/properties/${item.propertyId}/rental-review`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }),
        });
        if (!res.ok) throw new Error(String(res.status));
        mutate();
        toast({ title: "Tillgänglighetskontrollen flyttad" });
        return;
      }
      const isOwner = item.source === "owner";
      if (isOwner && (!item.ownerId || !["snooze3", "snooze7"].includes(action))) return;
      const res = await fetch(isOwner ? `/api/crm/owners/${item.ownerId}` : `/api/crm/properties/${item.propertyId}/chase`, {
        method: isOwner ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isOwner ? { followUpDate: plusDays(action === "snooze7" ? 7 : 3) } : { action }),
      });
      if (!res.ok) throw new Error(String(res.status));
      // Hopslaget kort: uthyrarens egen återkomst följer med, annars dyker den upp igen som eget kort.
      if (!isOwner && item.includesOwnerFollowUp && item.ownerId && action !== "off_market") {
        const ownerRes = await fetch(`/api/crm/owners/${item.ownerId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            action === "answered"
              ? { followUpDate: null, followUpTime: null, followUpReason: null }
              : { followUpDate: plusDays(action === "snooze7" ? 7 : 3) },
          ),
        });
        if (!ownerRes.ok) throw new Error(String(ownerRes.status));
      }
      mutate();
      toast({ title: CHASE_TOAST[action] ?? "Sparat" });
    } catch {
      toast({ title: "Kunde inte spara", variant: "destructive" });
    }
  }

  // Uppföljnings-SMS från jaga-kortet: förifylld text som Kajsa kan justera → skickas
  // vid klick (kön → agenten inom ~30 s).
  async function chaseSendSms(item: ChaseRow, body: string) {
    if (!item.ownerPhone || !body.trim()) return;
    try {
      await crmFetchJson("/api/crm/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toPhone: item.ownerPhone,
          ownerId: item.ownerId ?? undefined,
          body: body.trim(),
        }),
      });
      toast({ title: "Uppföljnings-SMS skickas inom ~30 sek" });
    } catch {
      toast({ title: "Kunde inte skicka", variant: "destructive" });
    }
  }

  async function clearFollowUp(companyId: string) {
    try {
      const res = await fetch(`/api/crm/companies/${companyId}`, {
        method: "PATCH",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ followUpDate: null, followUpTime: null, followUpReason: null }),
      });
      if (!res.ok) throw new Error(String(res.status));
      mutate();
      toast({ title: "Återkomst borttagen" });
    } catch {
      toast({ title: "Kunde inte ta bort", variant: "destructive" });
    }
  }

  async function snoozeFollowUp(companyId: string, days: number) {
    try {
      const res = await fetch(`/api/crm/companies/${companyId}`, {
        method: "PATCH",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ followUpDate: plusDays(days) }),
      });
      if (!res.ok) throw new Error(String(res.status));
      mutate();
      toast({ title: days === 1 ? "Flyttad till imorgon" : `Flyttad fram ${days} dagar` });
    } catch {
      toast({ title: "Kunde inte flytta fram", variant: "destructive" });
    }
  }

  async function scheduleFollowUp(companyId: string, date: string, time: string) {
    if (!date) return;
    try {
      const res = await fetch(`/api/crm/companies/${companyId}`, {
        method: "PATCH",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ followUpDate: date, followUpTime: time || null }),
      });
      if (!res.ok) throw new Error(String(res.status));
      mutate();
      toast({ title: `Återkomst bokad ${date}${time ? ` kl. ${time}` : ""}` });
    } catch {
      toast({ title: "Kunde inte boka", variant: "destructive" });
    }
  }

  async function markWon(requests: OpenRequest[]) {
    const active = requests.filter((r) => r.status === "incoming" || r.status === "matching");
    if (!active.length) return;
    const results = await Promise.all(
      active.map((r) =>
        fetch(`/api/crm/requests/${r.id}`, {
          method: "PATCH",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "won" }),
        }).catch(() => ({ ok: false }) as Response),
      ),
    );
    mutate();
    const failed = results.filter((res) => !res.ok).length;
    if (failed) {
      toast({ title: `${failed} av ${active.length} kunde inte markeras`, variant: "destructive" });
      return;
    }
    toast({ title: active.length === 1 ? "🎉 Vunnen — avtal nästa!" : `🎉 ${active.length} förfrågningar — avtal nästa!` });
  }

  async function markLost(requests: OpenRequest[], reason: string) {
    if (!requests.length) return;
    const results = await Promise.all(
      requests.map((r) =>
        fetch(`/api/crm/requests/${r.id}`, {
          method: "PATCH",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "lost", lostReason: reason }),
        }).catch(() => ({ ok: false }) as Response),
      ),
    );
    mutate();
    const failed = results.filter((res) => !res.ok).length;
    if (failed) {
      toast({ title: `${failed} av ${requests.length} kunde inte stängas`, variant: "destructive" });
      return;
    }
    toast({ title: requests.length === 1 ? "Förfrågan stängd" : `${requests.length} förfrågningar stängda` });
  }

  async function markContractSent(requests: OpenRequest[]) {
    const won = requests.filter((r) => r.status === "won" && !hasMoveInContractSent(r.moveInChecklist));
    if (!won.length) return;
    const results = await Promise.all(
      won.map((r) =>
        fetch(`/api/crm/requests/${r.id}`, {
          method: "PATCH",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ moveInChecklist: withMoveInContractSent(r.moveInChecklist) }),
        }).catch(() => ({ ok: false }) as Response),
      ),
    );
    mutate();
    const failed = results.filter((res) => !res.ok).length;
    if (failed) {
      toast({ title: `${failed} av ${won.length} kunde inte markeras`, variant: "destructive" });
      return;
    }
    toast({ title: won.length === 1 ? "Avtal markerat skickat" : `${won.length} avtal markerade skickade` });
  }

  async function markContractSigned(requests: OpenRequest[]) {
    const won = requests.filter((r) => r.status === "won" && !hasSignedMoveInContract(r.moveInChecklist));
    if (!won.length) return;
    const results = await Promise.all(
      won.map((r) =>
        fetch(`/api/crm/requests/${r.id}`, {
          method: "PATCH",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ moveInChecklist: withSignedMoveInContract(r.moveInChecklist) }),
        }).catch(() => ({ ok: false }) as Response),
      ),
    );
    mutate();
    const failed = results.filter((res) => !res.ok).length;
    if (failed) {
      toast({ title: `${failed} av ${won.length} kunde inte markeras`, variant: "destructive" });
      return;
    }
    toast({ title: won.length === 1 ? "Signerat avtal — ska faktureras" : `${won.length} signerade avtal — ska faktureras` });
  }

  async function markInvoiced(requests: OpenRequest[]) {
    const won = requests.filter((r) => r.status === "won" && hasSignedMoveInContract(r.moveInChecklist));
    if (!won.length) return;
    const results = await Promise.all(
      won.map((r) =>
        fetch(`/api/crm/requests/${r.id}`, {
          method: "PATCH",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "invoiced" }),
        }).catch(() => ({ ok: false }) as Response),
      ),
    );
    mutate();
    const blocked = results.filter((res) => !res.ok).length;
    if (blocked) {
      toast({
        title:
          blocked === won.length
            ? "Saknar in-/utflyttsdatum — öppna uppdraget och fyll i innan fakturering."
            : `${blocked} kunde inte faktureras (saknar datum). Öppna uppdraget och fyll i.`,
        variant: "destructive",
      });
      return;
    }
    toast({ title: won.length === 1 ? "Fakturerad ✓" : `${won.length} förfrågningar markerade som fakturerade` });
  }

  // ── Ångra-fönster ──────────────────────────────────────────────────────────
  // Snabbvalen sparas först efter UNDO_MS. "Nej" stänger kundens länkar och
  // "Till avtal" kan reservera objektet — det går inte att backa i efterhand,
  // så Ångra betyder att åtgärden aldrig skickas. Lämnar man sidan skickas allt
  // som väntar direkt (keepalive gör att det även klarar en stängd flik).
  const pendingRef = useRef(new Map<string, { run: () => Promise<void>; timer: ReturnType<typeof setTimeout> }>());
  const [pending, setPending] = useState<Record<string, string>>({});

  async function commit(key: string) {
    const p = pendingRef.current.get(key);
    if (!p) return;
    pendingRef.current.delete(key);
    try {
      await p.run();
    } finally {
      await mutate();
      setPending(({ [key]: _done, ...rest }) => rest);
    }
  }

  function defer(key: string, label: string, run: () => Promise<void>) {
    if (pendingRef.current.has(key)) return;
    const timer = setTimeout(() => commit(key), UNDO_MS);
    pendingRef.current.set(key, { run, timer });
    setPending((p) => ({ ...p, [key]: label }));
  }

  function undo(key: string) {
    const p = pendingRef.current.get(key);
    if (p) clearTimeout(p.timer);
    pendingRef.current.delete(key);
    setPending(({ [key]: _undone, ...rest }) => rest);
  }

  useEffect(() => {
    const queued = pendingRef.current;
    function flushAll() {
      for (const [key, p] of queued) {
        clearTimeout(p.timer);
        queued.delete(key);
        void p.run();
      }
    }
    window.addEventListener("pagehide", flushAll);
    return () => {
      window.removeEventListener("pagehide", flushAll);
      flushAll();
    };
  }, []);

  // Var ligger företaget i funneln idag? (samma kort/variant som kolumnerna)
  function funnelCard(companyId: string): { item: CompanyCard; variant: CardVariant } | null {
    const columns: [CompanyCard[], CardVariant][] = [
      [queues.followUps, "followup"],
      [queues.openWithoutFollowUp, "open"],
      [queues.agreements, "agreement"],
      [queues.toInvoice, "invoice"],
    ];
    for (const [items, variant] of columns) {
      const item = items.find((c) => c.id === companyId);
      if (item) return { item, variant };
    }
    return null;
  }

  // Samma regel som "Till avtal" på kortet: en enda förfrågan, inkommen eller under matchning.
  function canMarkWonFromReply(companyId: string): boolean {
    const f = funnelCard(companyId);
    if (!f || f.variant === "invoice" || f.item.openRequests.length > 1) return false;
    return f.item.openRequests.some((r) => r.status === "incoming" || r.status === "matching");
  }

  async function ownerFollowUpFromReply(ownerId: string, days: number) {
    await crmFetchJson(`/api/crm/owners/${ownerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ followUpDate: plusDays(days) }),
    });
    mutate();
    toast({ title: days === 1 ? "Återkomst imorgon" : `Återkomst om ${days} dagar` });
  }

  async function companyFollowUpFromReply(companyId: string, days: number) {
    await crmFetchJson(`/api/crm/companies/${companyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ followUpDate: plusDays(days) }),
    });
    mutate();
    toast({ title: days === 1 ? "Återkomst imorgon" : `Återkomst om ${days} dagar` });
  }

  async function createRequestFromReply(companyId: string) {
    await crmFetchJson("/api/crm/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyId, status: "incoming" }),
    });
    mutate();
    toast({ title: "Förfrågan skapad — ligger i Öppna uppdrag" });
  }

  function actionsFor(item: CompanyCard, variant: CardVariant) {
    const key = `${variant}:${item.id}`;
    return {
      onSnooze: (days: number) =>
        defer(key, days === 1 ? "Ny återkomst imorgon" : `Ny återkomst om ${days} dagar`, () => snoozeFollowUp(item.id, days)),
      onSchedule: (date: string, time: string) =>
        defer(key, `Återkomst ${date}${time ? ` kl. ${time}` : ""}`, () => scheduleFollowUp(item.id, date, time)),
      onClearFollowUp: () => defer(key, "Återkomst borttagen", () => clearFollowUp(item.id)),
      onMarkWon: () => {
        fireConfetti();
        defer(key, "Till avtal 🎉", () => markWon(item.openRequests));
      },
      onMarkLost: (reason: string) => defer(key, `Stängd: ${reason}`, () => markLost(item.openRequests, reason)),
      onMarkContractSent: () => defer(key, "Avtal markerat skickat", () => markContractSent(item.openRequests)),
      onMarkContractSigned: () => defer(key, "Signerat — vidare till fakturering", () => markContractSigned(item.openRequests)),
      onMarkInvoiced: () => defer(key, "Fakturerad", () => markInvoiced(item.openRequests)),
    };
  }

  function dayCard(item: CompanyCard, variant: CardVariant, onOpen: () => void) {
    const key = `${variant}:${item.id}`;
    if (pending[key]) return <PendingStrip key={key} label={pending[key]} name={item.name} onUndo={() => undo(key)} />;
    const a = actionsFor(item, variant);
    return (
      <CompanyDayCard
        key={key}
        item={item}
        today={today}
        variant={variant}
        replyWaiting={replyCompanyIds.has(item.id)}
        onOpen={onOpen}
        onSnooze={a.onSnooze}
        onSchedule={a.onSchedule}
        onMarkLost={a.onMarkLost}
        onMarkWon={variant === "invoice" ? undefined : a.onMarkWon}
        onClearFollowUp={variant === "followup" ? a.onClearFollowUp : undefined}
        onMarkContractSent={variant === "agreement" ? a.onMarkContractSent : undefined}
        onMarkContractSigned={variant === "agreement" ? a.onMarkContractSigned : undefined}
        onMarkInvoiced={variant === "invoice" ? a.onMarkInvoiced : undefined}
      />
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto p-6">
      <div className="mb-6 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-nordic-900">Min dag</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {format(new Date(), "EEEE d MMMM yyyy", { locale: sv })}
          </p>
        </div>
        {!showHelp && (
          <button onClick={openHelp} className="text-xs text-muted-foreground hover:text-foreground underline shrink-0">
            Så funkar Min dag
          </button>
        )}
      </div>

      {error && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span className="font-medium">Kunde inte ladda dagens kö.</span>
          <span className="text-red-700/80">{crmErrorMessage(error)}</span>
          <button
            onClick={() => mutate()}
            className="ml-auto shrink-0 rounded border border-red-300 bg-white px-2 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
          >
            Försök igen
          </button>
        </div>
      )}

      {todayStats && (
        <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-1.5 rounded-xl border border-nordic-200 bg-white px-4 py-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground shrink-0">Idag</span>
          <span className="text-sm" title={`${todayStats.calls} samtal av ${todayStats.notes} loggade kundnoteringar`}>
            <b className="tabular-nums text-nordic-900">{todayStats.notes}</b>{" "}
            <span className="text-muted-foreground">loggat</span>
          </span>
          <span className="text-sm" title={`${todayStats.ownerLogs} loggade uthyrarkontakter idag (${todayStats.ownerCalls} samtal)`}>
            <b className="tabular-nums text-nordic-900">{todayStats.owners}</b>{" "}
            <span className="text-muted-foreground">uthyrare</span>
          </span>
          <span className="text-sm">
            <b className="tabular-nums text-nordic-900">{todayStats.newCompanies}</b>{" "}
            <span className="text-muted-foreground">nya kunder</span>
          </span>
          <span className="text-sm">
            <b className="tabular-nums text-nordic-900">{todayStats.newRequests}</b>{" "}
            <span className="text-muted-foreground">nya förfrågningar</span>
          </span>
          <span className="text-sm">
            <b className="tabular-nums text-green-700">{todayStats.won}</b>{" "}
            <span className="text-muted-foreground">vunna</span>
          </span>
          <span className="text-sm">
            <b className="tabular-nums text-rose-600">{todayStats.lost}</b>{" "}
            <span className="text-muted-foreground">förlorade</span>
          </span>
        </div>
      )}

      {showHelp && (
        <div className="mb-8 rounded-xl border border-amber-200 bg-amber-50/60 p-4 relative">
          <button onClick={dismissHelp} className="absolute top-3 right-3 text-amber-700/70 hover:text-amber-900" title="Dölj">
            <X className="h-4 w-4" />
          </button>
          <p className="text-sm font-semibold text-amber-900 mb-1">Så funkar din dag 👋</p>
          <p className="text-xs text-amber-800/90 mb-3">
            Min dag samlar allt som väntar på dig just idag. Varje kort är ett företag eller en uthyrare —
            jobba dig igenom kolumnerna, klicka på ett kort för att öppna det, eller använd snabbvalen
            direkt på kortet. Målet: tom lista och ett beslut på varje kort.
          </p>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {STEPS.map((s) => (
              <div key={s.title} className="rounded-lg bg-white/70 border border-amber-100 p-2.5">
                <div className="text-sm font-medium text-nordic-900 mb-0.5">
                  <span className="mr-1">{s.emoji}</span>{s.title}
                </div>
                <p className="text-xs text-muted-foreground leading-snug">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Att svara på + Förlängningar: dagens viktigaste — inkommande och utgående pengar. */}
      <ReplyInbox
        data={replies.data}
        error={replies.error}
        onRefresh={() => replies.mutate()}
        onChanged={() => Promise.all([replies.mutate(), mutate()])}
        canMarkWon={canMarkWonFromReply}
        onMarkWon={(companyId) => {
          const f = funnelCard(companyId);
          if (f) actionsFor(f.item, f.variant).onMarkWon();
        }}
        onCompanyFollowUp={companyFollowUpFromReply}
        onOwnerFollowUp={ownerFollowUpFromReply}
        onCreateRequest={createRequestFromReply}
      />
      <RenewalsPanel renewals={queues.renewals} onChanged={() => mutate()} />

      {counts.moveSchedule > 0 && (
        <button
          onClick={() => router.push("/crm/flyttar")}
          className="mb-6 w-full flex items-center gap-3 rounded-xl border border-[#ff6300]/30 bg-[#ff6300]/5 px-4 py-3 text-left hover:bg-[#ff6300]/10 transition-colors"
        >
          <span className="inline-flex items-center justify-center min-w-[26px] h-[26px] px-1.5 rounded-full bg-[#ff6300] text-white text-sm font-bold tabular-nums shrink-0">
            {counts.moveSchedule}
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-nordic-900">På gång den närmaste veckan</div>
            <div className="text-xs text-muted-foreground flex items-center gap-3 mt-0.5">
              {moveInsSoon > 0 && (
                <span className="inline-flex items-center gap-1"><LogIn className="h-3.5 w-3.5 text-blue-600" />{moveInsSoon} inflytt</span>
              )}
              {moveOutsSoon > 0 && (
                <span className="inline-flex items-center gap-1"><LogOut className="h-3.5 w-3.5 text-rose-600" />{moveOutsSoon} avflytt</span>
              )}
              {moveInsSoon === 0 && moveOutsSoon === 0 && <span>In- & avflyttningar att hantera</span>}
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#ff6300] ml-auto shrink-0" />
        </button>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-6">
          {Array.from({ length: 5 }).map((_, c) => (
            <div key={c}>
              <div className="h-4 w-32 rounded bg-nordic-100 animate-pulse mb-3" />
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="rounded-lg border bg-white p-3 space-y-2">
                    <div className="h-3.5 w-2/3 rounded bg-nordic-100 animate-pulse" />
                    <div className="h-3 w-1/2 rounded bg-nordic-100 animate-pulse" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-6">
          <QueueSection
            title="Återkomster"
            emoji="📞"
            items={queues.followUps}
            itemKey={(item) => `followup:${item.id}`}
            emptyText="Inga återkomster idag"
            renderItem={(item) => dayCard(item, "followup", () => router.push(`/crm/work/followups/${item.id}`))}
          />

          <QueueSection
            title="Öppna uppdrag"
            emoji="📋"
            items={queues.openWithoutFollowUp}
            itemKey={(item) => `open:${item.id}`}
            emptyText="Inga öppna uppdrag"
            renderItem={(item) =>
              dayCard(item, "open", () => {
                const queue = item.openRequests.some((r) => r.status === "matching") ? "matching" : "incoming";
                // Skicka med rätt förfrågan så kö-bannern landar på den (annars första för bolaget).
                const req = item.openRequests.find((r) => r.status === queue);
                router.push(`/crm/work/${queue}/${item.id}${req ? `?request=${req.id}` : ""}`);
              })
            }
          />

          <QueueSection
            title="Avtal"
            emoji="📝"
            items={queues.agreements}
            itemKey={(item) => `agreement:${item.id}`}
            emptyText="Inga avtal att hantera"
            renderItem={(item) =>
              dayCard(item, "agreement", () => {
                const req = item.openRequests.find((r) => r.status === "won" && !hasSignedMoveInContract(r.moveInChecklist));
                router.push(`/crm/work/agreement/${item.id}${req ? `?request=${req.id}` : ""}`);
              })
            }
          />

          <QueueSection
            title="Ska faktureras"
            emoji="🧾"
            items={queues.toInvoice}
            itemKey={(item) => `invoice:${item.id}`}
            emptyText="Inget att fakturera"
            renderItem={(item) =>
              dayCard(item, "invoice", () => {
                const req = item.openRequests.find((r) => r.status === "won" && hasSignedMoveInContract(r.moveInChecklist));
                router.push(`/crm/work/won/${item.id}${req ? `?request=${req.id}` : ""}`);
              })
            }
          />

          {(queues.rentalReviews ?? []).length > 0 && <QueueSection
            title="Kontrollera uthyrda bostäder"
            emoji="🏠"
            items={queues.rentalReviews}
            emptyText="Inga bostäder att kontrollera"
            renderItem={(item) => (
              <ChaseCard
                key={`rentalReview:${item.propertyId}`}
                item={{ ...item, hasReply: !!item.ownerId && replyOwnerIds.has(item.ownerId) }} today={today}
                onOpen={() => router.push(`/crm/properties?id=${item.propertyId}`)}
                onAction={(action) => chaseAction(item, action)}
                onSendSms={(body) => chaseSendSms(item, body)}
              />
            )}
          />}
          <QueueSection
            title="Följ upp uthyrare"
            emoji="☎️"
            items={queues.chaseLandlords}
            initialLimit={5}
            emptyText="Inget att följa upp"
            renderItem={(item) => (
              <ChaseCard
                key={`${item.source}:${item.propertyId ?? item.ownerId}`}
                item={{ ...item, hasReply: !!item.ownerId && replyOwnerIds.has(item.ownerId) }}
                today={today}
                onOpen={() => router.push(item.source === "owner" ? `/crm/uthyrare/${item.ownerId}` : `/crm/properties?id=${item.propertyId}`)}
                onAction={(action) => chaseAction(item, action)}
                onSendSms={(body) => chaseSendSms(item, body)}
              />
            )}
          />
        </div>
      )}

      <DraftsPanel />

      <div className="mt-12 flex justify-end items-end gap-3 pr-2">
        <div className="flex flex-col items-end gap-2 mb-5 max-w-sm">
          <AnimatePresence mode="wait">
            <motion.div
              key={verse?.ref ?? "greeting"}
              initial={{ opacity: 0, scale: 0.8, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 4 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
              className="relative bg-white border rounded-2xl rounded-br-none shadow-sm px-4 py-2.5"
            >
              {verse ? (
                <>
                  <p className="text-sm text-nordic-900 italic">"{verse.text}"</p>
                  <p className="text-xs text-muted-foreground mt-1">— {verse.ref}</p>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-nordic-900">{greeting}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Klicka på mig för ett bibelord ✨</p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
          {blessCount > 0 && (
            <motion.span
              key={blessCount}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className="text-[11px] font-medium text-amber-600 select-none"
              title="Återställs varje dag"
            >
              ✨ {blessCount} {blessCount === 1 ? "välsignelse" : "välsignelser"} idag
            </motion.span>
          )}
        </div>

        <motion.button
          type="button"
          onClick={blessKajsa}
          title="Klicka för ett bibelord"
          aria-label="Klicka för ett bibelord"
          className="relative shrink-0 cursor-pointer"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
          whileHover={{ scale: 1.1, rotate: -3 }}
          whileTap={{ scale: 0.9, rotate: 5 }}
        >
          {/* Mjuk pulserande gloria bakom Jesus */}
          <motion.span
            aria-hidden
            className="absolute inset-0 -z-10 rounded-full blur-xl"
            style={{ background: "radial-gradient(circle, rgba(255,215,0,0.45), transparent 70%)" }}
            animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.6, 0.35] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/jesus-kajsa.png"
            alt="Glad tecknad Jesus som vinkar"
            className="h-28 w-28 object-contain select-none pointer-events-none"
            draggable={false}
          />
        </motion.button>
      </div>
    </div>
  );
}

// ─── Snabbval-knappar ────────────────────────────────────────────────────────

function QBtn({
  children,
  onClick,
  disabled,
  title,
  variant = "default",
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
  variant?: "default" | "success" | "danger" | "primary" | "sms";
}) {
  const styles = {
    default: "border-input bg-white text-muted-foreground hover:bg-nordic-100",
    primary: "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 font-medium",
    success: "border-green-300 bg-green-50 text-green-800 hover:bg-green-100 font-medium",
    danger: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100 font-medium",
    sms: "border-violet-300 bg-violet-50 text-violet-800 hover:bg-violet-100 font-medium",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border transition-colors active:scale-[0.96] disabled:opacity-40 ${styles[variant]}`}
    >
      {children}
    </button>
  );
}

// ─── Universellt företagskort med snabbval ────────────────────────────────────

/** Det kortet ber dig göra härnäst — härlett från återkomstens skäl och förfrågans läge. */
export function nextStepFor(item: CompanyCard, variant: CardVariant): string {
  const reqs = item.openRequests;
  const one = reqs.length === 1 ? reqs[0] : null;
  const ref = one?.requestNumber ? ` #${one.requestNumber}` : "";
  if (variant === "followup" && item.followUpReason?.trim()) return item.followUpReason.trim();
  if (variant === "agreement") {
    return reqs.some((r) => !hasMoveInContractSent(r.moveInChecklist)) ? `Skicka avtalet${ref}` : `Få avtalet signerat${ref}`;
  }
  if (variant === "invoice") return `Fakturera${ref}`;
  if (reqs.length > 1) return `Välj vilken av ${reqs.length} förfrågningar du jobbar med`;
  if (one?.status === "incoming") return `Kvalificera förfrågan${ref}`;
  if (one?.status === "matching") return `Hitta boende och skicka förslag${ref}`;
  if (one?.status === "won") {
    if (hasSignedMoveInContract(one.moveInChecklist)) return `Fakturera${ref}`;
    return hasMoveInContractSent(one.moveInChecklist) ? `Få avtalet signerat${ref}` : `Skicka avtalet${ref}`;
  }
  return variant === "followup" ? "Hör av dig och boka nästa steg" : "Boka en återkomst";
}

/** "4 d sedan" — orange efter en vecka utan kontakt, eller när ingen kontakt finns loggad. */
export function contactAge(lastContactAt: string | null | undefined, today: string): { text: string; stale: boolean } {
  if (!lastContactAt) return { text: "Ingen kontakt", stale: true };
  const days = Math.round((Date.parse(today) - Date.parse(lastContactAt.slice(0, 10))) / 86_400_000);
  if (days <= 0) return { text: "Idag", stale: false };
  if (days === 1) return { text: "Igår", stale: false };
  return { text: `${days} d sedan`, stale: days >= 7 };
}

function telHref(phone: string | null | undefined): string | null {
  const e164 = normalizePhoneE164(phone);
  return e164 ? `tel:${e164}` : null;
}

type CardVariant = "followup" | "open" | "agreement" | "invoice";

export function CompanyDayCard({
  item,
  today,
  variant,
  onOpen,
  onSnooze,
  onSchedule,
  onMarkWon,
  onMarkContractSent,
  onMarkContractSigned,
  onMarkInvoiced,
  onMarkLost,
  onClearFollowUp,
  replyWaiting = false,
}: {
  item: CompanyCard;
  today: string;
  variant: CardVariant;
  /** Personen har skickat SMS och väntar på svar — hanteras i Att svara på. */
  replyWaiting?: boolean;
  onOpen: () => void;
  onSnooze: (days: number) => void | Promise<void>;
  onSchedule: (date: string, time: string) => void | Promise<void>;
  onMarkWon?: () => void | Promise<void>;
  onMarkContractSent?: () => void | Promise<void>;
  onMarkContractSigned?: () => void | Promise<void>;
  onMarkInvoiced?: () => void | Promise<void>;
  onMarkLost: (reason: string) => void | Promise<void>;
  onClearFollowUp?: () => void | Promise<void>;
}) {
  const [action, setAction] = useState<"återkomst" | "nej" | null>(null);
  const [date, setDate] = useState(item.followUpDate ?? today);
  const [time, setTime] = useState(item.followUpTime ?? "08:00");
  const [lostReason, setLostReason] = useState(LOST_REASONS[0]);
  const [busy, setBusy] = useState(false);

  const isPast = !!item.followUpDate && item.followUpDate < today;
  const isToday = item.followUpDate === today;

  async function run<T>(fn: () => Promise<T>) {
    setBusy(true);
    try { await fn(); } finally { setBusy(false); setAction(null); }
  }

  const activeRequests = item.openRequests.filter((r) => r.status === "incoming" || r.status === "matching");
  const hasActive = activeRequests.length > 0;
  const wonRequests = item.openRequests.filter((r) => r.status === "won");
  const unsignedWonRequests = wonRequests.filter((r) => !hasSignedMoveInContract(r.moveInChecklist));
  const hasUnsignedContract = unsignedWonRequests.length > 0;
  const hasUnsentContract = unsignedWonRequests.some((r) => !hasMoveInContractSent(r.moveInChecklist));
  const hasSeveralRequests = item.openRequests.length > 1;

  const nextStep = nextStepFor(item, variant);
  const age = contactAge(item.lastContactAt, today);
  const phoneHref = telHref(item.contactPhone);

  return (
    <div
      className={`group rounded-lg bg-white border transition-[border-color,box-shadow] duration-200 hover:shadow-md hover:shadow-nordic-900/5 ${
        isPast ? "border-red-300" : replyWaiting ? "border-blue-300" : "border-border hover:border-nordic-300"
      }`}
    >
      {/* Klickbar huvud */}
      <button
        className="w-full text-left p-3 pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 rounded-t-lg"
        onClick={onOpen}
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1 line-clamp-2 break-words font-medium text-sm leading-snug" title={item.name}>{item.name}</div>
          <span
            title={item.lastContactAt ? `Senaste kontakt: ${item.lastContactAt.slice(0, 10)}` : "Ingen anteckning, mejl eller SMS loggat"}
            className={`shrink-0 pt-px text-[11px] tabular-nums ${age.stale ? "font-medium text-[#d45200]" : "text-muted-foreground"}`}
          >
            {age.text}
          </span>
        </div>

        {/* Nästa steg — det första ögat ska landa på */}
        <div className="mt-1 flex items-start gap-1.5 text-[13px] leading-snug text-nordic-900">
          <ArrowRight className="mt-[3px] h-3.5 w-3.5 shrink-0 text-[#ff6300] transition-transform duration-200 group-hover:translate-x-0.5" />
          <span className="min-w-0 line-clamp-3 break-words" title={nextStep}>{nextStep}</span>
        </div>

        {replyWaiting && (
          <span className="mt-1.5 inline-block text-[11px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
            💬 Svar väntar — se Att svara på
          </span>
        )}

        {/* Återkomst-badge (followup-variant) */}
        {variant === "followup" && item.followUpDate && (
          <div className="mt-1.5">
            <span className={`inline-block text-[11px] font-medium px-1.5 py-0.5 rounded ${
              isPast ? "bg-red-100 text-red-800" : isToday ? "bg-amber-100 text-amber-800" : "bg-nordic-100 text-nordic-700"
            }`}>
              {isPast ? `Försenad · ${item.followUpDate}` : isToday ? "Återkomst idag" : item.followUpDate}
              {item.followUpTime && ` kl. ${item.followUpTime}`}
            </span>
          </div>
        )}

        {/* Request-badges */}
        {item.openRequests.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {item.openRequests.map((r) => (
              <span key={r.id} className={`inline-block text-[11px] px-1.5 py-0.5 rounded ${STATUS_STYLE[r.status] ?? "bg-gray-100 text-gray-700"}`}>
                {r.requestNumber ? `#${r.requestNumber} · ` : ""}{r.city ? `${r.city} · ` : ""}{STATUS_LABEL[r.status] ?? r.status}
                {r.status === "won" && (
                  <>
                    {" · "}
                    {hasSignedMoveInContract(r.moveInChecklist)
                      ? "Avtal signerat"
                      : hasMoveInContractSent(r.moveInChecklist)
                        ? "Avtal skickat"
                        : "Avtal ej skickat"}
                  </>
                )}
              </span>
            ))}
          </div>
        )}
      </button>

      {/* Vem man ringer */}
      {phoneHref && (
        <div className="flex items-center gap-2 px-3 pb-2 text-xs">
          <a
            href={phoneHref}
            title={`Ring ${formatPhoneSv(item.contactPhone) ?? item.contactPhone}`}
            className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-nordic-200 bg-nordic-100/60 px-2 py-0.5 text-nordic-800 transition-colors hover:border-[#ff6300]/40 hover:bg-[#fff1e8] hover:text-nordic-900"
          >
            <Phone className="h-3 w-3 shrink-0 text-[#ff6300]" />
            <span className="truncate">Ring {item.contactName?.split(" ")[0] || formatPhoneSv(item.contactPhone)}</span>
          </a>
          <PhoneActions phone={item.contactPhone} />
        </div>
      )}

      {/* Snabbvals-rad */}
      <div className="flex flex-wrap items-center gap-1 px-2.5 pb-2 pt-1.5 border-t border-dashed">
        <QBtn variant="primary" onClick={() => setAction(action === "återkomst" ? null : "återkomst")}>
          <CalendarClock className="h-3 w-3" />
          Återkomst
        </QBtn>
        {variant === "followup" && onClearFollowUp && (
          <QBtn disabled={busy} onClick={() => run(async () => { await onClearFollowUp(); })}>
            Ta bort återkomst
          </QBtn>
        )}
        {hasSeveralRequests && <QBtn onClick={onOpen}>Välj förfrågan</QBtn>}
        {!hasSeveralRequests && variant !== "invoice" && hasActive && (
          <QBtn variant="success" disabled={busy} onClick={() => run(async () => { await onMarkWon?.(); })}>
            <Check className="h-3 w-3" />
            Till avtal
          </QBtn>
        )}
        {!hasSeveralRequests && variant === "agreement" && hasUnsignedContract && (
          <>
            {hasUnsentContract && (
              <QBtn disabled={busy} onClick={() => run(async () => { await onMarkContractSent?.(); })}>
                <Send className="h-3 w-3" />
                Avtal skickat
              </QBtn>
            )}
            <QBtn variant="success" disabled={busy} onClick={() => run(async () => { await onMarkContractSigned?.(); })}>
              <FileSignature className="h-3 w-3" />
              Signerat avtal
            </QBtn>
          </>
        )}
        {!hasSeveralRequests && variant === "invoice" && (
          <QBtn variant="success" disabled={busy} onClick={() => run(async () => { await onMarkInvoiced?.(); })}>
            <Check className="h-3 w-3" />
            Fakturerad
          </QBtn>
        )}
        {!hasSeveralRequests && item.openRequests.length === 1 && (
          <QBtn variant="danger" onClick={() => setAction(action === "nej" ? null : "nej")}>
            <X className="h-3 w-3" />
            Nej
          </QBtn>
        )}
      </div>

      {/* Återkomst — inline datumval */}
      {action === "återkomst" && (
        <div className="px-2.5 pb-2.5 pt-1 border-t bg-amber-50/50 rounded-b-lg space-y-1.5">
          <p className="text-[11px] font-medium text-amber-800">Ny återkomst</p>
          <div className="flex flex-wrap gap-1">
            <QBtn onClick={() => run(async () => { await onSnooze(1); })}>Imorgon</QBtn>
            <QBtn onClick={() => run(async () => { await onSnooze(3); })}>+3 d</QBtn>
            <QBtn onClick={() => run(async () => { await onSnooze(7); })}>+7 d</QBtn>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="border rounded px-1.5 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="border rounded px-1.5 py-0.5 text-xs w-24 focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
            <QBtn variant="primary" onClick={() => run(async () => { await onSchedule(date, time); })}>
              Spara
            </QBtn>
          </div>
        </div>
      )}

      {/* Nej — inline anledningsval */}
      {action === "nej" && (
        <div className="px-2.5 pb-2.5 pt-1 border-t bg-red-50/60 rounded-b-lg space-y-1.5">
          <p className="text-[11px] font-medium text-red-800">
            Stäng {item.openRequests.length === 1 ? "förfrågan" : `${item.openRequests.length} förfrågningar`} — varför?
          </p>
          <div className="flex flex-wrap gap-1">
            {LOST_REASONS.map((r) => (
              <button
                key={r}
                onClick={() => setLostReason(r)}
                className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                  lostReason === r
                    ? "border-red-400 bg-red-100 text-red-800 font-semibold"
                    : "border-input bg-white text-muted-foreground hover:bg-red-50"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5 pt-0.5">
            <QBtn variant="danger" disabled={busy} onClick={() => run(async () => { await onMarkLost(lostReason); })}>
              Ja, stäng
            </QBtn>
            <QBtn onClick={() => setAction(null)}>Avbryt</QBtn>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Uthyrare-korten ────────────────────────────────────────────

function ChaseCard({
  item,
  today,
  onOpen,
  onAction,
  onSendSms,
}: {
  item: ChaseRow & { hasReply: boolean };
  today: string;
  onOpen: () => void;
  onAction: (action: string) => void | Promise<void>;
  onSendSms: (body: string) => void | Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [smsOpen, setSmsOpen] = useState(false);
  const [smsText, setSmsText] = useState("");
  async function act(action: string) {
    if (
      action === "off_market" &&
      !window.confirm("Markera objektet som av marknaden? Det slutar visas som ledigt.")
    ) return;
    setBusy(true);
    await onAction(action);
    setBusy(false);
  }
  const overdue = !!item.earliestDate && item.earliestDate <= today;
  return (
    <div
      className={`group rounded-lg bg-white border transition-[border-color,box-shadow] duration-200 hover:shadow-md hover:shadow-nordic-900/5 ${
        item.hasReply ? "border-blue-300" : "border-border hover:border-nordic-300"
      }`}
    >
      <button
        className="w-full text-left p-3 pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 rounded-t-lg"
        onClick={onOpen}
      >
        <div className="font-medium text-sm leading-snug truncate">{item.source === "owner" ? item.ownerName ?? "Uthyrare" : item.address ?? "(adress saknas)"}</div>
        <div className="text-xs text-muted-foreground truncate">
          {[item.source !== "owner" ? item.ownerName : null, formatPhoneSv(item.ownerPhone)].filter(Boolean).join(" · ") || "—"}
        </div>
        {item.hasReply && (
          <span className="inline-block text-[11px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 mt-1.5">
            💬 Har svarat — se Att svara på
          </span>
        )}
        {item.reason && (
          <div className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-snug text-nordic-900">
            <ArrowRight className="mt-[3px] h-3.5 w-3.5 shrink-0 text-[#ff6300] transition-transform duration-200 group-hover:translate-x-0.5" />
            <span className="min-w-0 line-clamp-2 break-words" title={item.reason}>{item.reason}</span>
          </div>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {item.earliestDate && (
            <span className={`inline-block text-[11px] font-medium px-1.5 py-0.5 rounded ${
              item.earliestDate < today ? "bg-red-100 text-red-800" : overdue ? "bg-amber-100 text-amber-800" : "bg-nordic-100 text-nordic-700"
            }`}>
              {item.earliestDate < today ? `Försenad · ${item.earliestDate}` : overdue ? "Idag" : item.earliestDate}
              {item.earliestTime && ` kl. ${item.earliestTime}`}
            </span>
          )}
          {item.source === "owner" && (
            <span className="inline-block text-[11px] px-1.5 py-0.5 rounded bg-nordic-100 text-nordic-600">Återkomst på uthyrarkortet</span>
          )}
        </div>
      </button>
      <div className="flex flex-wrap items-center gap-1 px-2.5 pb-2 pt-1.5 border-t border-dashed">
        {item.ownerPhone && (
          <QBtn
            variant="sms"
            disabled={busy}
            title={item.source !== "property" ? "Skriv ett SMS efter att ha kontrollerat senaste kontakten" : "Förifyllt uppföljnings-SMS — justera och skicka"}
            onClick={() => {
              if (!smsOpen) setSmsText(item.source !== "property" ? "" : ownerFollowUpSms(item.ownerName, item.address));
              setSmsOpen(!smsOpen);
            }}
          >
            <MessageSquare className="h-3 w-3" />
            {item.source !== "property" ? "Skriv SMS" : "SMS"}
          </QBtn>
        )}
        {/* Ringd/Flytta: en etikett, två knappar */}
        <span className="inline-flex items-center overflow-hidden rounded border border-input text-[11px]">
          <span className="px-1.5 py-0.5 text-nordic-500 bg-nordic-100/60 border-r border-input">
            {item.source !== "property" ? "Flytta" : "Ringd"}
          </span>
          {(["snooze3", "snooze7"] as const).map((a, i) => (
            <button
              key={a}
              onClick={() => act(a)}
              disabled={busy}
              title={item.source !== "property" ? `Flytta återkomsten ${a === "snooze3" ? 3 : 7} dagar` : `Ringd — ny påminnelse om ${a === "snooze3" ? 3 : 7} dagar`}
              className={`px-1.5 py-0.5 bg-white text-muted-foreground hover:bg-nordic-100 transition-colors active:scale-[0.96] disabled:opacity-40 ${i ? "border-l border-input" : ""}`}
            >
              +{a === "snooze3" ? 3 : 7} d
            </button>
          ))}
          {item.source === "rentalReview" && <button onClick={() => act("snooze2months")} disabled={busy} className="px-1.5 py-0.5 bg-white text-muted-foreground hover:bg-nordic-100 border-l border-input disabled:opacity-40">+2 mån</button>}
        </span>
        {item.source === "property" && (
          <>
            <QBtn disabled={busy} onClick={() => act("answered")}>
              <Check className="h-3 w-3" />
              Fick svar
            </QBtn>
            <QBtn disabled={busy} onClick={() => act("off_market")}>
              <EyeOff className="h-3 w-3" />
              Av marknaden
            </QBtn>
          </>
        )}
        <QBtn disabled={busy} onClick={onOpen} title="Öppna och skriv en anteckning">
          <NotebookPen className="h-3 w-3" />
          Anteckning
        </QBtn>
      </div>
      {smsOpen && (
        <div className="px-2.5 pb-2.5 space-y-1.5">
          <textarea
            value={smsText}
            onChange={(e) => setSmsText(e.target.value)}
            rows={3}
            aria-label="SMS till uthyraren"
            placeholder="Skriv meddelandet efter att du har kontrollerat kontakten…"
            className="w-full border rounded-md px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-violet-400"
          />
          <div className="flex gap-1.5">
            <button
              className="text-[11px] px-2 py-1 rounded border border-violet-300 bg-violet-50 text-violet-800 hover:bg-violet-100 font-semibold disabled:opacity-40"
              disabled={busy || !smsText.trim()}
              onClick={async () => {
                setBusy(true);
                await onSendSms(smsText);
                setBusy(false);
                setSmsOpen(false);
              }}
            >
              Skicka
            </button>
            <button
              className="text-[11px] px-1.5 py-0.5 rounded border border-input bg-white text-muted-foreground hover:bg-nordic-100"
              onClick={() => setSmsOpen(false)}
            >
              Avbryt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Generisk kösektion ───────────────────────────────────────────────────────

export function QueueSection<T>({
  title,
  emoji,
  items,
  emptyText,
  renderItem,
  initialLimit,
  itemKey,
}: {
  title: string;
  emoji: string;
  items: T[];
  emptyText: string;
  renderItem: (item: T) => React.ReactNode;
  initialLimit?: number;
  /** Med nyckel glider kort in/ut och resten flyttar mjukt upp. */
  itemKey?: (item: T) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  const hiddenCount = !expanded && initialLimit ? Math.max(0, items.length - initialLimit) : 0;
  const shown = hiddenCount ? items.slice(0, initialLimit) : items;
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span>{emoji}</span>
        <h2 className="text-sm font-semibold">{title}</h2>
        <motion.span
          key={items.length}
          initial={{ scale: 0.7, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 600, damping: 22 }}
          className="ml-auto text-xs font-bold text-muted-foreground bg-muted rounded-full px-2 py-0.5 tabular-nums"
        >
          {items.length}
        </motion.span>
      </div>
      <div className={itemKey ? "" : "space-y-2"}>
        {items.length === 0 ? (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-muted-foreground italic">
            {emptyText}
          </motion.p>
        ) : itemKey ? (
          <AnimatePresence initial={false}>
            {shown.map((item) => (
              <motion.div
                key={itemKey(item)}
                layout="position"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0, height: "auto", paddingBottom: 8 }}
                exit={{
                  opacity: 0,
                  x: 28,
                  height: 0,
                  paddingBottom: 0,
                  overflow: "hidden",
                  transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1], height: { delay: 0.12, duration: 0.25 }, paddingBottom: { delay: 0.12, duration: 0.25 } },
                }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {renderItem(item)}
              </motion.div>
            ))}
          </AnimatePresence>
        ) : (
          shown.map(renderItem)
        )}
        {initialLimit && items.length > initialLimit && (
          <button type="button" className="text-xs font-medium text-muted-foreground underline" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
            {expanded ? "Visa färre" : `Visa ${hiddenCount} till`}
          </button>
        )}
      </div>
    </div>
  );
}

// Raden som ersätter kortet under ångra-fönstret: vad som händer, en nedräkning
// och Ångra. Försvinner när åtgärden sparats och kön laddats om.
function PendingStrip({ label, name, onUndo }: { label: string; name: string; onUndo: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-lg border border-nordic-200 bg-nordic-100/70"
    >
      <div className="flex items-center gap-2 px-3 py-2.5">
        <Check className="h-3.5 w-3.5 shrink-0 text-green-700" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-nordic-900">{label}</div>
          <div className="truncate text-[11px] text-muted-foreground">{name}</div>
        </div>
        <button
          onClick={onUndo}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-nordic-300 bg-white px-2 py-1 text-xs font-medium text-nordic-900 transition-colors hover:border-[#ff6300]/50 hover:text-[#d45200] active:scale-[0.96]"
        >
          <Undo2 className="h-3 w-3" />
          Ångra
        </button>
      </div>
      <motion.div
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: UNDO_MS / 1000, ease: "linear" }}
        className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#ff6300]/70"
      />
    </motion.div>
  );
}
