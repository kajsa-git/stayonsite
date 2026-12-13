import { approvedPropertyIds } from "@/lib/crm/approved-property-content";
import { completePublicDescription } from "@/lib/crm/public-description-translations";
import { db } from "@/lib/crm/db";
import { propertyImages, properties } from "@/lib/crm/schema";
import { galleryOrder, publicPropertyImageUrl } from "@/lib/crm/public-images";
import { r2, R2_BUCKET } from "@/lib/crm/r2";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { publicDisplayName } from "@/lib/crm/slug";
import { websiteStatusWhere } from "@/lib/crm/website-status-query";
import { and, asc, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Recheck CRM publication on every list refresh, including an empty result.
// Individual versioned images keep their own cache policy.
const listingHeaders = { "Cache-Control": "no-store" };

export async function GET() {
  const candidates = await db
    .select({
      id: properties.id,
      updatedAt: properties.updatedAt,
      publicName: properties.publicName,
      slug: properties.slug,
      city: properties.city,
      postalCode: properties.postalCode,
      squareMeters: properties.squareMeters,
      bedrooms: properties.bedrooms,
      beds: properties.beds,
      furnished: properties.furnished,
      garage: properties.garage,
      broadband: properties.broadband,
      kitchen: properties.kitchen,
      egetBoende: properties.egetBoende,
      parkingSpaces: properties.parkingSpaces,
      publicDescription: properties.publicDescription,
      publicDescriptionEn: properties.publicDescriptionEn,
      publicDescriptionPl: properties.publicDescriptionPl,
    })
    .from(properties)
    .where(and(eq(properties.published, true), websiteStatusWhere()))
    .orderBy(asc(properties.city));

  const approved = await approvedPropertyIds(candidates.map((p) => p.id), new Map(candidates.map((p) => [p.id, p.updatedAt])));
  const rows = candidates.filter((p) => approved.has(p.id));
  if (rows.length === 0) return NextResponse.json([], { headers: listingHeaders });

  // Hämta primärbilder för alla publicerade objekt
  const ids = rows.map((r) => r.id);
  const imgRows = await db
    .select({ id: propertyImages.id, propertyId: propertyImages.propertyId, key: propertyImages.key, thumbKey: propertyImages.thumbKey, alt: propertyImages.altText })
    .from(propertyImages)
    .where(inArray(propertyImages.propertyId, ids))
    .orderBy(...galleryOrder);

  // Gruppera bilder per objekt, primärbild först
  const imgsByProperty = new Map<string, typeof imgRows>();
  for (const img of imgRows) {
    if (!imgsByProperty.has(img.propertyId)) imgsByProperty.set(img.propertyId, []);
    imgsByProperty.get(img.propertyId)!.push(img);
  }

  // Objekt med en publik slug använder galleriets beständiga miniatyradresser.
  const latestApproved = await approvedPropertyIds(rows.map((p) => p.id), new Map(rows.map((p) => [p.id, p.updatedAt])));
  const result = await Promise.all(
    rows.filter((p) => latestApproved.has(p.id)).map(async (p) => {
      const imgs = (imgsByProperty.get(p.id) ?? []).slice(0, 6);
      const imageUrls = await Promise.all(
        imgs.map((img, index) =>
          p.slug ? publicPropertyImageUrl(p.slug, index + 1, "thumb", img.id) : getSignedUrl(r2, new GetObjectCommand({ Bucket: R2_BUCKET, Key: img.thumbKey ?? img.key }), { expiresIn: 3600 }),
        ),
      );
      // name = redigerbar rubrik (faller tillbaka till deterministiskt SEO-namn).
      // slug = ren URL; faller tillbaka till id tills backfill/sparning satt en slug.
      const name = publicDisplayName(
        p.publicName,
        { city: p.city, bedrooms: p.bedrooms, beds: p.beds },
        p.slug,
      );
      return { ...await completePublicDescription(p), name, slug: p.slug ?? p.id, imageUrls, imageAlts: imgs.map((img) => img.alt) };
    }),
  );

  return NextResponse.json(result, { headers: listingHeaders });
}
