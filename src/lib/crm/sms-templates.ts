import { HOMEOWNER_REGISTRATION_URL } from "./homeowner-lead-email";

// Deterministiska SMS-mallar för utkast-knapparna i Min dag. Medvetet INTE
// AI-genererade: samma knapp ger alltid samma text, i Kajsas etablerade ton
// (länk-SMS-formuleringen är samma som godkändes i kampanjen 2026-07-06).
// Kvitton på registrering och publicering används även av de automatiska utskicken.

// "Anna Andersson FÄ" → "Anna". Tomt/na → neutral hälsning utan namn.
export function firstNameOf(name: string | null | undefined): string | null {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";
  if (!first || first.length < 2) return null;
  return first[0].toUpperCase() + first.slice(1);
}

const greet = (name: string | null | undefined) => {
  const first = firstNameOf(name);
  return first ? `Hej ${first}!` : "Hej!";
};

// Länk-SMS efter publicering (JA-flödet) — samma text som kampanjens godkända.
// Länken skrivs UTAN https:// — operatörernas smishing-filter stoppar https-länkar
// i SMS (verifierat 2026-07-08: error 4 med https, levererat med www).
export function publishedLinkSms(ownerName: string | null | undefined, slug: string): string {
  return `${greet(ownerName)} Tack för ditt svar 😊 Nu ligger ditt boende ute på vår hemsida: www.stayonsite.se/boenden/${slug}\nExakt adress visas inte publikt. Hör av dig om du vill ändra eller lägga till något. /Kajsa, StayOnSite`;
}

// Publiceringsbekräftelse för bostäder registrerade på stayonsite.se.
export function intakePublishedLinkSms(name: string | null, slug: string): string {
  return `${greet(name)} Nu finns din bostad på vår hemsida.
www.stayonsite.se/boenden/${slug}

Titta gärna igenom bilderna och beskrivningen och svara här om du vill ändra något. Vi hör av oss när vi får en förfrågan som passar din bostad.

Hälsningar, Kajsa på StayOnSite`;
}

// Erbjudandelänk till företagskontakt — kundens personliga sida med förslag,
// pris och uppdragsbekräftelse (gaten). Länk utan https:// av samma smishing-skäl.
export function offerLinkSms(contactName: string | null | undefined, token: string): string {
  return `${greet(contactName)} Här är ert boendeförslag från StayOnSite: www.stayonsite.se/erbjudande/${token}\nLänken är personlig för er — där ser ni objekt, pris och kan godkänna uppdraget. Hör av dig vid frågor. /Kajsa, StayOnSite`;
}

// Fristående länk till publiceringsmedgivande. Länk utan https:// av smishing-skäl.
// Ordalydelsen är Kajsas egen (2026-07-13) — ändra inte utan hennes ok.
export function landlordAvtalStandaloneSms(ownerName: string | null | undefined, token: string): string {
  return `${greet(ownerName)}\nHär kommer publiceringsmedgivandet: www.stayonsite.se/uthyrare/${token}\nMvh Kajsa\nStayOnSite`;
}

export function landlordMediationSms(ownerName: string | null | undefined, token: string): string {
  return `${greet(ownerName)}\nHär är förmedlingsvillkoren inför den aktuella förfrågan: www.stayonsite.se/uthyrare/${token}\nHör gärna av dig om du har frågor. /Kajsa, StayOnSite`;
}

export function landlordMediationEmailHtml(ownerName: string | null | undefined, token: string): string {
  const first = firstNameOf(ownerName)?.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
  const url = `https://www.stayonsite.se/uthyrare/${token}`;
  return `<p>${first ? `Hej ${first},` : "Hej,"}</p><p>Här är förmedlingsvillkoren inför den aktuella förfrågan:<br><a href="${url}">${url}</a></p><p>Hör gärna av dig om du har frågor.</p><p>Mvh Kajsa<br>StayOnSite</p>`;
}

// Kvitto vid bostadsintag när e-post saknas — skickas AUTOMATISKT (transaktions-
// kvitto på husägarens eget inskick, inte kampanj). Samma länk som mejlet:
// publiceringsgodkännande + uppdragssignering på ett ställe. Länk utan https://.
export function intakeConfirmSms(ownerName: string | null | undefined, token: string | null): string {
  const link = token
    ? `\nGodkänn publicering och att vi språkgranskar beskrivningen. Godkänn publiceringsmedgivandet på din sida: www.stayonsite.se/uthyrare/${token}`
    : "";
  return `${greet(ownerName)} Tack, vi har tagit emot din bostad 😊 Vi kontrollerar bilderna och gör beskrivningen klar för våra företagskunder.${link}\n/Kajsa, StayOnSite`;
}

