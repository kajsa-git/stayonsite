import { and, desc, eq, sql } from "drizzle-orm";
import { emailDomain, isOwnDomain, parseAddressList, splitStoredEmails } from "./email-matching";
import type { DB } from "./mcp/shape";
import { messengerThreadId } from "./messenger";
import { normalizePhoneE164 } from "./phone-links";
import { companies, contacts, emails, inboxMessages, landlordSmsReceipts, outboxMessages, owners, requestQualifications, requests } from "./schema";

export interface ReviewContact {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  emails: string[];
  lastChannel: "email" | "sms" | "whatsapp" | "messenger" | null;
  lastAt: string | null;
  messengerUrl: string | null;
}

export interface ReviewContacts {
  companyId: string;
  requestContactId: string | null;
  language: "sv" | "en" | "pl";
  contacts: ReviewContact[];
}

export function reviewEmails(raw: string | null): string[] {
  return [...new Set(splitStoredEmails(raw).filter((address) => !isOwnDomain(emailDomain(address))))];
}

// Äldre nummer kan vara lokalt formaterade. Läs bara aktuella E.164-nummer
// och äldre format, så att t.ex. 070… och +4670… räknas som samma nummer.
async function sharedPhones(db: DB, numbers: string[]) {
  const shared = new Set<string>();
  if (!numbers.length) return shared;
  const filter = sql`phone IN ${numbers} OR phone NOT LIKE '+%' OR substr(phone, 2) GLOB '*[^0-9]*'`;
  const rows = await db.all<{ phone: string }>(sql`
    SELECT phone FROM ${contacts} WHERE ${filter}
    UNION ALL SELECT phone FROM ${owners} WHERE ${filter}`);
  const seen = new Set<string>();
  for (const row of rows) {
    const phone = normalizePhoneE164(row.phone);
    if (!phone) continue;
    if (seen.has(phone)) shared.add(phone);
    seen.add(phone);
  }
  return shared;
}

type Event = { contactId: string | null; channel: NonNullable<ReviewContact["lastChannel"]>; address: string; at: string };

// Begränsa historiken till respektive kundkontakt. Hämta endast motpart och
// senaste tid per kanal/adress, aldrig ämnesrader eller meddelandetexter.
async function recentChannels(db: DB, companyId: string, requestId: string) {
  const layers = await db.all<{ name: string }>(sql`SELECT name FROM sqlite_master WHERE type = 'table'
    AND name IN ('crm_messenger_threads','crm_messenger_messages','crm_outbox_channels')`);
  const tables = new Set(layers.map((r) => r.name));
  const routing = tables.has("crm_outbox_channels");
  const linked = sql`m.contact_id IN (SELECT id FROM ${contacts} WHERE company_id = ${companyId})`;
  const party = sql`m.owner_id IS NULL AND (m.company_id IS NULL OR m.company_id = ${companyId}) AND m.direction IN ('in', 'out')`;
  const messenger = tables.has("crm_messenger_threads") && tables.has("crm_messenger_messages") ? sql`
    UNION ALL SELECT m.contact_id, 'messenger', m.thread_id, t.seen_at
    FROM crm_messenger_threads m JOIN crm_messenger_messages t ON t.thread_id = m.thread_id
    WHERE m.owner_id IS NULL AND ${linked}` : sql``;
  return db.all<Event>(sql`
    WITH events(contactId, channel, address, stamp) AS (
      SELECT m.contact_id, 'email', CASE WHEN m.direction = 'in' THEN m.from_email ELSE m.to_email END, m.sent_at
      FROM ${emails} m WHERE ${party} AND (m.request_id IS NULL OR m.request_id = ${requestId})
        AND (${linked} OR (m.contact_id IS NULL AND m.request_id = ${requestId}))
      UNION ALL SELECT m.contact_id, CASE WHEN lower(m.service) = 'whatsapp' THEN 'whatsapp' ELSE 'sms' END,
        m.from_phone, m.sent_at FROM ${inboxMessages} m WHERE ${party} AND ${linked}
        AND lower(coalesce(m.service, '')) IN ('', 'sms', 'mms', 'imessage', 'rcs', 'whatsapp')
        AND NOT EXISTS (SELECT 1 FROM ${landlordSmsReceipts} r WHERE r.guid = m.guid AND r.conversation_kind <> 'direct')
      UNION ALL SELECT m.contact_id, ${routing ? sql`coalesce(oc.channel, 'sms')` : sql`'sms'`},
        m.to_phone, coalesce(m.sent_at, m.created_at) FROM ${outboxMessages} m
        ${routing ? sql`LEFT JOIN crm_outbox_channels oc ON oc.outbox_id = m.id` : sql``}
        WHERE m.owner_id IS NULL AND ${linked} AND m.status = 'sent'
        ${routing ? sql`AND (oc.outbox_id IS NULL OR oc.channel IN ('sms', 'whatsapp'))` : sql``}
      ${messenger}
    )
    SELECT contactId, channel, address, max(strftime('%Y-%m-%dT%H:%M:%fZ', stamp)) AS at
    FROM events GROUP BY contactId, channel, address HAVING at IS NOT NULL ORDER BY at DESC`);
}

