import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { plusDaysStockholm, todayStockholm } from "@/lib/crm/date";
import { compareSchedule, listDayRequests, type CaseGroup } from "@/lib/crm/day-requests";
import { companies, contacts, emails, inboxMessages, notes, requests, requestFollowUps } from "@/lib/crm/schema";
import { and, asc, eq, gte, inArray, isNotNull, isNull, lte, max, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { dueRentalReviews } from "@/lib/crm/rental-review";
import { dueLandlordReminders } from "@/lib/crm/landlord-day-queue";
import { ensureRequestFollowUps } from "@/lib/crm/request-follow-ups";

export async function GET() {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const today = todayStockholm();
  await ensureRequestFollowUps(db);
  const [cases, calls, owners, rentalReviewRows, endings] = await Promise.all([
    listDayRequests(db, today),
    db.select({ id: companies.id, name: companies.name, followUpDate: companies.followUpDate,
      followUpTime: companies.followUpTime, followUpReason: companies.followUpReason })
      .from(companies).where(isNotNull(companies.followUpDate)),
    dueLandlordReminders(db, today, session.user?.id, true),
    dueRentalReviews(db, today),
    db.select({ requestId: requests.id, requestNumber: requests.requestNumber, city: requests.city,
      companyId: requests.companyId, companyName: companies.name, contactId: requests.contactId,
      endDate: requests.endDate, monthlyValue: requests.monthlyValue, status: requests.status,
      reminder: requestFollowUps })
      .from(requests).innerJoin(companies, eq(companies.id, requests.companyId))
      .leftJoin(requestFollowUps, eq(requestFollowUps.requestId, requests.id))
      .where(and(inArray(requests.status, ["won", "invoiced"]),
        gte(requests.endDate, plusDaysStockholm(-7)), lte(requests.endDate, plusDaysStockholm(30)),
        or(isNull(requests.endDateOngoing), eq(requests.endDateOngoing, false)),
        or(isNull(requestFollowUps.followUpDate), lte(requestFollowUps.followUpDate, today)),
        isNull(requests.renewalDismissedAt), isNull(requests.moveOutDoneAt)))
      .orderBy(asc(requests.endDate)),
  ]);

  const ids = [...new Set([...calls.map(c => c.id), ...cases.map(r => r.companyId), ...endings.map(r => r.companyId)])];
  const [people, lastNotes, lastEmails, lastSms] = await Promise.all([
    db.select({ id: contacts.id, companyId: contacts.companyId, name: contacts.name, phone: contacts.phone, isPrimary: contacts.isPrimary })
      .from(contacts).where(inArray(contacts.companyId, ids)),
    db.select({ companyId: notes.companyId, at: max(notes.createdAt) }).from(notes)
      .where(inArray(notes.companyId, ids)).groupBy(notes.companyId),
    db.select({ companyId: emails.companyId, at: max(emails.sentAt) }).from(emails)
      .where(inArray(emails.companyId, ids)).groupBy(emails.companyId),
    db.select({ companyId: inboxMessages.companyId, at: max(inboxMessages.sentAt) }).from(inboxMessages)
      .where(inArray(inboxMessages.companyId, ids)).groupBy(inboxMessages.companyId),
  ]);
  const last = new Map<string, string>();
  for (const r of [...lastNotes, ...lastEmails, ...lastSms]) {
    const date = r.at?.replace(" ", "T");
    if (r.companyId && date && date > (last.get(r.companyId) ?? "")) last.set(r.companyId, date);
  }
  const byId = new Map(people.map(p => [p.id, p]));
  const primary = new Map<string, typeof people[number]>();
  for (const p of people) if (!primary.has(p.companyId) || p.isPrimary) primary.set(p.companyId, p);
  function details(id: string, contactId?: string | null) {
    const p = contactId ? byId.get(contactId) : primary.get(id);
    const contact = p?.companyId === id ? p : null;
    return { contactName: contact?.name ?? null, contactPhone: contact?.phone ?? null, lastContactAt: last.get(id) ?? null };
  }
  const cards = cases.map(r => ({
    id: r.companyId, name: r.companyName, ...details(r.companyId, r.contactId),
    followUpDate: r.reminder?.followUpDate ?? null, followUpTime: r.reminder?.followUpTime ?? null,
    followUpReason: r.reminder?.followUpReason ?? null, openRequests: [r], group: r.group,
  }));
  const group = (name: CaseGroup) => cards.filter(c => c.group === name);
  const companyCards = calls.map(c => ({ ...c, ...details(c.id), openRequests: [] }));
  const followUps = [...companyCards.filter(c => c.followUpDate! <= today), ...group("followUps")].sort(compareSchedule);
  const planned = [...companyCards.filter(c => c.followUpDate! > today), ...group("planned")].sort(compareSchedule);
  const chaseLandlords = owners.filter(r => r.kind !== "waiting" && r.earliestDate! <= today);
  const plannedLandlords = owners.filter(r => r.kind === "manual" && r.earliestDate! > today);
  const waitingLandlords = owners.filter(r => r.kind === "waiting" && r.earliestDate! <= today);
  const rentalReviews = rentalReviewRows.map(r => ({
    source: "rentalReview" as const, propertyId: r.propertyId, address: r.address,
    ownerId: r.ownerId, ownerName: r.ownerName, ownerPhone: r.ownerPhone,
    earliestDate: r.checkOn, earliestTime: null,
    reason: "Uthyrd – kontrollera om tillgängligheten har ändrats",
  }));
  const renewals = endings.map(r => ({ ...r, ...details(r.companyId, r.contactId) }));
  return NextResponse.json({ followUps, planned, openWithoutFollowUp: group("openWithoutFollowUp"),
    dismissed: group("dismissed"), agreements: group("agreements"), toInvoice: group("toInvoice"), renewals, chaseLandlords,
    plannedLandlords, waitingLandlords, rentalReviews });
}
