import type { LocalizedString } from "@/types/localized";
import { approvedPropertyIds } from "./approved-property-content";
import { completePublicDescription } from "./public-description-translations";
import { eq } from "drizzle-orm";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { db } from "./db";
import { workerStorage } from "./cloudflare-sqlite";
import { formatSwedishPostal, isSwedishCountry } from "./owners";
import { R2_BUCKET, r2 } from "./r2";
import { galleryOrder, publicPropertyImagePath } from "./public-images";
import { properties, propertyImages, type Property } from "./schema";
import { hasWebsitePropertyStatus } from "./publication";

// Tenant-säkra kolumner som får visas publikt. ALDRIG address, owner-* eller rent/price.
const PUBLIC_COLUMNS = {
  id: properties.id,
  updatedAt: properties.updatedAt,
  published: properties.published,
  publishConsentAt: properties.publishConsentAt,
  prospektPublished: properties.prospektPublished,
  status: properties.status,
  publicName: properties.publicName,
  slug: properties.slug,
  postalCode: properties.postalCode,
  city: properties.city,
  country: properties.country,
  squareMeters: properties.squareMeters,
  bedrooms: properties.bedrooms,
  beds: properties.beds,
  bathrooms: properties.bathrooms,
  washingMachines: properties.washingMachines,
  dryers: properties.dryers,
  dishwasher: properties.dishwasher,
  parkingSpaces: properties.parkingSpaces,
  kitchen: properties.kitchen,
  broadband: properties.broadband,
  garage: properties.garage,
  linensIncluded: properties.linensIncluded,
  heatWaterIncluded: properties.heatWaterIncluded,
  furnished: properties.furnished,
  egetBoende: properties.egetBoende,
  skick: properties.skick,
  skickEn: properties.skickEn,
  skickPl: properties.skickPl,
  publicDescription: properties.publicDescription,
  publicDescriptionEn: properties.publicDescriptionEn,
  publicDescriptionPl: properties.publicDescriptionPl,
  inclusions: properties.inclusions,
  inclusionsEn: properties.inclusionsEn,
  inclusionsPl: properties.inclusionsPl,
  distances: properties.distances,
  moveInFrom: properties.moveInFrom,
  availableTo: properties.availableTo,
} as const;

export type PublicPropertyRow = Pick<Property, Exclude<keyof typeof PUBLIC_COLUMNS, "updatedAt" | "publishConsentAt">>;

export type PublicProperty = {
  row: PublicPropertyRow;
  images: string[];
  imageAlts?: (LocalizedString | null)[];
  mapCoords: { lat: number; lng: number } | null;
  mapArea: string;
};

// Geokodar postnummer-OMRÅDET (aldrig exakt adress) via OSM Nominatim — server-side, ingen nyckel.
// Landsmedvetet: svenskt postnummer formateras "XXX XX", annars används värdet rått. Resultatet cachas.
// Postnumret provas före orten: ortsnamn är inte alltid unika (t.ex. Vikbolandet finns även i Heby)
// och Nominatim kan annars returnera rätt ortsnamn i fel län trots ett motstridigt postnummer.
export function buildAreaGeocodeQueries(
  postalCode?: string | null,
  city?: string | null,
  country?: string | null,
): string[] {
  const swede = isSwedishCountry(country);
  const postal = swede
    ? (postalCode ?? "").replace(/\s+/g, "").replace(/^(\d{3})(\d{2})$/, "$1 $2")
    : (postalCode ?? "").trim();
  const c = (city ?? "").trim();
  const countryName = swede ? "Sweden" : (country ?? "").trim();
  const cn = countryName ? `&country=${encodeURIComponent(countryName)}` : "";
  const queries: string[] = [];
  if (postal) queries.push(`postalcode=${encodeURIComponent(postal)}${cn}`);
  if (postal && c) queries.push(`postalcode=${encodeURIComponent(postal)}&city=${encodeURIComponent(c)}${cn}`);
  if (c) queries.push(`city=${encodeURIComponent(c)}${cn}`);
  return queries;
}

