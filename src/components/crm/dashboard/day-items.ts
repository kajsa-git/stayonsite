import { t } from "@/data/crm-translations";
import { addDaysYmd } from "@/lib/crm/date";
import type { DayRequest } from "@/lib/crm/day-requests";
import type { ReplyGroup } from "@/lib/crm/reply-inbox";
import type { RenewalRow } from "./RenewalsPanel";
import type { MoveData } from "./MoveScheduleView";
import type { CardVariant, ChaseRow, CompanyCard, QueueData } from "./MyDayView";
import { hasMoveInContractSent, hasSignedMoveInContract } from "@/lib/crm/move-checklists";

export const filters = {
  followUps: t("crm.day.calls"), openWithoutFollowUp: t("crm.day.cases"),
  agreements: t("crm.day.contract"), toInvoice: t("crm.day.invoice"), chaseLandlords: t("crm.day.owner"),
};

export interface DayItem {
  key: string;
  section: keyof typeof filters | "sms" | "move" | "renewal" | "rentalReview";
  title: string;
  name: string;
  step: string;
  href?: string;
  date?: string | null;
  time?: string | null;
  priority: number;
  later?: boolean;
  stale?: boolean;
  phone?: string | null;
  contact?: string | null;
  project?: DayRequest;
  company?: CompanyCard;
  variant?: CardVariant;
  owner?: ChaseRow;
  sms?: ReplyGroup;
  move?: Pick<MoveData["moveIns"][number], "requestId" | "companyId">;
  renewal?: RenewalRow;
  number?: number | null;
  city?: string | null;
}

// Request history includes the notes on the customer card. Keep the two IDs
// together so writing a note never overwrites the original request brief.
export type DayRecord =
  | { kind: "company"; id: string; requestId?: string }
  | { kind: "property" | "owner"; id: string };

export function dayRecord(item: DayItem): DayRecord | null {
  if (item.owner?.propertyId) return { kind: "property", id: item.owner.propertyId };
  if (item.owner?.ownerId) return { kind: "owner", id: item.owner.ownerId };
  if (item.sms) {
    // SMS threads are grouped by phone. Don't guess between different records.
    const { companyId, ownerId, sms } = item.sms;
    if (companyId && !ownerId && sms.every(s => s.companyId === companyId && !s.ownerId)) return { kind: "company", id: companyId };
    if (ownerId && !companyId && sms.every(s => s.ownerId === ownerId && !s.companyId)) return { kind: "owner", id: ownerId };
    return null;
  }
  const companyId = item.company?.id ?? item.renewal?.companyId ?? item.move?.companyId;
  const requestId = item.project?.id ?? item.renewal?.requestId ?? item.move?.requestId;
  return companyId ? { kind: "company", id: companyId, requestId } : null;
}

