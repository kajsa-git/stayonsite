import { activeDayDismissal, ensureRequestFollowUps, type RequestFollowUp } from "./request-follow-ups";
// Företagskortet: företaget + kontakter + förfrågningar (med förslagsräknare) +
// anteckningar i ett svar. Delas av /api/crm/companies/[id] GET och MCP-verktyget
// crm_get_company — en implementation.
import { count, eq, getTableColumns, inArray, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { db as defaultDb } from "./db";
import { newestNotesFirst } from "./note-order";
import * as schema from "./schema";
import { companies, contacts, matches, notes, requests, type Company, type Contact, type Note, type Request } from "./schema";

type DB = LibSQLDatabase<typeof schema>;

export type CompanyDetail = Company & {
  contacts: Contact[];
  requests: (Request & { reminder: RequestFollowUp | null; dismissalRevision?: string | null; matchCount: number; sentMatchCount: number })[];
  notes: Note[];
};

export async function getCompanyDetail(id: string, opts?: { db?: DB }): Promise<CompanyDetail | null> {
  const db = opts?.db ?? defaultDb;

  const [company] = await db.select().from(companies).where(eq(companies.id, id));
  if (!company) return null;

  await ensureRequestFollowUps(db);
  const [companyContacts, companyRequests, companyNotes] = await Promise.all([
    db.select().from(contacts).where(eq(contacts.companyId, id)),
    db.select({
      ...getTableColumns(requests), reminder: schema.requestFollowUps, dismissalRevision: schema.requestDayDismissals.revision,
    }).from(requests)
      .leftJoin(schema.requestFollowUps, eq(schema.requestFollowUps.requestId, requests.id))
      .leftJoin(schema.requestDayDismissals, activeDayDismissal())
      .where(eq(requests.companyId, id)),
    db.select().from(notes).where(eq(notes.companyId, id)).orderBy(newestNotesFirst(notes.createdAt)),
  ]);

  // Both CRM sends and recorded external sends have status "sent".
  const requestIds = companyRequests.map((r) => r.id);
  const counts = requestIds.length
    ? await db
        .select({
          requestId: matches.requestId,
          matchCount: count(),
          sentMatchCount: count(sql`case when ${matches.status} = 'sent' then 1 end`),
        })
        .from(matches)
        .where(inArray(matches.requestId, requestIds))
        .groupBy(matches.requestId)
    : [];
  const countsByRequest = new Map(counts.map((row) => [row.requestId, row]));
  const requestsWithCounts = companyRequests.map((request) => {
    const counts = countsByRequest.get(request.id);
    return {
      ...request,
      matchCount: counts?.matchCount ?? 0,
      sentMatchCount: counts?.sentMatchCount ?? 0,
    };
  });

  return { ...company, contacts: companyContacts, requests: requestsWithCounts, notes: companyNotes };
}
