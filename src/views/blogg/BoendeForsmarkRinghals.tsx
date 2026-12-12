import Link from 'next/link';
import { getBlogPost } from '@/data/blog-posts';
import BlogLayout from './BlogLayout';

export default function BoendeForsmarkRinghals() {
  const post = getBlogPost('boende-forsmark-ringhals')!;

  return (
    <BlogLayout post={post}>
      <p>
        Om tre montörer ska vara på plats i fem månader och ytterligare sex kommer under
        två veckor kan det löna sig att dela beställningen. Kontrollera först vilka rum
        anläggningen erbjuder. Jämför sedan kostnaden för att låta den fasta gruppen
        bo i ett möblerat hus under hela uppdraget.
      </p>
      <h2>Forsmark – jämför Igelgrundet med Östhammar och Öregrund</h2>
      <p>
        Vattenfall beskriver enkelrum och dubbelrum på{' '}
        <a href="https://karnkraft.vattenfall.se/forsmark/entreprenor/boende-och-fritid/">personalboendet Igelgrundet vid Forsmark</a>.
        Kontrollera om alla får plats under samma period, särskilt när ett skift avlöser
        ett annat. För den som bara stannar några nätter kan ett rum på området vara praktiskt.
      </p>
      <p>
        Vill gruppen ha eget kök och separata sovrum kan ni också
        jämföra <Link href="/stad/osthammar">hus i Östhammar och Öregrund</Link>.
        Lägg in resan till samlingsplatsen i arbetsschemat. Vid nattarbete spelar
        sovrummens placering och möjligheten att mörklägga dem stor roll.
      </p>
      <h2>Ringhals – jämför boende vid verket med Väröbacka och Varberg</h2>
      <p>
        Ringhals har flera <a href="https://karnkraft.vattenfall.se/ringhals/entreprenor/boende-och-fritid">alternativ för tillfälligt boende</a>.
        Enligt Vattenfall ersätter Ringhals inte kostnaden om ni själva väljer ett annat
        boende. Stäm av vem som betalar innan ni beställer logi externt.
      </p>
      <p>
        Utgå från <Link href="/stad/varberg">Väröbacka och Varberg</Link> om ni söker
        en egen bostad. Jämför var förarna bor, när kollegor som kommer med tåg behöver
        hämtas och hur många bilar som ryms vid huset under skiftbytet.
      </p>
      <h2>Räkna kostnaden för hela vistelsen</h2>
      <p>
        Räkna ihop hyran för alla avtalade månader, resorna till arbetet och de tillägg
        som gäller för respektive alternativ. Kontrollera särskilt städning, sänglinne,
        tvätt och parkering. Dela summan med antalet nätter som faktiskt används om ni
        vill jämföra med ett dygnspris.
      </p>
      <p>
        StayOnSite förmedlar hus och lägenheter från tre månader. Skicka{' '}
        <Link href="/for-foretag#projektbrief">datum och rumsbehov för gruppen</Link>
        {' '}och ange om personalen behöver bo kvar över helgerna. För uppdrag i
        Simpevarp finns en egen <Link href="/blogg/personalboende-okg-oskarshamn-guide">guide till OKG</Link>.
      </p>
    </BlogLayout>
  );
}
