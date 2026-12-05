import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "./db";
import { properties, type Property } from "./schema";
import { publicDisplayName } from "./slug";
import { hasWebsitePropertyStatus } from "./publication";
import { websiteStatusWhere } from "./website-status-query";

export const MIN_PUBLIC_DESCRIPTION_LENGTH = 80;
const DUPLICATE_NAME_PREFIX = "Det publika namnet används redan av “";

// Äldre rapporter saknar felkod. Kör om hela kontrollen endast om just detta
// var det enda hindret. Ett nytt godkännande kräver fortfarande godkänd granskning.
export function duplicateNameReviewWhere() {
  return and(
    eq(properties.contentReviewStatus, "needs_review"),
    sql`json_array_length(${properties.contentReviewReport}, '$.reasons') = 1`,
    sql`instr(json_extract(${properties.contentReviewReport}, '$.reasons[0]'), ${DUPLICATE_NAME_PREFIX}) = 1`,
  );
}

const SEO_FIELDS = [
  "published",
  "status",
  "publicName",
  "slug",
  "publicDescription",
  "city",
  "postalCode",
  "squareMeters",
  "bedrooms",
  "beds",
] as const;

type PublicationCandidate = Pick<
  Property,
  | "id"
  | "published"
  | "status"
  | "publicName"
  | "slug"
  | "publicDescription"
  | "city"
  | "postalCode"
  | "squareMeters"
  | "bedrooms"
  | "beds"
>;

type ComparableListing = Pick<
  PublicationCandidate,
  "id" | "publicName" | "slug" | "publicDescription" | "city" | "bedrooms" | "beds"
>;

const nameColumns = {
  id: properties.id,
  publicName: properties.publicName,
  slug: properties.slug,
  city: properties.city,
  bedrooms: properties.bedrooms,
  beds: properties.beds,
};

function normalizedSeoText(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase("sv")
    .replace(/\s+/g, " ")
    .trim();
}

// Anropas i samma skrivtransaktion som sparar granskningen. Även utkast
// reserverar sitt visningsnamn inför senare publicering.
export async function uniqueReviewedName(
  reader: Pick<typeof db, "select">,
  property: PublicationCandidate,
  proposed: string,
): Promise<string> {
  const others = await reader.select(nameColumns).from(properties).where(ne(properties.id, property.id));
  const occupied = new Set(others.map((p) => normalizedSeoText(publicDisplayName(p.publicName, p, p.slug))));
  const available = (name: string) => !occupied.has(normalizedSeoText(publicDisplayName(name, property, property.slug)));
  if (available(proposed)) return proposed;

  const base = proposed.replace(/ · bostad \d+$/iu, "");
  const details: string[] = [];
  if (property.squareMeters != null && property.squareMeters > 0 && !/m²|\bm2\b|\bkvm\b|kvadratmeter/iu.test(base)) {
    details.push(`${property.squareMeters.toLocaleString("sv-SE")} m²`);
  }
  if (property.bedrooms != null && property.bedrooms > 0 && !/sovrum/iu.test(base)) {
    details.push(`${property.bedrooms} sovrum`);
  } else if (property.beds != null && property.beds > 0 && !/bädd/iu.test(base)) {
    details.push(`${property.beds} ${property.beds === 1 ? "bädd" : "bäddar"}`);
  }
  const descriptive = [base, details.join(", ")].filter(Boolean).join(" · ");
  if (available(descriptive)) return descriptive;
  for (let number = 2; ; number++) {
    const numbered = `${descriptive} · bostad ${number}`;
    if (available(numbered)) return numbered;
  }
}

export function shouldValidatePublication(
  existing: (Pick<Property, "published" | "status"> & Partial<Pick<Property, "publishConsentAt">>) | undefined,
  body: Record<string, unknown>,
  candidate: Pick<Property, "published" | "status"> & Partial<Pick<Property, "publishConsentAt">>,
): boolean {
  const willBePublic = candidate.published === true && hasWebsitePropertyStatus(candidate.status, candidate.publishConsentAt);
  if (!willBePublic) return false;

  const wasPublic = existing?.published === true && hasWebsitePropertyStatus(existing.status, existing.publishConsentAt);
  if (!wasPublic) return true;

  return SEO_FIELDS.some((field) => Object.prototype.hasOwnProperty.call(body, field));
}

export function publicationSeoProblem(
  candidate: PublicationCandidate,
  otherListings: ComparableListing[],
): string | null {
  if (!candidate.city?.trim()) {
    return "Lägg till ort innan boendet publiceras på hemsidan.";
  }
  if (!candidate.slug?.trim()) {
    return "Spara objektet med en publik URL innan det publiceras på hemsidan.";
  }

  const description = candidate.publicDescription?.trim() ?? "";
  if (description.length < MIN_PUBLIC_DESCRIPTION_LENGTH) {
    return `Lägg till en unik extern beskrivning på minst ${MIN_PUBLIC_DESCRIPTION_LENGTH} tecken före publicering.`;
  }

  const displayName = publicDisplayName(candidate.publicName, candidate, candidate.slug);
  const comparableName = normalizedSeoText(displayName);
  const comparableDescription = normalizedSeoText(description);

  for (const other of otherListings) {
    if (other.id === candidate.id) continue;
    const otherName = publicDisplayName(other.publicName, other, other.slug);
    if (normalizedSeoText(otherName) === comparableName) {
      return `${DUPLICATE_NAME_PREFIX}${otherName}”. Kör bostadens kontroll igen för att skapa ett unikt namn.`;
    }
    if (normalizedSeoText(other.publicDescription) === comparableDescription) {
      return `Den externa beskrivningen är identisk med “${otherName}”. Anpassa texten för det här boendet före publicering.`;
    }
  }

  return null;
}

export async function validatePublicationSeo(candidate: PublicationCandidate, reader: Pick<typeof db, "select"> = db): Promise<string | null> {
  const otherListings = await reader
    .select({
      ...nameColumns,
      publicDescription: properties.publicDescription,
    })
    .from(properties)
    .where(and(eq(properties.published, true), websiteStatusWhere()));

  return publicationSeoProblem(candidate, otherListings);
}
