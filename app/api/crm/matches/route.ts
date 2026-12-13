import { createMatch } from "@/lib/crm/entity-write";
import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { loadHistoricalMediationAcceptance, loadMediationAcceptances } from "@/lib/crm/mediation-acceptance";
import { matchEvents, matches, properties, propertyImages } from "@/lib/crm/schema";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

// GET /api/crm/matches?requestId=... → matches for a request, joined with property summary
export async function GET(req: NextRequest) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const requestId = req.nextUrl.searchParams.get("requestId");
  if (!requestId) return NextResponse.json({ error: "requestId required" }, { status: 400 });

  const rows = await db
    .select({
      id: matches.id,
      requestId: matches.requestId,
      propertyId: matches.propertyId,
      status: matches.status,
      matchScore: matches.matchScore,
      sentAt: matches.sentAt,
      followUpDate: matches.followUpDate,
      followUpReason: matches.followUpReason,
      kalkyl: matches.kalkyl,
      offerRentOut: matches.offerRentOut,
      offerStartDate: matches.offerStartDate,
      offerEndDate: matches.offerEndDate,
      offerOngoing: matches.offerOngoing,
      offerNote: matches.offerNote,
      promisedRentIn: matches.promisedRentIn,
      promisedStartDate: matches.promisedStartDate,
      promisedEndDate: matches.promisedEndDate,
      promisedConditions: matches.promisedConditions,
      promisedAt: matches.promisedAt,
      notes: matches.notes,
      createdAt: matches.createdAt,
      imageCount: sql<number>`(select count(*) from ${propertyImages} where ${propertyImages.propertyId} = ${matches.propertyId})`,
      propertyAddress: properties.address,
      propertyCity: properties.city,
      propertyRentIn: properties.rentIn,
      propertyRentOut: properties.rentOut,
      propertyOwnerId: properties.ownerId,
    })
    .from(matches)
    .leftJoin(properties, eq(matches.propertyId, properties.id))
    .where(eq(matches.requestId, requestId))
    .orderBy(desc(matches.createdAt));

  const signedByMatch = await loadMediationAcceptances(rows.map((r) => ({
    matchId: r.id, requestId: r.requestId, propertyId: r.propertyId, ownerId: r.propertyOwnerId,
  })));
  // Preserve the visible status of previously sent deals with evidence tied to
  // their own link. Historical owner-wide approvals never release a new offer.
  await Promise.all(rows.filter((r) => r.sentAt && !signedByMatch.has(r.id)).map(async (r) => {
    const historical = await loadHistoricalMediationAcceptance({
      matchId: r.id, requestId: r.requestId, propertyId: r.propertyId, ownerId: r.propertyOwnerId,
    });
    if (historical) signedByMatch.set(r.id, historical);
  }));

  // Senaste tillbakadragningen per match — kortet visar "skickat X → tillbaka-
  // draget Y" när erbjudandet dragits tillbaka. Händelsens data bär originalets
  // sentAt (nollas på matchen vid tillbakadragandet), createdAt är själva draget.
  const offerEvents = await db
    .select({ matchId: matchEvents.matchId, type: matchEvents.type, data: matchEvents.data, createdAt: matchEvents.createdAt })
    .from(matchEvents)
    .where(and(
      eq(matchEvents.requestId, requestId),
      inArray(matchEvents.type, ["offer_withdrawn", "offer_external_sent", "offer_external_unmarked"]),
    ))
    .orderBy(desc(matchEvents.createdAt), desc(sql`rowid`));
  const withdrawnByMatch = new Map<string, { withdrawnAt: string | null; withdrawnSentAt: string | null }>();
  const externalByMatch = new Map<string, boolean>();
  for (const event of offerEvents) {
    if (event.type === "offer_withdrawn") {
      if (withdrawnByMatch.has(event.matchId)) continue;
      withdrawnByMatch.set(event.matchId, {
        withdrawnAt: event.createdAt,
        withdrawnSentAt: typeof event.data?.sentAt === "string" ? event.data.sentAt : null,
      });
    } else if (!externalByMatch.has(event.matchId)) {
      externalByMatch.set(event.matchId, event.type === "offer_external_sent");
    }
  }

  return NextResponse.json(
    rows.map((r) => ({
      ...r,
      landlordSignedName: signedByMatch.get(r.id)?.acceptedName ?? null,
      landlordSignedAt: signedByMatch.get(r.id)?.acceptedAt ?? null,
      withdrawnAt: withdrawnByMatch.get(r.id)?.withdrawnAt ?? null,
      withdrawnSentAt: withdrawnByMatch.get(r.id)?.withdrawnSentAt ?? null,
      sentExternally: externalByMatch.get(r.id) ?? false,
    }))
  );
}

export async function POST(req: NextRequest) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const result = await createMatch(await req.json());
  if (result.ok === false) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.row, { status: 201 });
}
