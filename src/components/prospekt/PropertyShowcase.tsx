import { Check, DoorClosed, MapPin, Sofa } from "lucide-react";
import type { PublicProperty } from "@/lib/crm/public-property";
import { ProspektGallery } from "@/components/prospekt/ProspektGallery";
import { ProspektMap } from "@/components/prospekt/ProspektMap";
import { T, type Lang } from "@/components/prospekt/prospekt-i18n";
import { translateInclusion } from "@/components/prospekt/inclusion-i18n";
import { localizedPropertyDescription } from "@/lib/property-description";
import { publicTravel } from "@/lib/crm/property-travel";

const editorial = { fontFamily: "var(--font-playfair), Georgia, serif" } as const;

// Delat innehållsblock för publika objekt-sidor (prospekt + /boenden/[slug]).
// Renderar sektionerna som direkta barn (ingen yttre container) så att förälderns
// `space-y-*` styr mellanrummen och varje sida kan lägga till egen CTA i samma flöde.
// Endast tenant-säker data renderas — aldrig adress, ägare eller pris.
export function PropertyShowcase({
  data,
  lang,
  title,
  descriptionOverride,
  showAvailabilityStatus = false,
  siteHeading = false,
}: {
  data: PublicProperty;
  lang: Lang;
  title: string;
  descriptionOverride?: string;
  showAvailabilityStatus?: boolean;
  /** På sajten: samma rubriktypsnitt som resten av sidan i stället för prospektets serif. */
  siteHeading?: boolean;
}) {
  const { row: p, images, mapCoords, mapArea } = data;
  const tr = T[lang];

  const description = descriptionOverride || localizedPropertyDescription(p, lang);
  const skick = (lang === "en" ? p.skickEn : lang === "pl" ? p.skickPl : null) || p.skick;
  // Vad ingår: AI-översättningen (inclusionsEn/Pl) vinner per post när den finns, annars
  // deterministisk ordbok (täcker hela Qasa-/Airbnb-importens ordförråd), annars källtexten.
  // Tidigare föll hela listan tillbaka till svenska om AI-översättning saknades → svensk
  // text på engelska/polska sidor för importerade objekt.
  const localInclusions = lang === "en" ? p.inclusionsEn : lang === "pl" ? p.inclusionsPl : null;
  const sourceInclusions = p.inclusions ?? [];
  const base = sourceInclusions.length ? sourceInclusions : (localInclusions ?? []);
  const inclusions =
    lang === "sv"
      ? sourceInclusions
      : base.map((sv, i) => localInclusions?.[i]?.trim() || translateInclusion(sv, lang));
  const distances = (p.distances ?? []).filter((d) => d.label?.trim());
  // Utan handinmatade avstånd: förberäknad ungefärlig körtid till närmaste arbetsplats.
  const approxTravel = distances.length ? null : publicTravel(p.slug, null);

  // Utrustning från granskade CRM-fält (ingår i innehållskontrollens hash). Bara ja-svar
  // visas – okänt eller nej utelämnas. Poster som redan står i "Vad ingår" hoppas över.
  const inclusionText = inclusions.join(" ").toLowerCase();
  const equipment = [
    p.kitchen && !/kök|kitchen|kuchni/.test(inclusionText) && tr.eq.kitchen,
    p.broadband && !/wifi|wi-fi|bredband|internet/.test(inclusionText) && tr.eq.wifi,
    p.garage && !/garage|garaż/.test(inclusionText) && tr.eq.garage,
    p.linensIncluded && !/sängkläder|linen|pościel/.test(inclusionText) && tr.eq.linens,
    p.heatWaterIncluded && !/värme|heat|ogrzew/.test(inclusionText) && tr.eq.heatWater,
  ].filter(Boolean) as string[];

  const highlights = [
    p.furnished && { label: tr.hl.furnished, Icon: Sofa },
    p.egetBoende && { label: tr.hl.eget, Icon: DoorClosed },
  ].filter(Boolean) as { label: string; Icon: typeof Sofa }[];

  const yes = lang === "en" ? "Yes" : lang === "pl" ? "Tak" : "Ja";
  const no = lang === "en" ? "No" : lang === "pl" ? "Nie" : "Nej";
  const none = lang === "en" ? "None" : lang === "pl" ? "Brak" : "Ingen";
  const facts: { label: string; value: string }[] = [
    p.squareMeters != null && { label: tr.f.area, value: `${p.squareMeters} m²` },
    p.bedrooms != null && { label: tr.f.bedrooms, value: String(p.bedrooms) },
    p.beds != null && { label: tr.f.beds, value: String(p.beds) },
    p.bathrooms != null && { label: tr.f.bathrooms, value: String(p.bathrooms) },
    p.washingMachines != null && { label: tr.f.washer, value: p.washingMachines > 1 ? String(p.washingMachines) : p.washingMachines === 1 ? yes : no },
    p.dryers != null && { label: tr.f.dryer, value: p.dryers > 1 ? String(p.dryers) : p.dryers === 1 ? yes : no },
    p.dishwasher && { label: tr.f.dishwasher, value: yes },
    p.parkingSpaces != null && { label: tr.f.parking, value: p.parkingSpaces > 0 ? `${p.parkingSpaces} ${tr.parkingUnit}` : none },
    p.moveInFrom && { label: tr.f.from, value: p.moveInFrom },
    p.availableTo && { label: tr.f.to, value: p.availableTo },
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <>
      {/* Title */}
      <div>
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-nordic-100 px-3 py-1 text-xs font-medium text-nordic-700">
          <MapPin className="h-3.5 w-3.5 text-orange-700" />
          {[p.postalCode, p.city].filter(Boolean).join(" ") || "Sverige"}
        </div>
        <h1 className={`text-[2.1rem] leading-[1.1] tracking-tight text-nordic-900${siteHeading ? " font-heading font-bold" : ""}`} style={siteHeading ? undefined : editorial}>
          {title}
        </h1>
      </div>

      {showAvailabilityStatus && p.status === "rented" && (
        <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          {tr.rentedNotice}
        </div>
      )}

      {/* Highlights */}
      {highlights.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {highlights.map(({ label, Icon }) => (
            <div key={label} className="flex flex-col items-center gap-1 rounded-xl border bg-white p-2 text-center min-[420px]:flex-row min-[420px]:gap-3 min-[420px]:px-4 min-[420px]:py-3 min-[420px]:text-left">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fff1e8] text-orange-700">
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </span>
              <span className="text-sm font-medium text-nordic-900">{label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Gallery */}
      <ProspektGallery images={images} imageAlts={data.imageAlts} lang={lang} imagesLabel={tr.photos(images.length)} altBase={title} />

      {/* Description */}
      {description && (
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-nordic-800">{description}</p>
      )}

      {/* Facts */}
      {facts.length > 0 && (
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{tr.details}</h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {facts.map((f) => (
              <div key={f.label} className="rounded-xl border bg-white px-4 py-3">
                <dt className="text-xs text-muted-foreground">{f.label}</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-nordic-900">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Vad ingår */}
      {inclusions.length > 0 && (
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{tr.included}</h2>
          <ul className="divide-y rounded-xl border bg-white">
            {inclusions.map((item, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3 text-[15px] text-nordic-800">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#fff1e8] text-orange-700">
                  <Check className="h-3.5 w-3.5" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Utrustning */}
      {equipment.length > 0 && (
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{tr.equipment}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {equipment.map((item) => (
              <li key={item} className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3 text-[15px] text-nordic-800">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#fff1e8] text-orange-700">
                  <Check className="h-3.5 w-3.5" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Skick */}
      {skick && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{tr.condition}</h2>
          <p className="whitespace-pre-wrap text-[15px] text-nordic-800">{skick}</p>
        </div>
      )}

      {/* Avstånd */}
      {distances.length > 0 && (
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{tr.distancesTitle}</h2>
          <ul className="divide-y rounded-xl border bg-white">
            {distances.map((d, i) => (
              <li key={i} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[15px] text-nordic-900">
                <span>{d.label}</span>
                <span className="flex items-center gap-2 tabular-nums">
                  {d.km > 0 && <span className="text-sm text-muted-foreground">{d.km} km</span>}
                  {d.minutes > 0 && <span className="font-semibold text-orange-700">{d.minutes} min</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {approxTravel && (
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{tr.distancesTitle}</h2>
          <ul className="divide-y rounded-xl border bg-white">
            <li className="flex items-center justify-between gap-3 px-4 py-2.5 text-[15px] text-nordic-900">
              <span>{approxTravel.label}</span>
              <span className="font-semibold tabular-nums text-orange-700">{tr.approx} {approxTravel.minutes} min</span>
            </li>
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">{tr.approxTravelNote}</p>
        </div>
      )}

      {/* Karta — områdesnivå (cirkel runt området, aldrig exakt adress) */}
      {mapCoords && (
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{tr.mapTitle}</h2>
          {/* isolate: Leaflets lager (z-index 400+) får inte lägga sig över det fasta sidhuvudet. */}
          <div className="isolate overflow-hidden rounded-xl border bg-white">
            <ProspektMap lat={mapCoords.lat} lng={mapCoords.lng} />
            <div className="flex items-center gap-2 px-4 py-3 text-sm text-nordic-800">
              <MapPin className="h-4 w-4 shrink-0 text-orange-700" />
              {mapArea}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
