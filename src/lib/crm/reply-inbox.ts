// SMS som väntar på svar i Min dag, grupperade per SMS-konversation.
import { and, inArray, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { db as defaultDb } from "./db";
import { listInbox, type InboxItem } from "./inbox-list";
import * as schema from "./schema";
import { requests } from "./schema";

type DB = LibSQLDatabase<typeof schema>;

export type SmsReply = Pick<
  InboxItem,
  "id" | "fromPhone" | "body" | "service" | "sentAt" | "ownerId" | "contactId" | "companyId" |
  "ownerName" | "contactName" | "companyName" | "repliedTo" | "replyStatus" | "directSms"
>;

export interface ReplyGroup {
  key: string;
  name: string;
  context: string | null; // företagsnamn, "Uthyrare", båda, eller null för okända
  companyName: string | null;
  companyId: string | null;
  contactId: string | null;
  ownerId: string | null;
  phone: string;
  latestAt: string;
  preview: string;
  sms: SmsReply[]; // nyast först
  openRequests: number; // företagets förfrågningar i incoming/matching/won
}

function oneLine(text: string, max = 160): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

export function groupReplies(sms: SmsReply[]): ReplyGroup[] {
  const groups = new Map<string, ReplyGroup>();
  for (const s of sms) {
    // Alla replyToInboxIds måste höra till samma mottagarnummer.
    let g = groups.get(s.fromPhone);
    if (!g) {
      g = {
        key: s.fromPhone,
        name: s.contactName ?? s.ownerName ?? s.companyName ?? s.fromPhone,
        context: null,
        companyName: s.companyName,
        companyId: s.companyId,
        contactId: s.contactId,
        ownerId: s.ownerId,
        phone: s.fromPhone,
        latestAt: s.sentAt,
        preview: oneLine(s.body),
        sms: [],
        openRequests: 0,
      };
      groups.set(s.fromPhone, g);
    }
    g.sms.push(s);
    g.ownerId ??= s.ownerId;
    g.companyName ??= s.companyName;
    g.companyId ??= s.companyId;
    g.contactId ??= s.contactId;
    if (s.sentAt > g.latestAt) {
      g.latestAt = s.sentAt;
      g.preview = oneLine(s.body);
    }
  }

  for (const g of groups.values()) {
    g.context = g.companyName
      ? g.ownerId ? `${g.companyName} · även uthyrare` : g.companyName
      : g.ownerId ? "Uthyrare" : null;
    g.sms.sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  }
  return [...groups.values()].sort((a, b) => b.latestAt.localeCompare(a.latestAt));
}

export interface ReplyInbox {
  groups: ReplyGroup[];
}

export async function computeReplyInbox(opts: { db?: DB } = {}): Promise<ReplyInbox> {
  const db = opts.db ?? defaultDb;
  const groups = groupReplies(await listInbox({ waitingSmsOnly: true, db }));

  const companyIds = [...new Set(groups.map((g) => g.companyId).filter(Boolean) as string[])];
  if (companyIds.length) {
    const counts = await db
      .select({ companyId: requests.companyId, n: sql<number>`count(*)` })
      .from(requests)
      .where(and(inArray(requests.companyId, companyIds), inArray(requests.status, ["incoming", "matching", "won"])))
      .groupBy(requests.companyId);
    const byCompany = new Map(counts.map((c) => [c.companyId, Number(c.n)]));
    for (const g of groups) if (g.companyId) g.openRequests = byCompany.get(g.companyId) ?? 0;
  }

  return { groups };
}