export function husIntakeConfirmSms(ownerName: string | null | undefined, approved: boolean): string {
  const next = approved
    ? "När bostaden är granskad och publicerad får du ett sms med länken."
    : "Bostaden publiceras inte utan ditt godkännande.";
  return `${greet(ownerName)} Tack för att du registrerade din bostad hos hus. Vi har tagit emot dina uppgifter och granskar dem. ${next} /hus, en tjänst av StayOnSite`;
}

// Påminnelse till husägare som fyllt i kortformuläret men inte slutfört
// registreringen (skickas av cron efter en fördröjning, se homeowner-automation).
export function homeownerLeadIntakeSms(): string {
  return [
    `Hej! Du har påbörjat registreringen av din bostad. Fyll i resten så kan vi matcha den med hyresgäster: ${HOMEOWNER_REGISTRATION_URL.replace(/^https:\/\//, "")}`,
    "/Kajsa, StayOnSite",
  ].join("\n");
}

// Tidigare versioner av samma påminnelse. Väntande rader med gammal text ska
// också stoppas när bostaden registreras.
export const HOMEOWNER_LEAD_SMS_BODIES: readonly string[] = [
  homeownerLeadIntakeSms(),
  "Hej! Registrera boendet för matchning med hyresgäster. Inget visas utan ditt godkännande: www.stayonsite.se/registrera-bostad\n/Kajsa, StayOnSite",
  "Hej! Registrera boendet för matchning med hyresgäster. Inget visas utan ditt godkännande: www.hyrutsmart.se/registrera\n/Kajsa, HyrUtSmart - en del av StayOnSite",
];

// Uppdragsavtal-MEJL till uthyraren — HTML för interna klienten, full https-länk.
export function landlordAvtalEmailHtml(ownerName: string | null | undefined, token: string): string {
  const first = firstNameOf(ownerName);
  const hej = first ? `Hej ${first},` : "Hej,";
  const url = `https://www.stayonsite.se/uthyrare/${token}`;
  return (
    `<p>${hej}</p>` +
    `<p>Här kommer publiceringsmedgivandet:<br><a href="${url}">${url}</a></p>` +
    `<p>På sidan kan du välja vilka bostäder vi får visa på stayonsite.se. Det är kostnadsfritt och innebär ingen skyldighet att hyra ut.</p>` +
    `<p>Mvh Kajsa<br>StayOnSite</p>`
  );
}

// Fristående uppdragsbekräftelse till kunden — skickas tidigt, innan erbjudandet
// är klart. Lovar INTE objekt/pris (det gör offerLinkSms när förslaget skickats);
// samma länk visar förslaget automatiskt när det stämplats.
// Ordalydelsen är Kajsas egen (2026-07-13) — ändra inte utan hennes ok.
export function tenantAvtalSms(contactName: string | null | undefined, token: string): string {
  return `${greet(contactName)}\nBifogar uppdragsbekräftelse www.stayonsite.se/erbjudande/${token}\n\nBoendeförslag dyker upp på samma sida så snart det är klart.\nMvh Kajsa\nStayOnSite`;
}

// Erbjudande-MEJL till kunden — HTML för den interna mejlklienten. I mejl används
// full https-länk (klickbar, inget smishing-filter som i SMS). Kajsas ordalydelse.
export function offerEmailHtml(
  contactName: string | null | undefined,
  city: string | null | undefined,
  token: string
): string {
  const first = firstNameOf(contactName);
  const hej = first ? `Hej ${first},` : "Hej,";
  const url = `https://www.stayonsite.se/erbjudande/${token}`;
  const plats = city ? ` i ${city}` : "";
  return (
    `<p>${hej}</p>` +
    `<p>Här ser du förslag på boende${plats}:<br><a href="${url}">${url}</a></p>` +
    `<p>Hör av dig med frågor eller om du vill boka boendet.</p>` +
    `<p>Mvh Kajsa<br>StayOnSite</p>`
  );
}

// Jaga uthyrare: förslag skickat, väntar på svar.
export function ownerFollowUpSms(ownerName: string | null | undefined, address: string | null | undefined): string {
  const what = address ? `angående ${address}` : "angående ditt boende";
  return `${greet(ownerName)} Jag återkommer ${what} — har du hunnit fundera? Hör gärna av dig när det passar. /Kajsa, StayOnSite`;
}

