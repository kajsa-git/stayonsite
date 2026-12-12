import Link from 'next/link';
import { getBlogPost } from '@/data/blog-posts';
import BlogLayout from './BlogLayout';

export default function BoendeNorrbotniabananMalmbanan() {
  const post = getBlogPost('boende-norrbotniabanan-malmbanan')!;

  return (
    <BlogLayout post={post}>
      <p>
        Ska arbetslaget bo kvar när nästa järnvägsetapp börjar? Skriv upp hur många
        pass som återstår på varje plats och räkna på resorna från två möjliga adresser.
        En flytt som knappt gör skillnad under en vecka kan spara många timmar under en hel säsong.
      </p>
      <h2>Norrbotniabanan – välj ort efter delsträckan</h2>
      <p>
        Trafikverket beskriver både arbeten <a href="https://www.trafikverket.se/vara-projekt/projekt-som-stracker-sig-over-flera-lan/norrbotniabanan/nyheter-norrbotniabanan/2025/klart-for-byggstart-norr-om-savar/">norr om Sävar</a> och
        en <a href="https://www.trafikverket.se/vara-projekt/projekt-som-stracker-sig-over-flera-lan/norrbotniabanan/nyheter-norrbotniabanan/2026/entreprenor-klar-for-arbeten-med-norrbotniabanan-vid-rison/">entreprenad vid Risön i Skellefteå</a>.
        Även om beställningen gäller samma järnväg behöver de två lagen olika underlag för boendet.
      </p>
      <ul>
        <li><strong>Sävar.</strong> Jämför <Link href="/stad/umea">företagsboende i Umeå</Link> med alternativ närmare arbetsplatsen. Ta med eventuell hämtning av verktyg eller fordon i resan.</li>
        <li><strong>Risön.</strong> För arbete i centrala <Link href="/stad/skelleftea">Skellefteå</Link> kan parkeringsplatser för flera servicebilar avgöra vilken bostad som fungerar.</li>
      </ul>
      <h2>Malmbanan – räkna från samlingsplatsen</h2>
      <p>
        På <a href="https://www.trafikverket.se/vara-projekt/projekt-i-norrbottens-lan/malmbanan-boden--gallivare-kontaktlednings--och-hjalpkraftsupprustning/">sträckan Boden–Gällivare</a> rustar Trafikverket upp
        kontaktledningen. Be arbetsledningen markera var gruppen ska börja varje pass.
        Om laget hämtar en gemensam bil på en depå är det dit ni ska räkna restiden från bostaden.
      </p>
      <p>
        Jämför <Link href="/stad/boden">Boden</Link> och <Link href="/stad/gallivare">Gällivare</Link>
        {' '}för respektive del av uppdraget. Ligger samlingsplatsen långt från båda orterna,
        ange en maximal enkelresa så att även mindre orter längs sträckan kan prövas.
      </p>
      <h2>När lönar det sig att flytta?</h2>
      <p>
        Om en ny adress sparar 20 minuter i varje riktning under 30 pass sparar varje
        förare 20 timmar bakom ratten. Med två bilar blir det 40 körtimmar. Väg den
        tiden och bränslet mot flyttid, slutstädning och eventuella dagar med dubbla hyror.
        Kontrollera också om ni kan lämna den första bostaden när etappen slutar.
      </p>
      <p>
        Vid uppdrag från tre månader kan ni <Link href="/projektboende#projektbrief">begära ett förslag per etapp</Link>.
        Ange period, samlingsplats, antal personer, fordon och sovrum för varje del.
        Markera vem som behöver bo kvar när resten av laget flyttar vidare.
      </p>
    </BlogLayout>
  );
}
