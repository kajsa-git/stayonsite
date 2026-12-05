import computed from "@/data/property-travel.json";
import { nearestTravel, type PublicDistance } from "./public-seo";

export type PublicTravel = { minutes: number; label: string; approximate: boolean };

const TRAVEL = (computed as { travel: Record<string, { label: string; minutes: number }> }).travel;

// Räknade restider utgår från postnummerområdet och avrundas därför till hela
// femminuterssteg ("ca 30 min"). Kortare än fem minuter visas som "ca 5 min".
export function roundApproxMinutes(minutes: number): number {
  return Math.max(5, Math.round(minutes / 5) * 5);
}

/**
 * Restiden som visas publikt för ett boende. Avstånd som räknats fram för hand i CRM:et
 * (exakt adress) går före; annars den förberäknade tiden från scripts/compute-travel-times.ts.
 */
export function publicTravel(
  slug: string | null | undefined,
  distances: PublicDistance[] | null | undefined,
): PublicTravel | null {
  const manual = nearestTravel(distances);
  if (manual) return { ...manual, approximate: false };
  const auto = slug ? TRAVEL[slug] : undefined;
  return auto ? { minutes: roundApproxMinutes(auto.minutes), label: auto.label, approximate: true } : null;
}

export function travelText(travel: PublicTravel, lang: "sv" | "en" | "pl" = "sv"): string {
  const prefix = travel.approximate ? { sv: "ca ", en: "approx. ", pl: "ok. " }[lang] : "";
  const to = { sv: "till", en: "to", pl: "do" }[lang];
  return `${prefix}${travel.minutes} min ${to} ${travel.label}`;
}
