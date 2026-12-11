import { createProperty } from "@/lib/crm/property-write";
import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { mergeOwnerIntoProperty } from "@/lib/crm/owners";
import { owners, properties, propertyImages, propertyIntakeNotifications, rentalReviews } from "@/lib/crm/schema";
import { R2_BUCKET, r2 } from "@/lib/crm/r2";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { and, asc, desc, eq, inArray, like, or } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = req.nextUrl.searchParams.get("q");
  const ownerId = req.nextUrl.searchParams.get("ownerId");
  let query = db
    .select({ property: properties, owner: owners, intakeId: propertyIntakeNotifications.propertyId, rentalReviewCheckOn: rentalReviews.checkOn })
    .from(properties)
    .leftJoin(propertyIntakeNotifications, eq(properties.id, propertyIntakeNotifications.propertyId))
    .leftJoin(owners, eq(properties.ownerId, owners.id))
    .leftJoin(rentalReviews, eq(properties.id, rentalReviews.propertyId));

  const conditions = [];
  if (ownerId) conditions.push(eq(properties.ownerId, ownerId));
  if (q) {
    const pat = `%${q}%`;
    conditions.push(
      or(
        like(properties.address, pat),
        like(properties.postalCode, pat),
        like(properties.city, pat),
        like(properties.notes, pat),
        like(owners.name, pat),
        like(owners.phone, pat),
        like(owners.email, pat),
        like(owners.contactPerson, pat)
      )
    );
  }
  if (conditions.length) {
    query = query.where(and(...conditions)) as typeof query;
  }

  const rows = await query;
  const merged = rows.map((row) => ({ ...mergeOwnerIntoProperty(row), websiteIntake: !!row.intakeId, rentalReviewCheckOn: row.rentalReviewCheckOn }));

  // Bifoga en liten presignerad thumbnail (första bilden) per objekt för listvyn.
  const ids = merged.map((p) => p.id);
  const firstKeyByProp = new Map<string, string>();
  if (ids.length) {
    const imgs = await db
      .select({ propertyId: propertyImages.propertyId, key: propertyImages.key })
      .from(propertyImages)
      .where(inArray(propertyImages.propertyId, ids))
      .orderBy(desc(propertyImages.isPrimary), asc(propertyImages.sortOrder), asc(propertyImages.createdAt));
    for (const im of imgs) if (!firstKeyByProp.has(im.propertyId)) firstKeyByProp.set(im.propertyId, im.key);
  }
  const withThumbs = await Promise.all(
    merged.map(async (p) => {
      const key = firstKeyByProp.get(p.id);
      return {
        ...p,
        thumbnailUrl: key
          ? await getSignedUrl(r2, new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }), { expiresIn: 3600 })
          : null,
      };
    })
  );
  return NextResponse.json(withThumbs);
}

export async function POST(req: NextRequest) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Grindar (postnummer, dubbletter, medgivande) och sidoeffekter bor i src/lib/crm/property-write.ts.
  const result = await createProperty(await req.json());
  if (result.ok === false) {
    return NextResponse.json(
      { error: result.error, ...(result.existing ? { existing: result.existing } : {}) },
      { status: result.status },
    );
  }
  const row = result.row;
  const [owner] = row.ownerId ? await db.select().from(owners).where(eq(owners.id, row.ownerId)) : [null];
  const [review] = row.status === "rented" ? await db.select({ checkOn: rentalReviews.checkOn }).from(rentalReviews).where(eq(rentalReviews.propertyId, row.id)) : [];
  return NextResponse.json(
    { ...mergeOwnerIntoProperty({ property: row, owner: owner ?? null }), rentalReviewCheckOn: review?.checkOn ?? null },
    { status: 201 },
  );
}

export const maxDuration = 300;
