import { asc, lte, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { todayStockholm } from "@/lib/crm/date";
import { db as defaultDb } from "@/lib/crm/db";
import { compareSchedule, listDayRequests } from "./day-requests";
import * as schema from "@/lib/crm/schema";
import { companies } from "@/lib/crm/schema";

type DB = LibSQLDatabase<typeof schema>;

export type QueueItem = {
  itemId: string; // companyId always
  companyId: string;
  companyName: string;
  requestId: string | null;
  statusLabel: string;
};

// queue param → request status (request-based queues map 1:1)
export const REQUEST_QUEUE_STATUS: Record<string, string> = {
  incoming: "incoming",
  matching: "matching",
  won: "won",
};

export const VALID_QUEUES = ["followups", "incoming", "matching", "agreement", "won"] as const;

const REQUEST_QUEUE_LABEL: Record<string, string> = {
  incoming: "Ny förfrågan",
  matching: "Pågående matchning",
  agreement: "Avtal",
  won: "Att fakturera",
};

export function isValidQueue(queue: string | null | undefined): queue is (typeof VALID_QUEUES)[number] {
  return !!queue && (VALID_QUEUES as readonly string[]).includes(queue);
}

// Single source of truth for the navigable work-mode queues (used by the
// /api/crm/queue-items route AND the work page server component).
export async function fetchQueueItems(queue: string, opts?: { db?: DB }): Promise<QueueItem[]> {
  const db = opts?.db ?? defaultDb;
  // Svensk kalenderdag, samma som queue-counts — annars glider kön och
  // badge-räknaren isär mellan midnatt och 01/02 svensk tid.
  const today = todayStockholm();

  const cases = await listDayRequests(db, today);
  if (queue === "followups") {
    const rows = await db
      .select()
      .from(companies)
      .where(lte(companies.followUpDate, today))
      .orderBy(asc(companies.followUpDate), sql`${companies.followUpTime} ASC NULLS LAST`);
    const combined = [
      ...rows.map(c => ({ id: c.id, name: c.name, followUpDate: c.followUpDate, followUpTime: c.followUpTime, requestId: null, requestNumber: null })),
      ...cases.filter(r => r.group === "followUps").map(r => ({
        id: r.companyId, name: r.companyName, requestId: r.id, requestNumber: r.requestNumber,
        followUpDate: r.reminder!.followUpDate, followUpTime: r.reminder!.followUpTime,
      })),
    ];
    return combined.sort(compareSchedule).map(c => {
      const when = c.followUpDate === today ? "Återkomst idag" : `Återkomst ${c.followUpDate}`;
      return { itemId: c.id, companyId: c.id, companyName: c.name, requestId: c.requestId,
        statusLabel: (c.requestNumber ? `#${c.requestNumber} · ` : "") + when + (c.followUpTime ? ` kl. ${c.followUpTime}` : "") };
    });
  }
  return cases.filter(r => queue === "agreement" ? r.group === "agreements"
    : queue === "won" ? r.group === "toInvoice"
    : r.group === "openWithoutFollowUp" && r.status === REQUEST_QUEUE_STATUS[queue])
    .map(r => ({ itemId: r.companyId, companyId: r.companyId, companyName: r.companyName, requestId: r.id,
      statusLabel: `#${r.requestNumber} ${REQUEST_QUEUE_LABEL[queue]}` }));
}
