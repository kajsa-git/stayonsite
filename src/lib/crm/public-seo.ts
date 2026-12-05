type PublicSeoFacts = {
  name: string;
  slug?: string | null;
  city?: string | null;
  postalCode?: string | null;
  squareMeters?: number | null;
  bedrooms?: number | null;
  beds?: number | null;
};

function swedishList(parts: string[]): string {
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} och ${parts.at(-1)}`;
}

function factsText(facts: PublicSeoFacts): string {
  return swedishList(
    [
      facts.squareMeters != null && `${facts.squareMeters} m²`,
      facts.bedrooms != null && `${facts.bedrooms} sovrum`,
      facts.beds != null && `${facts.beds} ${facts.beds === 1 ? "bädd" : "bäddar"}`,
    ].filter(Boolean) as string[],
  );
}

function descriptionVariant(slug: string | null | undefined): number {
  const suffix = slug?.match(/-(\d+)$/)?.[1];
  return suffix ? (Number(suffix) - 1) % 3 : 0;
}

// Saklig nödlösning för äldre publicerade objekt som saknar extern beskrivning.
// Nya publiceringar stoppas av publication-seo.ts tills en riktig, unik text finns.
export function publicPropertyDescription(
  publicDescription: string | null | undefined,
  facts: PublicSeoFacts,
): string {
  const authored = publicDescription?.trim();
  if (authored) return authored;

  const place = [facts.postalCode, facts.city].filter(Boolean).join(" ") || "Sverige";
  const details = factsText(facts) || "de uppgifter som visas på sidan";

  switch (descriptionVariant(facts.slug)) {
    case 1:
      return `${facts.name} är ett separat publicerat boendealternativ i ${place}. Bostaden har ${details} och är avsedd för företag som ordnar boende åt personal under projekt eller tidsbegränsade uppdrag. StayOnSite bekräftar aktuella datum, villkor och praktiska detaljer före bokning.`;
    case 2:
      return `För företag med personal i ${place} omfattar ${facts.name.toLowerCase()} ${details}. Boendet presenteras som ett eget alternativ för projektteam och längre arbetsvistelser. Kontakta StayOnSite för besked om tillgänglighet, hyresperiod och vad som ingår i upplägget.`;
    default:
      return `${facts.name} ligger i ${place} och omfattar ${details}. Boendet publiceras för företag som söker en praktisk lösning för personal vid projekt och tillfälliga uppdrag. Kontakta StayOnSite för aktuell tillgänglighet, möjlig hyresperiod och bekräftelse av vad som ingår.`;
  }
}

export function truncateSeoDescription(text: string, maxLength = 160): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  const prefix = normalized.slice(0, maxLength - 1);
  const lastSpace = prefix.lastIndexOf(" ");
  return `${prefix.slice(0, Math.max(lastSpace, maxLength - 20)).trimEnd()}…`;
}

// Sidtitel för en objektsida: namnet plus sovrum/bäddar när namnet inte redan
// säger det ("Personalanläggning i Oskarshamn – 11 sovrum, 20 bäddar").
// Lägger till ort när namnet saknar den, så att titeln matchar "boende <ort>".
export type PublicDistance = { label: string; km: number; minutes: number };

// Kortaste angivna restid ("12 min till Hitachi Energy"). Köparen väljer boende efter
// restid till arbetsplatsen, så den hör hemma i titeln när CRM:et har avståndet.
export function nearestTravel(distances: PublicDistance[] | null | undefined): { minutes: number; label: string } | null {
  const nearest = (distances ?? [])
    .filter((d) => d.label?.trim() && d.minutes > 0)
    .sort((a, b) => a.minutes - b.minutes)[0];
  return nearest ? { minutes: Math.round(nearest.minutes), label: nearest.label.trim() } : null;
}

export function nearestTravelText(distances: PublicDistance[] | null | undefined): string | null {
  const nearest = nearestTravel(distances);
  return nearest ? `${nearest.minutes} min till ${nearest.label}` : null;
}

export function publicPropertyTitle(
  facts: Pick<PublicSeoFacts, "name" | "city" | "bedrooms" | "beds"> & { distances?: PublicDistance[] | null },
): string {
  const name = facts.name.trim();
  const lower = name.toLowerCase();
  const city = facts.city?.trim();
  const withCity = city && !lower.includes(city.toLowerCase()) ? `${name}, ${city}` : name;
  const travel = /\bmin\b/.test(lower) ? null : nearestTravelText(facts.distances);
  const counts = /\bsovrum\b|\bbädd(ar)?\b/.test(lower)
    ? []
    : ([
        facts.bedrooms != null && facts.bedrooms > 0 && `${facts.bedrooms} sovrum`,
        facts.beds != null && facts.beds > 0 && `${facts.beds} ${facts.beds === 1 ? "bädd" : "bäddar"}`,
      ].filter(Boolean) as string[]);
  const extras = [...counts, travel].filter(Boolean) as string[];
  return extras.length ? `${withCity} – ${extras.join(", ")}` : withCity;
}
