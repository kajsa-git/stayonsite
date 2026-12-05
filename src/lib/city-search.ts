import { cities, type City } from '@/data/cities';

export type CitySearchHit = { city: City; via?: string };

// Gemener utan diakritiska tecken, så att "gavle" hittar Gävle och "malmo" Malmö.
export function normalizePlace(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Söker bland stadssidorna på ortnamn och på orterna runt omkring (listingLocalities),
 * t.ex. "Avesta" → Horndal-sidan. Början av namnet går före träff mitt i namnet.
 */
export function searchCities(query: string, limit = 6): CitySearchHit[] {
  const q = normalizePlace(query);
  if (q.length < 2) return [];
  const scored: { hit: CitySearchHit; score: number }[] = [];
  for (const city of cities) {
    const name = normalizePlace(city.name);
    if (name.startsWith(q)) {
      scored.push({ hit: { city }, score: 0 });
      continue;
    }
    if (name.includes(q)) {
      scored.push({ hit: { city }, score: 1 });
      continue;
    }
    const locality = city.listingLocalities?.find((l) => normalizePlace(l).startsWith(q))
      ?? city.listingLocalities?.find((l) => normalizePlace(l).includes(q));
    if (locality) scored.push({ hit: { city, via: locality }, score: normalizePlace(locality).startsWith(q) ? 2 : 3 });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.hit.city.name.localeCompare(b.hit.city.name, 'sv'))
    .slice(0, limit)
    .map((s) => s.hit);
}
