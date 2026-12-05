// Agentens egen samtalshistorik i sammandrag, som underlag för lärdomar. Den här filen är ren
// (inga eve-anrop) så att urval och formatering går att testa; verktyget samtalshistorik läser
// sessionens ström och bygger turerna.

export type Kalla = "kajsa" | "crm" | "facebook" | "annonsvakt" | "veckoreflektion" | "system";

export interface Tur {
  turnId: string;
  /** ISO-tid då turen startade. */
  tid: string;
  kalla: Kalla;
  /** Det som kom in: Kajsas meddelande eller systemets text. */
  text: string;
  /** Det agenten svarade, eller texten den skickade med fraga_kajsa. */
  svar: string;
  /** Verktyg i den ordning de anropades. */
  verktyg: string[];
  /** Misslyckade anrop och en misslyckad tur, med felmeddelande. */
  fel: string[];
}

const PREFIX: [string, Kalla][] = [
  ["[Från CRM:et]", "crm"],
  ["[Från Facebook-datorn]", "facebook"],
  ["[Från annonsvakten]", "annonsvakt"],
  ["[Från veckoreflektionen]", "veckoreflektion"],
];

/** Vem en tur kom från, utifrån textens prefix och om ett schema skickade den. */
export function kallaFor(text: string, scheduleId?: string): Kalla {
  const t = text.trimStart();
  for (const [p, k] of PREFIX) if (t.startsWith(p)) return k;
  if (t.startsWith("[Från")) return "system";
  if (scheduleId) return scheduleId.includes("reflektion") ? "veckoreflektion" : "system";
  return "kajsa";
}

export function kort(s: string, max: number): string {
  const en = s.replace(/\s+/g, " ").trim();
  return en.length <= max ? en : `${en.slice(0, max - 1)}…`;
}

/**
 * Turerna sedan ett datum, äldst först. Veckoreflektionens egna turer räknas aldrig med, så att
 * agenten inte drar lärdomar av sina egna genomgångar.
 */
export function valjTurer(turer: Tur[], { sedan, baraKajsa = false }: { sedan: Date; baraKajsa?: boolean }): Tur[] {
  return turer
    .filter((t) => t.kalla !== "veckoreflektion")
    .filter((t) => !baraKajsa || t.kalla === "kajsa")
    .filter((t) => Date.parse(t.tid) >= sedan.getTime())
    .sort((a, b) => Date.parse(a.tid) - Date.parse(b.tid));
}

const TID = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Stockholm",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const NAMN: Record<Kalla, string> = {
  kajsa: "Kajsa",
  crm: "CRM:et",
  facebook: "Facebook-datorn",
  annonsvakt: "Annonsvakten",
  veckoreflektion: "Veckoreflektionen",
  system: "System",
};

function raknaVerktyg(verktyg: string[]): string {
  const antal = new Map<string, number>();
  for (const v of verktyg) antal.set(v, (antal.get(v) ?? 0) + 1);
  return [...antal].map(([v, n]) => (n > 1 ? `${v} ×${n}` : v)).join(", ");
}

export function formateraTur(t: Tur): string {
  const rader = [`${TID.format(new Date(t.tid))} · ${NAMN[t.kalla]}: ${kort(t.text, t.kalla === "kajsa" ? 600 : 220) || "(tomt)"}`];
  if (t.svar) rader.push(`  Svar: ${kort(t.svar, 350)}`);
  if (t.verktyg.length) rader.push(`  Verktyg: ${raknaVerktyg(t.verktyg)}`);
  for (const f of t.fel.slice(0, 3)) rader.push(`  Fel: ${kort(f, 200)}`);
  return rader.join("\n");
}

/**
 * Turerna som text inom ett teckentak. Får inte allt plats behålls först Kajsas turer och turer
 * med fel, och därefter de nyaste; det som inte fick plats räknas upp i en rad överst.
 */
export function formateraHistorik(turer: Tur[], maxTecken = 24_000): string {
  if (!turer.length) return "Inga samtal under perioden.";
  const viktig = (t: Tur) => t.kalla === "kajsa" || t.fel.length > 0;
  const block = turer.map((t) => ({ t, text: formateraTur(t) }));

  const valda = new Set<number>();
  let langd = 0;
  const forsok = (i: number) => {
    const l = block[i].text.length + 2;
    if (langd + l > maxTecken) return;
    valda.add(i);
    langd += l;
  };
  for (let i = block.length - 1; i >= 0; i--) if (viktig(block[i].t)) forsok(i);
  for (let i = block.length - 1; i >= 0; i--) if (!viktig(block[i].t)) forsok(i);

  const utelamnade = block.length - valda.size;
  const delar = block.filter((_, i) => valda.has(i)).map((b) => b.text);
  const fran = TID.format(new Date(turer[0].tid));
  const till = TID.format(new Date(turer.at(-1)!.tid));
  const kajsa = turer.filter((t) => t.kalla === "kajsa").length;
  const medFel = turer.filter((t) => t.fel.length).length;
  const huvud =
    `${turer.length} turer ${fran} – ${till}, varav ${kajsa} från Kajsa och ${medFel} med fel.` +
    (utelamnade ? ` ${utelamnade} turer fick inte plats och är utelämnade (äldst och minst viktiga först).` : "");
  return [huvud, ...delar].join("\n\n");
}
