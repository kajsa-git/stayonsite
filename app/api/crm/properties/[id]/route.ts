import { applyPropertyUpdate } from "@/lib/crm/property-write";
import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { deletePropertyDeep } from "@/lib/crm/cascade-delete";
import { indexOwner, removeFromIndex } from "@/lib/crm/search-index";
import { mergeOwnerIntoProperty } from "@/lib/crm/owners";
import { landlordImageCandidates, owners, properties, propertyImages, rentalReviews } from "@/lib/crm/schema";
import { R2_BUCKET, r2 } from "@/lib/crm/r2";
import { imageObjectKeys } from "@/lib/crm/image-variants";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  // Publiceringsgrindar, HUS-granskning, SEO-kontroll och sidoeffekter bor i
  // src/lib/crm/property-write.ts (delas med MCP-verktygen).
  const result = await applyPropertyUpdate(id, await req.json(), { manualPublication: req.nextUrl.searchParams.get("manualPublication") === "1" });
  if (result.ok === false) {
    return NextResponse.json(
      { error: result.error, ...(result.existing ? { existing: result.existing } : {}) },
      { status: result.status },
    );
  }
  const row = result.row;
  const [owner] = row.ownerId ? await db.select().from(owners).where(eq(owners.id, row.ownerId)) : [null];
  const [review] = row.status === "rented" ? await db.select({ checkOn: rentalReviews.checkOn }).from(rentalReviews).where(eq(rentalReviews.propertyId, row.id)) : [];
  return NextResponse.json({ ...mergeOwnerIntoProperty({ property: row, owner: owner ?? null }), rentalReviewCheckOn: review?.checkOn ?? null });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const [existing] = await db.select({ ownerId: properties.ownerId }).from(properties).where(eq(properties.id, id));
  // Hämta R2-nycklarna INNAN raderingen (bildraderna försvinner i transaktionen).
  const imageKeys = (
    await db
      .select({ key: propertyImages.key, thumbKey: propertyImages.thumbKey, displayKey: propertyImages.displayKey })
      .from(propertyImages)
      .where(eq(propertyImages.propertyId, id))
  ).flatMap(imageObjectKeys);
  const candidateKeys = (await db.select({ key: landlordImageCandidates.objectKey }).from(landlordImageCandidates)
    .where(eq(landlordImageCandidates.propertyId, id))).map((row) => row.key).filter((key): key is string => !!key);

  await db.transaction((tx) => deletePropertyDeep(tx, id));

  // Städa bildobjekten i R2 (best-effort — DB-raderingen har redan lyckats).
  await Promise.all(
    [...new Set([...imageKeys, ...candidateKeys])].map((key) =>
      r2.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key })).catch((e) => console.error("R2 delete:", e)),
    ),
  );

  await removeFromIndex("property", id).catch((e) => console.error("search-index property delete:", e));
  if (existing?.ownerId) {
    await indexOwner(existing.ownerId).catch((e) => console.error("search-index owner:", e));
  }
  return NextResponse.json({ ok: true });
}

export const maxDuration = 300;