export function buildDay(queues: QueueData, replies: ReplyGroup[], moves: MoveData | undefined, today: string) {
  const result: DayItem[] = [];
  const weekAgo = addDaysYmd(today, -7);
  const variants = { followUps: "followup", openWithoutFollowUp: "open", agreements: "agreement", toInvoice: "invoice", planned: "followup" } as const;
  for (const sms of replies) {
    result.push({ key: "sms:" + sms.key, section: "sms", priority: 1, title: t("crm.day.reply"), sms,
      name: [sms.name, sms.context].filter(Boolean).join(" · "), step: sms.preview, phone: sms.phone });
  }
  for (const group of Object.keys(variants) as (keyof typeof variants)[]) {
    for (const c of queues[group] ?? []) {
      const r = c.openRequests[0] as DayRequest | undefined;
      const date = c.followUpDate;
      const later = group === "planned";
      const overdue = date && date < today;
      const stale = !!r && !date && group === "openWithoutFollowUp" && !!r.createdAt && r.createdAt.slice(0, 10) <= weekAgo;
      const title = !r ? t("crm.day.companyCall") : r.sent && r.status === "matching" ? t("crm.day.offers")
        : r.status === "incoming" ? t("crm.day.new") : r.status === "matching" ? t("crm.day.match")
        : group === "agreements" ? t("crm.day.contract") : group === "toInvoice" ? t("crm.day.invoice") : t("crm.day.calls");
      const action = group === "agreements" ? hasMoveInContractSent(r?.moveInChecklist) ? "Få avtalet signerat" : "Skicka avtalet"
        : group === "openWithoutFollowUp" && r?.status === "incoming" ? "Kontrollera ort, period, antal personer och budget" : title;
      const queue = group === "agreements" ? "agreement" : group === "toInvoice" ? "won" : date ? "followups" : r?.status;
      const target = later ? "/crm/company/" : `/crm/work/${queue}/`;
      result.push({
        key: r ? "request:" + r.id : "company:" + c.id, section: later ? "followUps" : group,
        priority: overdue ? 2 : date ? 3 : r?.status === "incoming" ? 4 : stale ? 5 : 6,
        title, name: [r?.city, c.name].filter(Boolean).join(" · "), city: r?.city, number: r?.requestNumber,
        step: c.followUpReason || action, date, time: c.followUpTime, later, stale, company: c,
        variant: r?.status === "won" ? hasSignedMoveInContract(r.moveInChecklist) ? "invoice" : "agreement" : variants[group], contact: c.contactName, phone: c.contactPhone, project: r,
        href: target + c.id + (r ? "?request=" + r.id : "?scope=company"),
      });
    }
  }
  for (const o of [...queues.chaseLandlords, ...queues.rentalReviews, ...(queues.plannedLandlords ?? [])]) {
    const date = o.earliestDate;
    result.push({ key: o.source + ":" + (o.reminderId || o.propertyId || o.ownerId),
      section: o.source === "rentalReview" ? "rentalReview" : "chaseLandlords",
      owner: o, title: o.source === "rentalReview" ? t("crm.day.availability") : t("crm.day.owner"),
      name: [o.address, o.ownerName].filter(Boolean).join(" · ") || t("crm.day.owner"),
      step: o.reason || t("crm.day.missingInfo"), date, time: o.earliestTime, later: !!date && date > today,
      phone: o.ownerPhone, contact: o.ownerName, priority: date && date < today ? 2 : 3,
      href: o.source === "owner" ? "/crm/uthyrare/" + o.ownerId : "/crm/properties?id=" + o.propertyId });
  }
  for (const row of queues.renewals) {
    const linked = result.find(i => i.project?.id === row.requestId);
    if (linked) { linked.renewal = row; continue; }
    result.push({ key: "renewal:" + row.requestId, section: "renewal", priority: 6, title: t("crm.day.renew"),
      name: [row.city, row.companyName].filter(Boolean).join(" · "), step: t("crm.day.renew"), renewal: row,
      phone: row.contactPhone, contact: row.contactName, number: row.requestNumber, city: row.city,
      href: `/crm/company/${row.companyId}?request=${row.requestId}` });
  }
  for (const kind of ["in", "out"] as const) {
    for (const m of (kind === "in" ? moves?.moveIns : moves?.moveOuts) ?? []) {
      if (m.doneAt || m.date > addDaysYmd(today, 7)) continue;
      result.push({ key: kind + ":" + m.requestId, section: "move", priority: m.date <= today ? 0 : 7,
        move: { requestId: m.requestId, companyId: m.companyId },
        title: t(kind === "in" ? "crm.day.moveIn" : "crm.day.moveOut"), name: [m.city, m.companyName].filter(Boolean).join(" · "),
        step: [m.address, m.date].filter(Boolean).join(" · "), date: m.date, number: m.requestNumber,
        href: `/crm/flyttar#${kind}-${m.requestId}` });
    }
  }
  const dated = (a: DayItem, b: DayItem) => (a.date ?? "9999").localeCompare(b.date ?? "9999")
    || (a.time || "99:99").localeCompare(b.time || "99:99");
  return {
    today: result.filter(i => !i.later).sort((a,b) => a.priority - b.priority || dated(a,b)),
    later: result.filter(i => i.later).sort(dated),
  };
}
