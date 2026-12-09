import BlogLayout from './BlogLayout';
import { getBlogPost } from '@/data/blog-posts';
import Link from 'next/link';

const ForetagsbostaderLulea2027 = () => {
  const post = getBlogPost('foretagsbostader-lulea-planering-projekt-2027')!;
  return (
    <BlogLayout post={post}>
      <p>
        <strong>Kort svar:</strong> Ska ni bemanna arbeten vid Luleå C under 2027 bör ni skicka en förfrågan om företagsbostäder i Luleå så snart ni vet att ni har fått uppdraget, inte när mobiliseringen börjar. Blockboka en fast grundstyrka nära stationen och komplettera med enskilda bostäder för personal som roterar. Kräv motorvärmaruttag, torkrum och avtalad snöröjning. Välj företagsbostad om ni ska vara på plats i mer än några veckor, lägenhetshotell för kortare etapper och hotell för korta besök.
      </p>
      <p>
        Nedan går vi igenom bakgrunden till projektet, när ni ska boka, vilka lägen som passar, vad som krävs vintertid och vad avtalet bör innehålla.
      </p>

      <h2>Därför behöver boendet planeras tidigt inför 2027</h2>
      <p>
        Trafikverket har tilldelat Infranord entreprenaden Norrbotniabanan bangårdsombyggnad Luleå C. Entreprenaden är uppdelad i sju byggdelar, varav tre är optioner. Enligt{' '}
        <a href="https://www.trafikverket.se/om-oss/nyheter/lansnyheter/norrbotten/2026/trafikverket-storsatsar-pa-lulea-c/" target="_blank" rel="noreferrer">Trafikverket &ndash; Trafikverket storsatsar på Luleå C</a>{' '}
        ska ombyggnaden öka kapaciteten och tillgängligheten och göra det möjligt att ansluta Norrbotniabanan. Arbetet startar 2027 och ska vara klart 2030. Under 2027 görs förberedande arbeten. Den nya personvagnsuppställningen ska tas i bruk hösten 2028, och personbangården byggs om från 2028 till 2030.
      </p>
      <p>
        Byggdelarna omfattar bland annat trimningsåtgärder på Luleå malmbangård och sammanlagt närmare 17 000 spårmeter och 46 växlar. Hösten 2026 började Trafikverket riva gamla spår inför ombyggnaden. Under byggtiden använder byggtrafiken Malmhamnsvägen, som annars är stängd för fordonstrafik.
      </p>
      <p>
        Luleå C är inte det enda projektet i regionen. I{' '}
        <a href="https://www.riksdagen.se/sv/dokument-och-lagar/dokument/regeringens-skrivelse/nationell-planering-for-transportinfrastrukturen_hd03259/html/" target="_blank" rel="noreferrer">Riksdagen &ndash; Nationell planering för transportinfrastrukturen 2026&ndash;2037 (skr. 2025/26:259)</a>{' '}
        nämns kapacitetsåtgärden för farleden till Luleå hamn som ett viktigt namngivet objekt. På listan finns även en ny mötesstation och partiellt dubbelspår mellan Sävastklinten och Norra Sunderbyn. Enligt Luleå kommun innehåller planen satsningar på Norrbotniabanan, Malmbanan, Luleå hamn och järnvägen mellan Luleå och Boden.
      </p>
      <p>
        Var Norrbotniabanan ska gå genom Luleå är däremot inte bestämt. Den 28 september 2026 presenterade Trafikverket flera alternativa linjer mellan Rosviksbodarna och Notviken, och den linje som till slut väljs kan bestå av delar från flera alternativ (se{' '}
        <a href="https://www.trafikverket.se/vara-projekt/projekt-som-stracker-sig-over-flera-lan/norrbotniabanan/nyheter-norrbotniabanan/2026/sa-kan-norrbotniabanan-dras-mellan-rosviksbodarna-och-notviken/" target="_blank" rel="noreferrer">Trafikverket &ndash; Så kan Norrbotniabanan dras mellan Rosviksbodarna och Notviken</a>).
      </p>
      <p>
        <strong>Vad det betyder för er:</strong> När flera infrastrukturobjekt planeras i samma region under samma period är det rimligt att räkna med att flera entreprenörer och underentreprenörer söker boende i Luleå ungefär samtidigt. Det är vår bedömning, inget uppmätt underskott. Det talar ändå för att ni bör säkra boendet tidigt. Eftersom tre av byggdelarna är optioner bör avtalet dessutom kunna skalas upp eller ner.
      </p>

      <h2>När ska ni skicka förfrågan?</h2>
      <p>
        Tidslinjen nedan är vår rekommendation. Den utgår från projektfaserna ovan:
      </p>
      <div className="overflow-x-auto my-8">
        <table className="w-full">
          <thead>
            <tr>
              <th>Fas i ert projekt</th>
              <th>Vad ni gör med boendet</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Anbud lämnas</td>
              <td>Ta fram en enkel boendebrief med antal personer, skiftform, fordon och ungefärliga datum. Be om en preliminär boendeplan.</td>
            </tr>
            <tr>
              <td>Tilldelning eller kontrakt</td>
              <td>Skicka en skarp förfrågan direkt. Blockboka grundstyrkan och lägg in en option på fler platser.</td>
            </tr>
            <tr>
              <td>Före mobilisering</td>
              <td>Bekräfta namnlistor, nyckelhantering, rumsfördelning per skift och parkeringsplatser.</td>
            </tr>
            <tr>
              <td>Under projektet</td>
              <td>Stäm av beläggningen när etapper startas och optioner avropas. Skala upp eller ner enligt avtalet.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        <strong>Blockbokning eller enskilda bostäder?</strong> Blockbokning passar en fast kärna som är på plats hela etappen, till exempel arbetsledning och spårteam. Ni får en kontaktperson, ett avtal och en faktura. Enskilda bostäder passar specialister som är på plats några veckor och underentreprenörer med egen bemanning.
      </p>
      <p>
        <strong>Skift och rotation:</strong> Arbetar personalen exempelvis 14/14 kan två personer dela på samma säng över tid. Då behöver ni bestämma i förväg hur rummet lämnas över och städas och var personliga tillhörigheter förvaras. Skriv in i avtalet att rotation är tillåten, annars kan den räknas som andrahandsupplåtelse. Vår{' '}
        <Link href="/blogg/checklista-personalboende-boendebrief">checklista för en boendebrief</Link>{' '}
        visar vad förfrågan bör innehålla.
      </p>

      <h2>Vilket läge passar vilket projekt?</h2>
      <p>
        <strong>Centrala Luleå och området nära stationen</strong> är mest praktiskt när arbetet sker på personbangården och malmbangården. Personalen kan gå eller ta en kort bilresa till arbetet, och arbetsledningen kan samla laget snabbt. Nackdelen är att parkering för servicebilar och släp oftare är begränsad i centrum. Luleå kommun hänvisar parkering på gatumark till korta besök i centrum, så fråga alltid hyresvärden om parkering på tomtmark.
      </p>
      <p>
        <strong>Pendling från{' '}
        <Link href="/stad/boden">Boden</Link>{' '}
        eller Råneå</strong> kan ge större bostäder och mer plats för fordon. Det passar lag som ändå kör egna arbetsfordon. Räkna in restiden i skiftplaneringen, särskilt vid vinterväglag och nattarbete.
      </p>
      <p>
        <strong>Kollektivtrafik vid skiftarbete:</strong> Kontrollera turerna mot de faktiska skifttiderna innan ni väljer ett boende som förutsätter buss. Vid tidiga morgonpass och nattarbete i spårmiljö är det ofta bilen som avgör. Planera därför parkeringen först och se kollektivtrafiken som ett komplement. Mer om staden finns på vår sida om{' '}
        <Link href="/stad/lulea">personalboende i Luleå</Link>.
      </p>

      <h2>Krav på boendet vintertid</h2>
      <ul>
        <li><strong>Motorvärmaruttag och laddning:</strong> Ett uttag per fordon som står ute över natten. Kontrollera säkringarna om flera bilar ska använda motorvärmare samtidigt. Ska elbilar laddas behöver ni avtala separat hur laddningen ordnas och betalas.</li>
        <li><strong>Torkrum eller torkskåp:</strong> Varselkläder, kängor och handskar måste hinna torka mellan passen. Vid tätt skiftbyte räcker ett badrumselement sällan.</li>
        <li><strong>Snöröjning:</strong> Enligt Luleå kommuns regler kan fordon som hindrar snöröjningen eller är felparkerade flyttas. Kommunen ber också att man parkerar inom tomten när det snöar, inte på allmän gata. Kommunen plogar bostadsgator vid 4&ndash;6 centimeter nysnö, med en åtgärdstid på 12 timmar. Gårdsplan och uppfart är fastighetsägarens ansvar. Avtala därför vem som röjer vid boendet och när det ska vara klart.</li>
        <li><strong>Mörker och säkerhet:</strong> Kontrollera belysning vid entréer och parkering, sandning och tydliga gångvägar. Det spelar roll när personalen går till och från nattpass.</li>
      </ul>
      <p>
        Fler punkter finns i vår{' '}
        <Link href="/blogg/vinteruthyrning-montorer-guide-2026">guide om vinteruthyrning för montörer</Link>.
      </p>

      <h2>Företagsbostad, lägenhetshotell eller hotell?</h2>
      <p>
        Det är framför allt vistelsens längd som avgör. Matrisen bygger på vår bedömning, inte på prisdata:
      </p>
      <div className="overflow-x-auto my-8">
        <table className="w-full">
          <thead>
            <tr>
              <th>Behov</th>
              <th>Företagsbostad</th>
              <th>Lägenhetshotell</th>
              <th>Hotell</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Projektlängd</td>
              <td>Månader, flera etapper</td>
              <td>Veckor</td>
              <td>Dagar</td>
            </tr>
            <tr>
              <td>Eget kök och tvätt</td>
              <td>Vanligtvis ja</td>
              <td>Ofta ja</td>
              <td>Sällan</td>
            </tr>
            <tr>
              <td>Parkering och motorvärmare</td>
              <td>Avtalas per bostad</td>
              <td>Varierar</td>
              <td>Varierar</td>
            </tr>
            <tr>
              <td>Rotation mellan personer</td>
              <td>Kan avtalas</td>
              <td>Kan avtalas</td>
              <td>Bokas per gäst</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Gå igenom följande innan ni signerar: hyresperiod och förlängningsoption, uppsägningsvillkor om en option inte avropas, antal personer per bostad, rotation och vad som ingår. Vanligtvis ingår möbler, el och internet, men den exakta omfattningen avtalas per projekt. Läs vidare om{' '}
        <Link href="/blogg/avtalskrav-personalboende-guide-2026">avtalskrav för personalboende</Link>{' '}
        och om valet mellan{' '}
        <Link href="/blogg/lagenhetshotell-eller-foretagsbostad-2026">lägenhetshotell eller företagsbostad</Link>.
      </p>

      <h2>Vanliga frågor</h2>
      <h3>När ska vi boka företagsbostäder i Luleå inför 2027?</h3>
      <p>
        Skicka en skarp förfrågan när ni har fått tilldelning eller kontrakt. Be gärna om en preliminär plan redan när ni lämnar anbud. Ju tidigare ni hör av er, desto större är chansen att få bostäder nära arbetsplatsen.
      </p>
      <h3>Är Norrbotniabanans sträckning genom Luleå bestämd?</h3>
      <p>
        Nej. Trafikverket presenterade alternativa linjer den 28 september 2026, och den slutliga linjen är inte vald. Ombyggnaden av Luleå C är däremot redan upphandlad.
      </p>
      <h3>Vad kostar personalboende i Luleå?</h3>
      <p>
        Det beror på läge, standard och period. Hos StayOnSite kostar boendet från 5 900 kr per person och månad. Det exakta priset sätts per projekt.
      </p>
      <h3>Kan vi blanda blockbokning och enskilda bostäder?</h3>
      <p>
        Ja. Ett vanligt upplägg är att blockboka för den fasta grundstyrkan och boka enskilda bostäder för specialister och underentreprenörer under kortare perioder.
      </p>

      <h2>Planera boendet i Luleå med StayOnSite</h2>
      <p>
        StayOnSite har förmedlat boende sedan 2016. Skicka er boendebrief så får ni en boendeplan inom 24 timmar. Vi återkommer alltid inom en arbetsdag. Ring 076-249 84 86 eller läs mer på{' '}
        <Link href="/for-foretag">StayOnSite för företag</Link>.
      </p>
    </BlogLayout>
  );
};

export default ForetagsbostaderLulea2027;