export async function geocodeArea(
  postalCode?: string | null,
  city?: string | null,
  country?: string | null,
): Promise<{ lat: number; lng: number } | null> {
  // Nominatims mittpunkt för 531 32 ligger i Vänern. Använd Limtorget i
  // Gamla staden som områdescentrum även om den gamla träffen finns i cachen.
  if (isSwedishCountry(country) && formatSwedishPostal(postalCode) === "531 32") {
    return { lat: 58.503, lng: 13.166 };
  }

  const headers = { "User-Agent": "StayOnSite/1.0 (kajsa@stayonsite.se)" };
  for (const params of buildAreaGeocodeQueries(postalCode, city, country)) {
    try {
      const kv = workerStorage()?.kv;
      const key = "geocode:v1:" + params;
      const saved = kv?.get(key) as { lat:number; lng:number } | undefined;
      if (saved) return saved;
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&${params}`, {
        headers,
        cache: "force-cache",
      });
      if (!res.ok) continue;
      const j = (await res.json()) as { lat: string; lon: string }[];
      if (Array.isArray(j) && j[0]) {
        const point = { lat: parseFloat(j[0].lat), lng: parseFloat(j[0].lon) };
        if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
        kv?.put(key, point);
        return point;
      }
    } catch {
      /* prova nästa variant */
    }
  }
  return null;
}

// Laddar ett publikt objekt via slug ELLER id (slug först, id som fallback för äldre prospekt-länkar).
// Tre oberoende ytor:
//   surface: "web"      → publika listsidan/detaljsidan. Kräver published = true och tillåten status.
//   surface: "prospekt" → delbar prospekt-länk. Kräver prospektPublished = true (oberoende av status/hemsida).
//   surface: "offer"    → kundens erbjudandelänk (/erbjudande/<token>). Ingen publiceringsgate här —
//                         åtkomsten styrs av share-länkens token + att erbjudandet är skickat
//                         (se deal-projection.ts). Samma tenant-säkra kolumner som övriga ytor.
// Returnerar null om objektet saknas eller inte får visas på den begärda ytan.
export async function loadPublicProperty(
  idOrSlug: string,
  opts: { surface: "web" | "prospekt" | "offer" },
): Promise<PublicProperty | null> {
  const bySlug = await db.select(PUBLIC_COLUMNS).from(properties).where(eq(properties.slug, idOrSlug)).limit(1);
  const [row] = bySlug.length
    ? bySlug
    : await db.select(PUBLIC_COLUMNS).from(properties).where(eq(properties.id, idOrSlug)).limit(1);
  if (!row) return null;
  if (opts.surface === "web") {
    if (!row.published || !hasWebsitePropertyStatus(row.status, row.publishConsentAt)) return null;
  } else if (opts.surface === "prospekt") {
    if (!row.prospektPublished) return null;
  }

  const imgRows = await db
    .select({ id: propertyImages.id, altText: propertyImages.altText, key: propertyImages.key, displayKey: propertyImages.displayKey })
    .from(propertyImages)
    .where(eq(propertyImages.propertyId, row.id))
    .orderBy(...galleryOrder);
  if (!(await approvedPropertyIds([row.id], new Map([[row.id, row.updatedAt]]))).has(row.id)) return null;
  // Hemsidan får fasta bildadresser (indexerbara, går inte ut); prospekt och
  // erbjudanden behåller presignerade länkar eftersom de inte kräver webbpublicering.
  const images = opts.surface === "web" && row.slug
    ? imgRows.map((im, i) => publicPropertyImagePath(row.slug as string, i + 1, "display", im.id))
    : await Promise.all(
        // 1600 px-WebP för galleriet; originalet (kan vara flera MB) bara som reserv.
        imgRows.map((im) => getSignedUrl(r2, new GetObjectCommand({ Bucket: R2_BUCKET, Key: im.displayKey ?? im.key }), { expiresIn: 60 * 60 * 24 * 7 })),
      );

  const mapArea = [row.postalCode, row.city].filter(Boolean).join(" ");
  const mapCoords = row.postalCode || row.city ? await geocodeArea(row.postalCode, row.city, row.country) : null;

  const { publishConsentAt: consent, updatedAt: version, ...publicRow } = row;
  void consent;
  void version;
  return { row: await completePublicDescription(publicRow), images, imageAlts: imgRows.map((im) => im.altText), mapCoords, mapArea };
}
