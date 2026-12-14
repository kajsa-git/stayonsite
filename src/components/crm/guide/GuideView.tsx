import Link from "next/link";
import { t } from "@/data/crm-translations";

// Arbetsbeskrivningar — hur CRM:et är tänkt att användas, flöde för flöde.
// Länkas från BottomBar (#-ankare per sektion). Ren serverkomponent, statiskt
// innehåll: uppdatera texten här när ett flöde ändras, i samma PR som flödet.

const SECTIONS = [
  {
    id: "forfragan",
    title: "Ny förfrågan",
    steps: [
      "Förfrågningar landar som Inkommen — antingen från hemsidans formulär (företaget och kontakten skapas automatiskt) eller manuellt via Nytt företag → Ny förfrågan.",
      "Kundens uppdragsbekräftelse delas via kundlänken. Uthyrarens ja till webbpublicering hanteras separat per bostad och kan registreras utifrån sms, mejl, chatt, samtal eller uthyrarlänken.",
      "Kontrollera stad, antal personer, period och budget. Sätt uppföljningsdatum om kunden ska jagas.",
      "Öppna Matcha förfrågan och sök i objektsbanken — filtrera på ort, bäddar, hyra, betyg och max km till arbetsadressen (kör-avstånd), eller sortera närmast först. Förslag läggs alltid till manuellt.",
    ],
  },
  {
    id: "matchning",
    title: "Matchning & erbjudande",
    steps: [
      "Lägg till objekt som förslag från listan till höger. Kalkylen på varje förslag räknar marginal per scenario — Bas-scenariot förifyller allt senare. Klicka på objektnamnet på förslagskortet för att redigera objektet direkt i en modal (priser, bäddar, beskrivning) utan att lämna vyn — pilen ↗ öppnar Objektsbanken.",
      "Kontrollera statusen på varje bostadsförslag. Du ser om bilder, kundpris eller andra uppgifter saknas. Bekräfta alltid tillgängligheten och förmedlingsvillkoren för just den förfrågan. Medgivande till webbpublicering gäller separat.",
      "När du skickar ett förslag sparas kundens pris och period. CRM bokar uppföljning på förfrågan nästa dag. En tid som du själv har bokat ligger kvar.",
      "Skapa kundlänken i panelen Kundens länk och dela via SMS-text (färdig text, www-länk utan https) eller Mejl-knappen (öppnar interna mejlklienten förifylld med mottagare, ämne 'Boende – {stad}' och länken). SMS-texten väljer rätt copy själv: avtalsutskick innan erbjudandet är skickat, erbjudandetext därefter. Första gången kunden öppnar länken signeras uppdragsbekräftelsen; finns inget skickat erbjudande ser de en väntsida som automatiskt byts mot förslaget. Panelen visar när kunden öppnat sidan.",
      "Förmedlingsvillkor på förslagskortet öppnar en delningsruta för den aktuella förfrågan. Text kan förberedas för SMS, WhatsApp eller mejl till uthyraren.",
      "Kundens sida visar alltid det stämplade priset — aldrig adress, uthyrare eller inpris.",
      "Kontrollera kundens uppdragsbekräftelse och stäm av en eventuell visning med uthyraren. Förmedlingsvillkor och hyresavtal hanteras separat från publiceringsmedgivandet.",
    ],
  },
  {
    id: "uthyrare",
    title: "Uthyrare & objekt",
    steps: [
      "Nya uthyrare kommer in via husägarformuläret eller läggs in manuellt; objekt kan även importeras från Qasa/Airbnb-länk eller registreras av uthyraren själv via /registrera-bostad.",
      "Ett tydligt ja till hemsidan kan registreras under Publicering på den berörda bostaden. Spara kanal, datum, person och underlag. Ett senare nej eller återkallande ska respekteras och registreras på bostaden.",
      "På bostadskortet finns Översikt, Bilder, Uthyrare & historik samt Publicering. Under Uthyrare & historik ser du hur långt dialogen kommit.",
      "Inkommande sms visas i Min dag. Välj rätt förfrågan när ett företag har flera projekt innan du bokar nästa kontakt.",
      "För HyrUtSmart väljer uthyraren separat om bostaden får publiceras. AI-kontrollen hjälper till med beskrivning och bilder; granska dem själv och publicera sedan i CRM. När bostaden publiceras skickas länken automatiskt via SMS. Exakt adress och ägarkontakt visas inte publikt.",
    ],
  },
  {
    id: "gallring-hyrutsmart",
    title: "Granska äldre bostadsanmälningar",
    steps: [
      "Gå igenom inaktiva bostadsanmälningar och korta intresseanmälningar efter 12 månader utan kontakt med uthyraren. Räkna från den senaste dokumenterade kontakten; om ingen kontakt har skett, räkna från registreringen.",
      "Kontrollera kontaktloggen och tillgängliga mejl och meddelanden. Om den senaste kontakten eller bostadens aktivitet är oklar, utred först i stället för att anta att anmälan är inaktiv.",
      "Pågående uthyrningar och aktiva ärenden hanteras separat. Kontrollera även om vissa uppgifter behöver sparas för avtal, bokföring eller andra lagkrav.",
      "Bedöm om uppgifterna fortfarande behövs för sitt ändamål. Dokumentera beslutet och när det ska ses över igen. Om uppgifter inte längre behövs, planera borttagning från alla relevanta lagringsplatser; radera inte automatiskt enbart för att tolv månader har gått.",
    ],
  },
  {
    id: "vinna-fakturera",
    title: "Vinna & fakturera",
    steps: [
      "Acceptera på ett förslag när kunden sagt ja: affären blir Vunnen, objektet reserveras och andra kunders öppna förslag på samma objekt stängs automatiskt (deras länkar visar \"inte längre tillgängligt\").",
      "Månadsvärdet förifylls från det stämplade erbjudandepriset — det är det som faktureras.",
      "Efter accept hamnar affären i Avtal. Markera först att avtalet är skickat om du vill, och markera sedan Signerat avtal — då flyttas affären till Ska faktureras.",
      "Fakturerad kräver inflyttningsdatum + utflyttningsdatum (eller löpande). In- och avflytt bockas av i checklistorna; klarmarkerad avflytt gör objektet tillgängligt igen.",
      "Tackar kunden nej: sätt Nej tack med anledning — kundlänken dör automatiskt.",
      "Förlängningsradarn flaggar vunna affärer som närmar sig slutdatum — förläng eller avfärda.",
      "Ska faktureras betyder att avtalet är klart; systemet nekar fakturering om Signerat avtal inte är markerat.",
    ],
  },
  {
    id: "min-dag",
    title: "Min dag & köerna",
    steps: [
      "Välj ett ärende i I dag för att se senaste kontakt och nästa steg. På mobilen öppnar du listan med knappen bredvid Planerat. Nästa ärende byter kort utan att ändra status.",
      t("crm.day.noteGuide"),
      "Följ upp i morgon flyttar förfrågan till Planerat. Med Välj datum kan du ange tid och skäl. Ångra återställer den senaste ändringen på förfrågan.",
      "Varje förfrågan har en egen återkomst. Äldre bokningar gäller hela företaget och visas som egna ärenden. Under Förfrågningar kan du söka på nummer, ort eller företag.",
      "Under Förbered svar kan du redigera och kopiera ett sms eller mejl. Granska text och mottagare innan du skickar.",
      t("crm.sms.guide"),
      "De klickbara siffrorna längst ner på datorn filtrerar dagens ärenden. Under Mer hittar du bland annat företag, uthyrare och flyttar.",
    ],
  },
];

export function GuideView() {
  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-xl font-bold">Så arbetar vi</h1>
      <p className="text-sm text-muted-foreground mt-1 mb-8">
        Flödena i CRM:et, steg för steg. Uppdatera beskrivningarna när flödena ändras — i samma ändring.
      </p>

      <nav className="mb-8 flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <Link
            key={s.id}
            href={`#${s.id}`}
            className="rounded-full border border-input bg-white px-3 py-1 text-xs text-muted-foreground hover:bg-muted transition-colors"
          >
            {s.title}
          </Link>
        ))}
      </nav>

      <div className="space-y-8">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="bg-white rounded-xl border p-5 scroll-mt-20">
            <h2 className="text-sm font-semibold mb-3">{s.title}</h2>
            <ol className="list-decimal pl-5 space-y-2 text-sm text-nordic-800">
              {s.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
