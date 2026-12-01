import { requireApprovedSession } from "@/lib/crm/auth";
import { plusDaysStockholm } from "@/lib/crm/date";
import { db } from "@/lib/crm/db";
import { sanitizeKalkyl } from "@/lib/crm/kalkyl";
import { loadMediationAcceptance } from "@/lib/crm/mediation-acceptance";
import { companies, matches, matchEvents, properties, requests } from "@/lib/crm/schema";
import { and, eq, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import { NextRequest, NextResponse } from "next/server";

const OFFER_KEYS = ["offerRentOut", "offerStartDate", "offerEndDate", "offerOngoing", "offerNote"] as const;
const PROMISE_KEYS = ["promisedRentIn", "promisedStartDate", "promisedEndDate", "promisedConditions"] as const;

const VALID = ["suggested", "sent", "accepted", "rejected"];

const EXTERNAL_SEND_TRANSITIONS = {
  record: { from: "suggested", to: "sent", event: "offer_external_sent" },
  undo: { from: "sent", to: "suggested", event: "offer_external_unmarked" },
  restore: { from: "rejected", to: "sent", event: "offer_external_sent" },
} as const;

async function updateExternalSend(id: string, action: keyof typeof EXTERNAL_SEND_TRANSITIONS) {
  const { from, to, event } = EXTERNAL_SEND_TRANSITIONS[action];
  return db.transaction(async (tx) => {
    // sentAt styr synligheten på kundlänken. Ett redan gjort utskick loggas internt.
    const [saved] = await tx.update(matches).set({ status: to })
      .where(and(eq(matches.id, id), eq(matches.status, from), isNull(matches.sentAt)))
      .returning();
    if (saved) {
      await tx.insert(matchEvents).values({
        id: nanoid(),
        matchId: id,
        requestId: saved.requestId,
        actor: "internal",
        type: event,
        createdAt: new Date().toISOString(),
      });
      return NextResponse.json(saved);
    }

    const [current] = await tx.select().from(matches).where(eq(matches.id, id)).limit(1);
    if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (current.status === to && current.sentAt == null) return NextResponse.json(current);
    return NextResponse.json({ error: "Förslagets status har ändrats. Ladda om och försök igen." }, { status: 409 });
  });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  if ("externalSend" in body) {
    const { externalSend } = body;
    if (externalSend !== "record" && externalSend !== "undo" && externalSend !== "restore") {
      return NextResponse.json({ error: "Invalid external send action" }, { status: 400 });
    }
    return updateExternalSend(id, externalSend);
  }

  if (body.status && !VALID.includes(body.status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  if (body.status === "sent") {
    const [current] = await db.select({
      requestId: matches.requestId, propertyId: matches.propertyId,
      sentAt: matches.sentAt, ownerId: properties.ownerId,
    }).from(matches).leftJoin(properties, eq(properties.id, matches.propertyId))
      .where(eq(matches.id, id)).limit(1);
    if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });
    // Do not retroactively hide or interrupt an offer already sent.
    if (!current.sentAt) {
      const accepted = await loadMediationAcceptance({ matchId: id, ...current });
      if (!accepted) return NextResponse.json({
        error: "Uthyraren behöver godkänna förmedlingsvillkoren för den här förfrågan innan bostaden kan skickas till kunden.",
      }, { status: 409 });
    }
  }

  // Whitelist redigerbara fält — klienten får aldrig repeka requestId/propertyId eller byta id.
  const ALLOWED = [
    "status", "matchScore", "followUpDate", "followUpReason", "notes", "kalkyl",
    // Stämplade affärsvillkor (fas 1) — erbjudandet till kund resp. löftet till uthyraren.
    "offerRentOut", "offerStartDate", "offerEndDate", "offerOngoing", "offerNote",
    "promisedRentIn", "promisedStartDate", "promisedEndDate", "promisedConditions",
  ] as const;
  const data: Record<string, unknown> = {};
  for (const key of ALLOWED) {
    if (key in body) data[key] = body[key];
  }
  if ("kalkyl" in data) data.kalkyl = sanitizeKalkyl(data.kalkyl);
  // Löftesstämpeln sätts av servern i samma ögonblick villkoren bekräftas —
  // klienten kan aldrig backdatera ett löfte.
  if (["promisedRentIn", "promisedStartDate", "promisedEndDate", "promisedConditions"].some((k) => k in data)) {
    data.promisedAt = new Date().toISOString();
  }
  // Stamp sentAt when a suggestion is marked as sent
  if (body.status === "sent") {
    data.sentAt = new Date().toISOString();
  }
  // Spegeln av sent-stämpeln: status → suggested på ett skickat erbjudande är
  // "dra tillbaka" — sentAt nollas så kortet försvinner från kundlänken (kunden
  // ser väntsidan tills nästa skick). Villkoren (offer_*) behålls som utgångsläge
  // vid omskick; själva tillbakadragningen loggas i crm_match_events nedan.
  let withdrawnSentAt: string | null = null;
  if (body.status === "suggested") {
    const [current] = await db.select({ sentAt: matches.sentAt }).from(matches).where(eq(matches.id, id));
    if (current?.sentAt) {
      withdrawnSentAt = current.sentAt;
      data.sentAt = null;
    }
  }

  const [row] = await db.update(matches).set(data).where(eq(matches.id, id)).returning();
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Skickat erbjudande → återkomst på KUNDEN (+3 dagar, Återkomster-kön) —
  // det är kunden som ska svara, inte uthyraren (Kajsas beslut 2026-07-13;
  // ersätter den gamla auto-uppföljningen på förslaget). En redan inplanerad
  // TIDIGARE återkomst rörs inte.
  if (body.status === "sent") {
    try {
      const target = plusDaysStockholm(3);
      const [reqRow] = await db
        .select({ companyId: requests.companyId })
        .from(requests)
        .where(eq(requests.id, row.requestId));
      if (reqRow) {
        const [comp] = await db
          .select({ followUpDate: companies.followUpDate })
          .from(companies)
          .where(eq(companies.id, reqRow.companyId));
        if (!comp?.followUpDate || comp.followUpDate > target) {
          await db
            .update(companies)
            .set({ followUpDate: target, followUpReason: "Väntar svar på erbjudande" })
            .where(eq(companies.id, reqRow.companyId));
        }
      }
    } catch (e) {
      console.error("kund-återkomst vid skickat erbjudande:", e);
    }
  }

  // Förhandlingen snurrar — varje omstämpling av villkor loggas med en kopia av
  // värdena (crm_match_events) så historiken aldrig går förlorad. Loggfel får
  // inte fälla skrivningen: villkoren är redan sparade på affären.
  try {
    const events: (typeof matchEvents.$inferInsert)[] = [];
    if (OFFER_KEYS.some((k) => k in data)) {
      events.push({
        id: nanoid(),
        matchId: id,
        requestId: row.requestId,
        actor: "internal",
        type: "offer_terms",
        data: {
          rentOut: row.offerRentOut,
          startDate: row.offerStartDate,
          endDate: row.offerEndDate,
          ongoing: row.offerOngoing,
          note: row.offerNote,
        },
      });
    }
    if (withdrawnSentAt) {
      events.push({
        id: nanoid(),
        matchId: id,
        requestId: row.requestId,
        actor: "internal",
        type: "offer_withdrawn",
        data: {
          sentAt: withdrawnSentAt,
          rentOut: row.offerRentOut,
          startDate: row.offerStartDate,
          endDate: row.offerEndDate,
          ongoing: row.offerOngoing,
          note: row.offerNote,
        },
      });
    }
    if (PROMISE_KEYS.some((k) => k in data)) {
      events.push({
        id: nanoid(),
        matchId: id,
        requestId: row.requestId,
        actor: "internal",
        type: "promised_terms",
        data: {
          rentIn: row.promisedRentIn,
          startDate: row.promisedStartDate,
          endDate: row.promisedEndDate,
          conditions: row.promisedConditions,
        },
      });
    }
    if (events.length) await db.insert(matchEvents).values(events);
  } catch (e) {
    console.error("match-event log:", e);
  }

  return NextResponse.json(row);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await db.delete(matches).where(eq(matches.id, id));
  return NextResponse.json({ ok: true });
}