// Be uthyrare om bilder (objekt utan foton kan inte publiceras/föreslås).
export function photoRequestSms(ownerName: string | null | undefined, address: string | null | undefined): string {
  const what = address ? address : "ditt boende";
  return `${greet(ownerName)} För att kunna hyra ut ${what} snabbare behöver jag några bilder — svara gärna med 3–5 foton direkt i den här tråden (vardagsrum, kök, sovrum, badrum). /Kajsa, StayOnSite`;
}

// Förlängningsfråga till företagskontakt när en vunnen affär närmar sig slutdatum.
export function renewalSms(
  contactName: string | null | undefined,
  city: string | null | undefined,
  endDate: string | null | undefined,
): string {
  const where = city ? ` i ${city}` : "";
  const when = endDate ? ` den ${endDate}` : " snart";
  return `${greet(contactName)} Ert boende${where} löper ut${when}. Vill ni förlänga, eller behöver ni boende till nästa projekt? Säg till så ordnar jag det. /Kajsa, StayOnSite`;
}

// Utflyttnings-SMS till hyresgästen. Uppgifter som saknas lämnas tydligt som
// platshållare så att de måste kontrolleras innan meddelandet skickas.
export function moveOutTenantSms(
  language: "sv" | "en",
  address: string | null | undefined,
  date: string | null | undefined,
): string {
  const place = address?.trim() || (language === "sv" ? "[adress]" : "[address]");
  const day = date?.trim() || (language === "sv" ? "[dag och datum]" : "[day and date]");

  if (language === "en") return `Hello! Your check-out from the accommodation at ${place} is on ${day}.

Check-out checklist:

• Empty the fridge, freezer and food cupboards, and take out the rubbish.
• Please don’t leave any dirty dishes.
• Leave the accommodation in good condition.
• Take the bed linen off and leave it on each bed.
• Take all your personal belongings with you.
• Close all windows and lock the door.
• Leave the keys as follows: [instructions].
• Film the accommodation just before you leave and send me the video.
• Please let me know if anything has been broken during your stay.

We hope you’ve enjoyed your stay! Please get in touch when you’re planning your next project if you need accommodation again – we’ll be happy to help. 😊

Best regards,
Kajsa, StayOnSite`;

  return `Hej! På ${day} är det dags att checka ut från boendet på ${place}.

Checklista inför utcheckning:

• Töm kyl, frys och skafferi och släng soporna.
• Lämna ingen smutsig disk.
• Lämna bostaden i fint skick.
• Ta av sängkläderna och lägg dem på respektive säng.
• Ta med alla era personliga tillhörigheter.
• Stäng alla fönster och lås dörren.
• Lämna nycklarna enligt följande: [instruktion].
• Filma bostaden precis innan ni går och skicka videon till mig.
• Meddela mig gärna om något har gått sönder under er vistelse.

Vi hoppas att ni har trivts bra i boendet! Hör gärna av er inför nästa projekt om ni behöver boende igen – vi hjälper er gärna. 😊

Mvh Kajsa, StayOnSite`;
}

// Förslag till uthyraren; varje utskick visas och kan redigeras före skickning.
export function moveOutLandlordSms(
  language: "sv" | "en",
  ownerName: string | null | undefined,
  address: string | null | undefined,
  date: string | null | undefined,
): string {
  const first = firstNameOf(ownerName);
  const place = address?.trim() || (language === "sv" ? "[adress]" : "[address]");
  const day = date?.trim() || (language === "sv" ? "[datum]" : "[date]");
  if (language === "en") {
    return `${first ? `Hi ${first}!` : "Hi!"} The guests at ${place} are moving out on ${day}. Where would you like them to leave the keys and any access fobs? Could you check the property after they leave and let me know if anything is damaged or missing, with photos if possible? We’ll ask them to empty the fridge and freezer, take their belongings and dispose of the rubbish. Is there anything else they should know? /Kajsa, StayOnSite`;
  }
  return `${first ? `Hej ${first}!` : "Hej!"} Hyresgästerna på ${place} flyttar ut ${day}. Var vill du att de lämnar nycklarna och eventuella taggar? Kan du göra en slutkontroll och meddela mig om något är skadat eller saknas, gärna med foton? Vi ber dem tömma kyl och frys, ta med sina saker och slänga soporna. Är det något mer de behöver tänka på? /Kajsa, StayOnSite`;
}

// Återkomst till företag (allmän uppföljning från "Återkomster"-kön).
export function companyFollowUpSms(contactName: string | null | undefined, reason: string | null | undefined): string {
  const why = reason ? ` (${reason.trim()})` : "";
  return `${greet(contactName)} Jag lovade återkomma${why} — hur ser det ut hos er? Behöver ni boende framöver hjälper jag gärna till. /Kajsa, StayOnSite`;
}
