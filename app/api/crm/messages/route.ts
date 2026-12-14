import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { smsOutboxFilter } from "@/lib/crm/inbox-list";
import { normalizePhoneE164 } from "@/lib/crm/phone-links";
import { inboxMessages, outboxMessages } from "@/lib/crm/schema";
import { directSmsCondition } from "@/lib/crm/sms-reply-target";
import { readSmsThread } from "@/lib/crm/sms-thread";
import { and, desc, eq, inArray } from "drizzle-orm";
import { nanoid } from "nanoid";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MAX_BODY_CHARS = 1600;

// POST — köa ett meddelande. Mac-agenten plockar upp det inom ~30 s och
// skickar via Messages.app (iMessage, fallback SMS).
// Med { draft: true } sparas det i stället som UTKAST: agenten ser det aldrig
// (den claimar bara status='queued') förrän det godkänns via PATCH /messages/[id].
export async function POST(req: NextRequest) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const raw = (await req.json().catch(() => null)) ?? {};
  const toPhone = normalizePhoneE164(typeof raw.toPhone === "string" ? raw.toPhone : null);
  const body = typeof raw.body === "string" ? raw.body.trim() : "";

  if (!toPhone) return NextResponse.json({ error: "Ogiltigt telefonnummer" }, { status: 400 });
  if (!body) return NextResponse.json({ error: "Meddelandet är tomt" }, { status: 400 });
  if (body.length > MAX_BODY_CHARS) {
    return NextResponse.json({ error: `Max ${MAX_BODY_CHARS} tecken` }, { status: 400 });
  }
  let replyToInboxIds: string[] | null = null;
  if (raw.replyToInboxIds !== undefined) {
    if (!Array.isArray(raw.replyToInboxIds) || raw.replyToInboxIds.length === 0 || raw.replyToInboxIds.length > 200 || raw.replyToInboxIds.some((id) => typeof id !== "string")) {
      return NextResponse.json({ error: "Ogiltiga meddelanden att svara på" }, { status: 400 });
    }
    replyToInboxIds = [...new Set(raw.replyToInboxIds as string[])];
  }

  async function save(writer: Pick<typeof db, "insert">) {
    const [row] = await writer.insert(outboxMessages).values({
      id: nanoid(),
      toPhone,
      body,
      status: raw.draft === true ? "draft" : "queued",
      ownerId: typeof raw.ownerId === "string" ? raw.ownerId : null,
      contactId: typeof raw.contactId === "string" ? raw.contactId : null,
      replyToInboxIds,
    }).returning();
    return NextResponse.json(row, { status: 201 });
  }
  if (!replyToInboxIds && raw.draft === true) return save(db);

  // Två öppna CRM-flikar får inte kunna köa varsitt svar på samma SMS.
  return db.transaction(async (tx) => {
    if (replyToInboxIds) {
      const matched = await tx.select({ id: inboxMessages.id }).from(inboxMessages)
        .where(and(inArray(inboxMessages.id, replyToInboxIds), eq(inboxMessages.fromPhone, toPhone),
          eq(inboxMessages.direction, "in"), directSmsCondition()));
      if (matched.length !== replyToInboxIds.length) {
        return NextResponse.json({ error: "Kontrollera att alla meddelanden hör till samma enskilda SMS-tråd." }, { status: 400 });
      }
    }

    const smsOnly = await smsOutboxFilter(tx);
    const pending = await tx.select({ ids: outboxMessages.replyToInboxIds, text: outboxMessages.body }).from(outboxMessages)
      .where(and(eq(outboxMessages.toPhone, toPhone), smsOnly, inArray(outboxMessages.status, ["queued", "sending"])));
    if (pending.some(({ ids, text }) => ids && replyToInboxIds
      ? ids.some(id => replyToInboxIds.includes(id))
      : text.trim() === body)) {
      return NextResponse.json({ error: "Ett svar är redan köat eller håller på att skickas." }, { status: 409 });
    }
    return save(tx);
  });
}

// GET ?thread=1&phone=+46… — SMS-tråd med inkommande svar och utkorgens status.
// GET ?phone=+46… — senaste meddelandena till ett nummer (för dialogens historik).
// GET ?status=draft — väntande utkast (Utkast-panelen i Min dag).
export async function GET(req: NextRequest) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const phone = normalizePhoneE164(req.nextUrl.searchParams.get("phone"));
  if (req.nextUrl.searchParams.get("thread") === "1") {
    if (!phone) return NextResponse.json({ error: "Ogiltigt telefonnummer" }, { status: 400 });
    return NextResponse.json({ messages: await readSmsThread(phone) });
  }

  const status = req.nextUrl.searchParams.get("status");
  if (status === "draft") {
    const rows = await db.select().from(outboxMessages).where(eq(outboxMessages.status, "draft")).orderBy(desc(outboxMessages.createdAt)).limit(100);
    return NextResponse.json(rows);
  }

  const rows = phone
    ? await db.select().from(outboxMessages).where(eq(outboxMessages.toPhone, phone)).orderBy(desc(outboxMessages.createdAt)).limit(10)
    : await db.select().from(outboxMessages).orderBy(desc(outboxMessages.createdAt)).limit(50);
  return NextResponse.json(rows);
}