export async function getReviewContacts(requestId: string, db: DB): Promise<ReviewContacts | null> {
  const [request] = await db.select({
    companyId: requests.companyId, contactId: requests.contactId,
    locale: requestQualifications.locale, languages: companies.languages,
  }).from(requests).innerJoin(companies, eq(companies.id, requests.companyId))
    .leftJoin(requestQualifications, and(eq(requestQualifications.requestId, requests.id), eq(requestQualifications.companyId, requests.companyId)))
    .where(eq(requests.id, requestId));
  if (!request) return null;
  const { companyId } = request;
  const language = [request.locale, ...(request.languages ?? [])].find((v) => v === "sv" || v === "en" || v === "pl") ?? "sv";
  const rows = await db.select({ id: contacts.id, name: contacts.name, phone: contacts.phone, email: contacts.email })
    .from(contacts).where(eq(contacts.companyId, companyId)).orderBy(desc(contacts.isPrimary), contacts.name, contacts.id);
  const people = new Map<string, ReviewContact>();
  for (const row of rows) {
    const addresses = reviewEmails(row.email);
    people.set(row.id, {
      id: row.id, name: row.name, phone: normalizePhoneE164(row.phone), email: null, emails: addresses,
      lastChannel: null, lastAt: null, messengerUrl: null,
    });
  }
  const result: ReviewContacts = {
    companyId, language, requestContactId: people.has(request.contactId) ? request.contactId : null, contacts: [...people.values()],
  };
  if (!people.size) return result;
  const [shared, events] = await Promise.all([
    sharedPhones(db, result.contacts.flatMap((c) => c.phone ? [c.phone] : [])),
    recentChannels(db, companyId, requestId),
  ]);
  for (const { contactId, channel, address, at } of events) {
    const addresses = channel === "email" ? parseAddressList(address) : [];
    let person = contactId === null ? undefined : people.get(contactId);
    if (contactId === null && channel === "email") {
      // Ett mejl kopplat enbart till uppdraget måste ha en entydig motpart.
      const matches = result.contacts.filter((c) => addresses.some((a) => c.emails.includes(a.email)));
      if (matches.length !== 1) continue;
      person = matches[0];
    }
    if (!person) continue;
    if (channel === "email") {
      const match = addresses.find((a) => person.emails.includes(a.email));
      if (!match) continue;
      person.email ??= match.email;
    } else if (channel === "messenger") {
      const url = `https://www.facebook.com/messages/t/${address}`;
      if (messengerThreadId(url) !== address) continue;
      person.messengerUrl ??= url;
    } else if (!person.phone || shared.has(person.phone) || normalizePhoneE164(address) !== person.phone) continue;
    person.lastChannel ??= channel;
    person.lastAt ??= at;
  }
  for (const person of people.values()) person.email ??= person.emails[0] ?? null;
  return result;
}
