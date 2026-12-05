// Räknar ungefärlig körtid från varje publicerat boende till närmaste arbetsplats i
// src/data/worksites.ts och skriver src/data/property-travel.json.
//
// Utgår från postnummerOMRÅDET (aldrig exakt adress) – samma geokodning som kartan på
// objektsidan – så tiden är ungefärlig och visas som "ca". Avstånd som någon räknat
// fram för hand i CRM:et (properties.distances) går alltid före på sajten.
//
// Läser bara från databasen. Skriver inget till CRM:et, så innehållsgranskningen påverkas inte.
//
// Kör: pnpm travel-times
//      och committa den uppdaterade JSON-filen.
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { getCityForLocality } from "../src/data/cities";
import { MAX_CITY_TRAVEL_MINUTES, MAX_NEARBY_TRAVEL_MINUTES, WORKSITES, type Worksite } from "../src/data/worksites";

const UA = { "User-Agent": "StayOnSite/1.0 (kajsa@stayonsite.se)" };
const OUT = path.resolve("src/data/property-travel.json");
const CACHE = path.resolve("scripts/travel-geocode-cache.json");
const CANDIDATE_RADIUS_KM = 70;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

type Point = { lat: number; lng: number };
const cache: Record<string, Point | null> = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {};

async function geocodeArea(postalCode: string | null, city: string | null): Promise<Point | null> {
  const postal = (postalCode ?? "").replace(/\s+/g, "").replace(/^(\d{3})(\d{2})$/, "$1 $2");
  const queries = [
    postal && `postalcode=${encodeURIComponent(postal)}&country=Sweden`,
    postal && city && `postalcode=${encodeURIComponent(postal)}&city=${encodeURIComponent(city)}&country=Sweden`,
    city && `city=${encodeURIComponent(city)}&country=Sweden`,
  ].filter(Boolean) as string[];
  for (const q of queries) {
    if (q in cache) {
      if (cache[q]) return cache[q];
      continue;
    }
    await sleep(1100); // Nominatims användarvillkor: högst ett anrop per sekund.
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&${q}`, { headers: UA });
    const j = res.ok ? ((await res.json()) as { lat: string; lon: string }[]) : [];
    cache[q] = j[0] ? { lat: parseFloat(j[0].lat), lng: parseFloat(j[0].lon) } : null;
    if (cache[q]) return cache[q];
  }
  return null;
}

async function drivingTimes(from: Point, to: Worksite[]) {
  const coords = [from, ...to].map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(";");
  await sleep(1100);
  const res = await fetch(
    `https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration,distance`,
    { headers: UA },
  );
  if (!res.ok) return null;
  const j = (await res.json()) as { code: string; durations?: (number | null)[][]; distances?: (number | null)[][] };
  if (j.code !== "Ok" || !j.durations || !j.distances) return null;
  return to.map((site, i) => ({ site, seconds: j.durations![0][i + 1], meters: j.distances![0][i + 1] }));
}

const db = createClient({ url: process.env.TURSO_DATABASE_URL!, authToken: process.env.TURSO_AUTH_TOKEN });
const { rows } = await db.execute(
  `select slug, postal_code, city, country from crm_properties
   where published = 1 and status = 'available' and slug is not null
   order by slug`,
);

const travel: Record<string, { worksite: string; label: string; minutes: number; km: number }> = {};
for (const row of rows) {
  const slug = String(row.slug);
  const country = (row.country as string | null)?.trim();
  if (country && !/^(se|sverige|sweden)$/i.test(country)) continue;
  const point = await geocodeArea(row.postal_code as string | null, row.city as string | null);
  if (!point) {
    console.log(`– ${slug}: kunde inte geokoda ${row.postal_code ?? ""} ${row.city ?? ""}`);
    continue;
  }
  // Boenden på en stadssida mäts mot stadens egna arbetsplatser; övriga mot närmaste.
  const citySlug = getCityForLocality(row.city as string | null)?.slug;
  const citySites = WORKSITES.filter((w) => citySlug && w.city === citySlug);
  const candidates = citySites.length ? citySites : WORKSITES;
  const maxMinutes = citySites.length ? MAX_CITY_TRAVEL_MINUTES : MAX_NEARBY_TRAVEL_MINUTES;
  const nearby = candidates.filter((w) => haversineKm(point, w) <= CANDIDATE_RADIUS_KM);
  if (!nearby.length) continue;
  const times = await drivingTimes(point, nearby);
  const best = times
    ?.filter((t) => t.seconds != null && t.meters != null)
    .sort((a, b) => a.seconds! - b.seconds!)[0];
  if (!best) continue;
  const minutes = Math.ceil(best.seconds! / 60);
  if (minutes > maxMinutes) continue;
  travel[slug] = { worksite: best.site.id, label: best.site.label, minutes, km: Math.round(best.meters! / 100) / 10 };
  console.log(`✓ ${slug}: ${minutes} min till ${best.site.label}`);
}

fs.writeFileSync(CACHE, JSON.stringify(cache, null, 1) + "\n");
fs.writeFileSync(
  OUT,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString().slice(0, 10),
      method: "Körtid med bil från postnummerområdet (OSM Nominatim + OSRM). Ungefärlig.",
      travel,
    },
    null,
    1,
  ) + "\n",
);
console.log(`\n${Object.keys(travel).length} av ${rows.length} boenden fick restid → ${path.relative(process.cwd(), OUT)}`);
