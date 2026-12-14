import { and, asc, eq, inArray, isNotNull, or, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { hasSignedMoveInContract } from "./move-checklists";
import { activeDayDismissal, ensureRequestFollowUps } from "./request-follow-ups";
import type * as schema from "./schema";
import { companies, requestDayDismissals, requestFollowUps, requests, matches } from "./schema";

type DB = LibSQLDatabase<typeof schema>;
export type CaseGroup = "followUps" | "agreements" | "toInvoice" | "openWithoutFollowUp" | "planned" | "dismissed";

// Each callback has exactly one target. Company-wide calls are intentionally
// independent, even when the company only has one open project at the moment.
export async function listDayRequests(db: DB, today: string) {
  await ensureRequestFollowUps(db);
  const rows = await db.select({
    id: requests.id, requestNumber: requests.requestNumber, city: requests.city,
    status: requests.status, contactId: requests.contactId, companyId: requests.companyId,
    companyName: companies.name, persons: requests.persons, startDate: requests.startDate,
    endDate: requests.endDate, endDateOngoing: requests.endDateOngoing,
    moveInChecklist: requests.moveInChecklist, createdAt: requests.createdAt,
    updatedAt: requests.updatedAt, reminder: requestFollowUps, dismissalRevision: requestDayDismissals.revision,
    sent: sql<number>`exists(select 1 from ${matches} where ${matches.requestId} = ${requests.id} and ${matches.status} = 'sent')`,
  }).from(requests).innerJoin(companies, eq(companies.id, requests.companyId))
    .leftJoin(requestFollowUps, eq(requestFollowUps.requestId, requests.id))
    .leftJoin(requestDayDismissals, activeDayDismissal())
    .where(or(inArray(requests.status, ["incoming", "matching", "won"]),
      and(eq(requests.status, "invoiced"), isNotNull(requestFollowUps.requestId))))
    .orderBy(asc(requests.createdAt), asc(requests.id));
  return rows.map(row => {
    // A due callback must still expose the contract or invoice actions.
    const group: CaseGroup = row.reminder && row.reminder.followUpDate > today ? "planned"
      : row.status === "won" ? hasSignedMoveInContract(row.moveInChecklist) ? "toInvoice" : "agreements"
      : row.reminder ? "followUps" : row.dismissalRevision ? "dismissed" : "openWithoutFollowUp";
    return { ...row, group };
  });
}
export type DayRequest = Awaited<ReturnType<typeof listDayRequests>>[number];

export function compareSchedule(a: { followUpDate?: string | null; followUpTime?: string | null },
  b: { followUpDate?: string | null; followUpTime?: string | null }) {
  return (a.followUpDate ?? "").localeCompare(b.followUpDate ?? "") ||
    (a.followUpTime ?? "99:99").localeCompare(b.followUpTime ?? "99:99");
}
