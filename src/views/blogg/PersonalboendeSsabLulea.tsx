import Link from 'next/link';
import { getBlogPost } from '@/data/blog-posts';
import BlogLayout from './BlogLayout';

export default function PersonalboendeSsabLulea() {
  const post = getBlogPost('personalboende-ssab-lulea')!;

  return (
    <BlogLayout post={post}>
      <p>
        Ett datum för byggstart och ett datum för inflyttning kan ligga flera veckor
        från varandra. Ska ni bemanna ett uppdrag vid SSAB på Svartön i Luleå?
        Utgå från när just era montörer ska vara på plats och vem som kan bekräfta det.
      </p>
      <h2>Skilj på uppdrag i produktionen och på bygget</h2>
      <p>
        SSAB bygger ett <a href="https://www.ssab.com/sv-se/ssab-koncern/om-ssab/produktionsorter-i-sverige/lulea/omstallning">nytt stålverk i Luleå</a>.
        Den 9 december 2026 meddelade bolaget ett säkerhetsstopp för större delen av
        byggarbetsplatsen. Enligt beskedet fortsatte den ordinarie stålproduktionen.
        Läs <a href="https://www.ssab.com/sv-se/ssab-koncern/om-ssab/produktionsorter-i-sverige/lulea/information-om-situationen-i-lulea">SSAB:s senaste information</a> och kontrollera er egen
        startvecka med beställaren innan ni binder upp boendet.
      </p>
      <h2>Vilken del av Luleå passar laget?</h2>
      <p>
        På <a href="https://skolor.lulea.se/special/lulea-industripark/aktuellt-pa-svarton.html">Svartön finns flera stora arbetsplatser</a>.
        Be om en mötesplats för varje grupp och jämför två bostadsadresser vid de tider
        då skiften börjar och slutar. Den kortaste vägen på kartan kan innebära en extra
        hämtning om lagets förare bor på en annan adress.
      </p>
      <p>
        För vinteruppdrag behöver ni också veta vem som skottar före första passet,
        var blöta arbetskläder kan torka och om fordonen kan stå parkerade samtidigt.
        Behöver ni motorvärmaruttag, be om antal uttag och hur elen debiteras.
      </p>
      <h2>Så kan ni begära två priser för samma uppdrag</h2>
      <p>
        Anta att sex personer är bokade i fyra månader och att ytterligare fyra
        kan ansluta från månad två. Om alla vill ha eget rum behöver ni sex sovrum
        från start och som mest tio. Be om pris på båda uppläggen.
      </p>
      <ol>
        <li>En bostad för de sex som är klara och ett separat boende i tre månader för de fyra som kan tillkomma.</li>
        <li>Plats för alla tio under hela perioden. Räkna även med kostnaden för tomma rum den första månaden.</li>
      </ol>
      <p>
        Jämför sista dag för besked, eventuell kostnad för flyttade datum och vad som händer
        om tillägget uteblir. En offert på fler rum innebär inte att de är reserverade.
      </p>
      <p>
        Se <Link href="/stad/lulea#homes">företagsbostäder i Luleå</Link> eller
        skicka en <Link href="/projektboende#projektbrief">förfrågan med era etapper</Link>.
        StayOnSite förmedlar möblerade bostäder från tre månader.
      </p>
    </BlogLayout>
  );
}
