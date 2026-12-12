import Link from 'next/link';
import { getBlogPost } from '@/data/blog-posts';
import BlogLayout from './BlogLayout';

export default function BoendeStegraBoden() {
  const post = getBlogPost('boende-stegra-boden')!;

  return (
    <BlogLayout post={post}>
      <p>
        Åtta montörer ska arbeta vid <a href="https://stegra.com/sv/the-boden-plant">Stegras anläggning i Boden</a>.
        Är ett hus med åtta sovrum bäst, eller blir det enklare med två mindre bostäder?
        Börja med att lägga arbetstiderna för de båda skiftena bredvid varandra. Den som slutar
        klockan 14 kan behöva bilen samtidigt som nästa lag redan ska vara på plats.
      </p>
      <h2>Jämför resan från tre delar av Boden</h2>
      <p>
        Den 1 oktober 2026 öppnade kommunen den första delen av
        den <a href="https://boden.se/samhalle-och-utveckling/samhallsutveckling/bodenxt/bodenxt-nyheter/2026-10-01-forsta-etappen-av-nya-vagen-till-boden-industrial-park-klar">nya vägen från trafikplats Svartbyn vid väg 97</a> fram till
        Stegras fastighetsgräns. Be arbetsledaren ange var laget ska samlas.
        En restid räknad till Bodens centrum säger ganska lite om morgonens körning.
      </p>
      <ul>
        <li><strong>Svartbyn.</strong> Börja här om hela laget ska till industriparken. Kontrollera hur många servicebilar som får stå vid huset även när snön tar plats.</li>
        <li><strong>Centrala Boden.</strong> Om en del av gruppen kommer med tåg kan en gemensam upphämtning vid stationen förenkla veckobytet. Prova rutten med stoppet inlagt.</li>
        <li><strong>Sävast.</strong> Jämför läget när ni också har uppdrag i riktning mot Luleå. Räkna resan separat för varje lag.</li>
      </ul>
      <h2>Räkna på den tid som går åt till samåkning</h2>
      <p>
        Anta att två bilar behöver göra varsin omväg på en kvart både morgon och kväll.
        På fem arbetsdagar blir det fem extra körtimmar sammanlagt för bilarna.
        Be om två förslag med samma antal sovrum och jämför vad det kostar att hålla
        ihop gruppen med vad ni sparar på färre upphämtningar.
      </p>
      <h2>Fungerar huset också efter nattskiftet?</h2>
      <p>
        Titta på var sovrummen ligger i förhållande till kök, hall och tvättstuga.
        En planritning visar om morgonlaget kan äta frukost och lämna huset utan att
        väcka kollegorna. Be också om besked om duschar, torkmöjligheter och nycklar per skift.
      </p>
      <p>
        Se <Link href="/stad/boden#homes">hus och lägenheter i Boden</Link>.
        För uppdrag på båda orterna kan ni även jämföra <Link href="/stad/lulea">boende i Luleå</Link>.
        Vi tar fram förslag för perioder från tre månader. Ange datum, samlingsplats,
        antal egna sovrum och hur många bilar som ska få plats i
        er <Link href="/stad/boden#hero-inquiry">förfrågan om boende i Boden</Link>.
      </p>
    </BlogLayout>
  );
}
