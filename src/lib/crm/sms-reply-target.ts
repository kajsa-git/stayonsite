import { sql, type SQL } from "drizzle-orm";
import { normalizePhoneE164 } from "./phone-links";
import { inboxMessages, landlordSmsReceipts, type InboxMessage } from "./schema";

// Older Messages imports have no service or receipt. A known group or
// unknown conversation cannot be answered through a single phone number.
export function mobileService(column: SQL) {
  return sql`lower(coalesce(${column}, '')) IN ('sms', 'imessage', 'mms', 'rcs', '')`;
}

export function directSmsCondition() {
  // Both tables have "guid". Keep the outer column qualified even when
  // Drizzle strips single-table prefixes from the SELECT list.
  const inboxGuid = sql`${inboxMessages}.${sql.identifier(inboxMessages.guid.name)}`;
  return sql`(${mobileService(sql`${inboxMessages.service}`)} AND NOT EXISTS (
    SELECT 1 FROM ${landlordSmsReceipts} r
    WHERE r.guid = ${inboxGuid} AND r.conversation_kind <> 'direct'
  ))`.mapWith(Boolean);
}

export type SmsReplyTarget = {
  phone: string;
  replyToInboxIds: string[];
  ownerId?: string;
  contactId?: string;
};

// Use the original sender, even when the contact has since changed number.
export function smsReplyTarget(row: Pick<InboxMessage, "id" | "direction" | "fromPhone" | "contactId" | "ownerId"> & {
  directSms: boolean;
}): SmsReplyTarget | undefined {
  if (!row.directSms || row.direction !== "in" || normalizePhoneE164(row.fromPhone) !== row.fromPhone) return;
  return {
    phone: row.fromPhone,
    replyToInboxIds: [row.id],
    ownerId: row.ownerId ?? undefined,
    contactId: row.contactId ?? undefined,
  };
}
