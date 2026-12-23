import type { Locale } from '@/types/localized';
import { DATACENTER_IMAGES, DATACENTER_SOURCES } from './datacenter';
import { datacenterTranslations } from './datacenter-translations';

export interface BlogFaqItem {
  q: string;
  a: string;
}

export interface BlogSource {
  title: string;
  publisher: string;
  url: string;
  /** Datum då källan senast kontrollerades, ISO 8601. */
  checkedDate?: string;
}

export interface BlogPost {
  slug: string;
  title: { sv: string; en: string; pl: string };
  description: { sv: string; en: string; pl: string };
  author: string;
  publishedDate: string;
  /** Sätts när artikeln uppdaterats materiellt. Faller annars tillbaka på publishedDate. */
  updatedDate?: string;
  category: string;
  tags: string[];
  readingTime: number;
  coverImage?: {
    src: string;
    width: number;
    height: number;
    alt: { sv: string; en: string; pl: string };
    caption: { sv: string; en: string; pl: string };
  };
  /** Målgrupp — styr vilken CTA som visas i BlogLayout. */
  audience?: 'husagare' | 'foretag' | 'bada';
  /** Citerbara fakta ur artikeln. Visas som "Snabba svar" överst och som abstract i Article-schemat. */
  keyTakeaways?: string[];
  /** Q&A som redan finns synligt i artikeln — genererar FAQPage-schema. */
  faq?: BlogFaqItem[];
  /** Primärkällor som stöder artikelns centrala sakuppgifter. */
  sources?: BlogSource[];
  /** Engelsk version — finns bara för översatta artiklar (route: /en/blog/<slug>). */
  en?: {
    slug: string;
    keyTakeaways?: string[];
    faq?: BlogFaqItem[];
  };
}

const RENTAL_REFORM_SOURCES: BlogSource[] = [
  {
    title: 'Privatuthyrningslag (2026:772)',
    publisher: 'Svensk författningssamling',
    url: 'https://svenskforfattningssamling.se/doc/2026772.html',
    checkedDate: '2026-09-06',
  },
  {
    title: 'Proposition 2025/26:187 – En mer flexibel hyresmarknad',
    publisher: 'Sveriges riksdag',
    url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/proposition/en-mer-flexibel-hyresmarknad_hd03187/',
    checkedDate: '2026-09-06',
  },
  {
    title: 'Hyra ut privatbostad – bostadsrätt, småhus och hyresrätt',
    publisher: 'Skatteverket',
    url: 'https://www.skatteverket.se/privat/skatter/arbeteochinkomst/inkomster/hyrautbostadbilochsaker/hyrautprivatbostad.106.1c68351d170ce554527ef5.html',
    checkedDate: '2026-09-06',
  },
];

export const blogPosts: BlogPost[] = [
  {
    slug: 'boende-stegra-boden',
    title: {
      sv: 'Boende för arbete vid Stegra i Boden',
      en: 'Housing for contractors working at Stegra in Boden',
      pl: 'Zakwaterowanie dla ekip pracujących przy projekcie Stegra w Boden',
    },
    description: {
      sv: 'Jämför Svartbyn, Sävast och centrala Boden för arbete vid Stegra. Så räknar ni på restid, sovrum och parkering för arbetslaget.',
      en: 'Compare Svartbyn, Sävast and central Boden for work at Stegra. Plan travel, bedrooms and parking for your crew.',
      pl: 'Porównaj Svartbyn, Sävast i centrum Boden. Zaplanuj dojazdy, sypialnie i parking dla ekipy pracującej przy projekcie Stegra.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-12-12',
    category: 'Lokal guide',
    tags: ['Boden', 'Stegra', 'Svartbyn', 'företagsboende', 'industri'],
    readingTime: 2,
    audience: 'foretag',
    keyTakeaways: [
      'Jämför resan från bostaden till den plats där laget samlas före skiftet.',
      'Räkna med hämtningar och bytestider när flera montörer delar bil.',
    ],
    sources: [
      {
        title: 'Anläggningen i Boden',
        publisher: 'Stegra',
        url: 'https://stegra.com/sv/the-boden-plant',
        checkedDate: '2026-12-12',
      },
      {
        title: 'Första etappen av nya vägen till Boden Industrial Park klar',
        publisher: 'Bodens kommun',
        url: 'https://boden.se/samhalle-och-utveckling/samhallsutveckling/bodenxt/bodenxt-nyheter/2026-10-01-forsta-etappen-av-nya-vagen-till-boden-industrial-park-klar',
        checkedDate: '2026-12-12',
      },
    ],
  },
  {
    slug: 'personalboende-ssab-lulea',
    title: {
      sv: 'Personalboende vid SSAB i Luleå',
      en: 'Crew accommodation near SSAB in Luleå',
      pl: 'Zakwaterowanie pracowników przy SSAB w Luleå',
    },
    description: {
      sv: 'Planera boende för arbete vid SSAB på Svartön. Jämför hus i Luleå, räkna på skiftbyten och stäm av villkoren om byggstarten flyttas.',
      en: 'Plan housing near SSAB in Luleå. Compare houses, allow for shift changes and check the terms if project dates move.',
      pl: 'Zaplanuj zakwaterowanie przy SSAB w Luleå. Porównaj domy i ustal warunki na wypadek zmiany daty rozpoczęcia prac.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-12-12',
    category: 'Lokal guide',
    tags: ['Luleå', 'Svartön', 'SSAB', 'personalboende', 'industri'],
    readingTime: 2,
    audience: 'foretag',
    keyTakeaways: [
      'Dela upp boendebehovet i bekräftade veckor och möjliga tillägg.',
      'Be om skriftliga villkor för senare inflytt innan ni bokar en bostad för hela etappen.',
    ],
    sources: [
      {
        title: 'Omställningen i Luleå',
        publisher: 'SSAB',
        url: 'https://www.ssab.com/sv-se/ssab-koncern/om-ssab/produktionsorter-i-sverige/lulea/omstallning',
        checkedDate: '2026-12-12',
      },
      {
        title: 'Information om byggarbetsplatsen i Luleå',
        publisher: 'SSAB',
        url: 'https://www.ssab.com/sv-se/ssab-koncern/om-ssab/produktionsorter-i-sverige/lulea/information-om-situationen-i-lulea',
        checkedDate: '2026-12-12',
      },
      {
        title: 'Aktuellt på Svartön',
        publisher: 'Luleå kommun',
        url: 'https://skolor.lulea.se/special/lulea-industripark/aktuellt-pa-svarton.html',
        checkedDate: '2026-12-12',
      },
    ],
  },
  {
    slug: 'boende-forsmark-ringhals',
    title: {
      sv: 'Boende vid Forsmark och Ringhals för entreprenörer',
      en: 'Contractor housing near Forsmark and Ringhals',
      pl: 'Noclegi dla wykonawców przy Forsmark i Ringhals',
    },
    description: {
      sv: 'Jämför anläggningarnas logi med möblerade hus för arbete vid Forsmark och Ringhals. Så väljer ni ort, antal rum och period för arbetslaget.',
      en: 'Compare on-site lodging and furnished houses near Forsmark and Ringhals. Choose a location and plan rooms for the whole crew.',
      pl: 'Porównaj noclegi na miejscu z wynajmem domów przy Forsmark i Ringhals. Wybierz miejscowość i ustal liczbę pokoi dla ekipy.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-12-12',
    category: 'Lokal guide',
    tags: ['Forsmark', 'Ringhals', 'Östhammar', 'Varberg', 'personalboende', 'kärnkraft'],
    readingTime: 2,
    audience: 'foretag',
    keyTakeaways: [
      'Kontrollera först vilka boendealternativ uppdragsgivaren erbjuder för era datum.',
      'Vid längre uppdrag kan ett eget hus passa ett arbetslag som vill laga mat tillsammans och ha kvar sina rum mellan arbetspassen.',
    ],
    sources: [
      {
        title: 'Boende och fritid på Forsmark',
        publisher: 'Vattenfall',
        url: 'https://karnkraft.vattenfall.se/forsmark/entreprenor/boende-och-fritid/',
        checkedDate: '2026-12-12',
      },
      {
        title: 'Boende och fritid på Ringhals',
        publisher: 'Vattenfall',
        url: 'https://karnkraft.vattenfall.se/ringhals/entreprenor/boende-och-fritid',
        checkedDate: '2026-12-12',
      },
    ],
  },
  {
    slug: 'boende-norrbotniabanan-malmbanan',
    title: {
      sv: 'Boende längs Norrbotniabanan och Malmbanan',
      en: 'Crew housing along Norrbotniabanan and Malmbanan',
      pl: 'Noclegi przy liniach Norrbotniabanan i Malmbanan',
    },
    description: {
      sv: 'Välj boende för järnvägsarbete mellan Umeå och Skellefteå eller Boden och Gällivare. Jämför en fast bostad med att flytta laget mellan etapper.',
      en: 'Compare a single base and separate stays for railway projects between Umeå and Skellefteå or Boden and Gällivare.',
      pl: 'Porównaj jedną bazę i kilka miejsc zakwaterowania dla ekip kolejowych na trasach Umeå–Skellefteå oraz Boden–Gällivare.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-12-12',
    category: 'Lokal guide',
    tags: ['Norrbotniabanan', 'Malmbanan', 'Umeå', 'Skellefteå', 'Boden', 'Gällivare', 'järnväg'],
    readingTime: 2,
    audience: 'foretag',
    keyTakeaways: [
      'Ange var servicebilarna hämtas och var laget samlas för varje etapp.',
      'Jämför extra körtid med kostnaden för en flytt och eventuell dubbel hyra under bytet.',
    ],
    sources: [
      {
        title: 'Byggstart norr om Sävar',
        publisher: 'Trafikverket',
        url: 'https://www.trafikverket.se/vara-projekt/projekt-som-stracker-sig-over-flera-lan/norrbotniabanan/nyheter-norrbotniabanan/2025/klart-for-byggstart-norr-om-savar/',
        checkedDate: '2026-12-12',
      },
      {
        title: 'Entreprenad vid Risön i Skellefteå',
        publisher: 'Trafikverket',
        url: 'https://www.trafikverket.se/vara-projekt/projekt-som-stracker-sig-over-flera-lan/norrbotniabanan/nyheter-norrbotniabanan/2026/entreprenor-klar-for-arbeten-med-norrbotniabanan-vid-rison/',
        checkedDate: '2026-12-12',
      },
      {
        title: 'Malmbanan mellan Boden och Gällivare',
        publisher: 'Trafikverket',
        url: 'https://www.trafikverket.se/vara-projekt/projekt-i-norrbottens-lan/malmbanan-boden--gallivare-kontaktlednings--och-hjalpkraftsupprustning/',
        checkedDate: '2026-12-12',
      },
    ],
  },
  {
    slug: 'boende-karnkraftverk-revision-projekt',
    title: {
      sv: 'Boende vid kärnkraftverk: planera för revision och projekt',
      en: 'Accommodation near nuclear power plants: planning for outages and projects',
      pl: 'Zakwaterowanie przy elektrowniach jądrowych: planowanie na czas remontów i projektów',
    },
    description: {
      sv: 'Ska ni skicka personal till ett kärnkraftverk? Så planerar ni boendet inför revision och projekt vid OKG och Clab i Oskarshamn. Företagsboende från tre månader.',
      en: 'Sending staff to a nuclear power plant? How to plan accommodation for outages and projects at OKG and Clab in Oskarshamn. Stays from three months.',
      pl: 'Wysyłacie pracowników do elektrowni jądrowej? Jak zaplanować zakwaterowanie na czas remontów i projektów w OKG i Clab w Oskarshamn. Pobyty od trzech miesięcy.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-11-12',
    category: 'Guide',
    tags: ['kärnkraft', 'revision', 'OKG', 'Oskarshamn', 'Norrsundet', 'personalboende', 'projektboende'],
    readingTime: 5,
    audience: 'foretag',
    keyTakeaways: [
      'En revision har fast startdatum: OKG inledde revisionen på Oskarshamn 3 den 19 mars 2026 med omkring 2 000 arbetsordrar.',
      'Sätt inflyttningen efter dagen för inpassering och utbildning, inte efter första arbetspasset. Tillträdet hanteras av anläggningen och arbetsgivaren.',
      'StayOnSite har publicerade bostäder i Oskarshamns kommun och hyr ut möblerade företagsboenden från tre månader.',
      'Blykallas planerade reaktorpark i Norrsundet är i samrådsskede och har inga tillstånd att bygga; det finns inget byggprojekt att bemanna i dag.',
    ],
    faq: [
      {
        q: 'När ska vi boka boende inför en revision?',
        a: 'När ni har era datum från beställaren, även om den sista bemanningen inte är klar. Ange ett spann för antalet personer och vilka veckor som är bekräftade.',
      },
      {
        q: 'Ordnar ni tillträde till kärnkraftverket?',
        a: 'Nej. Tillstånd, tillträdeshandlingar, kontroller och utbildningar hanteras enligt anläggningens och arbetsgivarens rutiner. StayOnSite ordnar boendet.',
      },
      {
        q: 'Var bor man vid arbete på OKG eller Clab?',
        a: 'Oftast i Figeholm eller Oskarshamns tätort. Figeholm ligger närmare Simpevarp, medan Oskarshamn har fler bostäder och mer service. Jämför restiden från den konkreta bostaden vid lagets skifttider.',
      },
      {
        q: 'Hur länge kan vi hyra?',
        a: 'Vi hyr ut från tre månader och uppåt. Ange bekräftade datum och den period som kan tillkomma, så går vi igenom villkoren för förlängning innan ni bokar.',
      },
    ],
    sources: [
      {
        title: 'Bostad och fritid',
        publisher: 'OKG',
        url: 'https://okg.se/arbeta-pa-okg/for-dig-som-ska-arbeta-pa-okg/bostad-och-fritid/',
        checkedDate: '2026-11-12',
      },
      {
        title: 'Revision 2026 – en viktig pusselbit för framtidens drift',
        publisher: 'OKG',
        url: 'https://www.mynewsdesk.com/se/okg/news/revision-2026-en-viktig-pusselbit-foer-framtidens-drift-507304',
        checkedDate: '2026-11-12',
      },
      {
        title: 'För dig som ska arbeta på OKG',
        publisher: 'OKG',
        url: 'https://okg.se/arbeta-pa-okg/for-dig-som-ska-arbeta-pa-okg/',
        checkedDate: '2026-11-12',
      },
      {
        title: 'Inkapslingsanläggning',
        publisher: 'SKB',
        url: 'https://skb.se/projekt-for-framtiden/inkapslingsanlaggning/',
        checkedDate: '2026-11-12',
      },
      {
        title: 'Ny kärnkraft – samråd',
        publisher: 'Länsstyrelsen Gävleborg',
        url: 'https://www.lansstyrelsen.se/gavleborg/samhalle/ny-karnkraft.html',
        checkedDate: '2026-11-12',
      },
    ],
  },
  {
    slug: 'boende-datacenter-gavle-sandviken',
    title: {
      sv: 'Boende vid datacenterbyggen i Gävle och Sandviken',
      en: 'Accommodation for data centre projects in Gävle and Sandviken',
      pl: 'Zakwaterowanie przy budowie centrów danych w Gävle i Sandviken',
    },
    description: {
      sv: 'Jämför boende i Gävle, Valbo och Sandviken för arbete vid Ersbo, Stackbo och Tuna. Möblerade bostäder för arbetslag från tre månader.',
      en: 'Crew accommodation for the data centre sites at Ersbo, Stackbo and Tuna. Compare Gävle, Valbo and Sandviken by site and project phase. Stays from three months.',
      pl: 'Zakwaterowanie ekip przy budowie centrów danych w Ersbo, Stackbo i Tuna. Porównaj Gävle, Valbo i Sandviken według obiektu i etapu. Pobyty od trzech miesięcy.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-11-12',
    updatedDate: '2026-12-12',
    category: 'Lokal guide',
    tags: ['datacenter', 'Gävle', 'Sandviken', 'Valbo', 'personalboende', 'montörboende'],
    readingTime: 4,
    audience: 'foretag',
    keyTakeaways: [
      'Enligt Gävle kommun ligger Microsofts mark i Ersbo i Gävle, Tuna i Sandviken och Stackbo i Valbo, och tre byggen av datacenterhallar pågår.',
      'Utgå från vilken anläggning laget arbetar vid. Valbo ligger mellan Gävle och Sandviken och kan fungera när uppdraget gäller mer än en plats.',
      'Dela upp boendebehovet per etapp: kärnlag, toppar och korta specialistinsatser.',
      'StayOnSite hyr ut möblerade företagsboenden för perioder från tre månader.',
    ],
    faq: [
      {
        q: 'Var ligger datacenterbyggena i Gävle och Sandviken?',
        a: 'Enligt Gävle kommun ligger Microsofts mark i Ersbo i Gävle, Tuna i Sandviken och Stackbo i Valbo. Kommunen uppger att tre byggen av datacenterhallar pågår i Gävle och Sandviken.',
      },
      {
        q: 'Ska vi bo i Gävle, Valbo eller Sandviken?',
        a: 'Det beror på vilken anläggning laget arbetar vid. Jämför restiden från den konkreta bostaden till rätt infart vid lagets arbetstider. Valbo ligger mellan städerna och kan passa när uppdraget gäller flera platser.',
      },
      {
        q: 'Kan vi ändra antalet personer under projektet?',
        a: 'Berätta redan i förfrågan hur bemanningen ser ut per etapp och vad som är bekräftat. Då kan vi föreslå en bostad för kärnlaget och gå igenom hur toppar och förlängning hanteras innan ni bokar.',
      },
      {
        q: 'Hur länge behöver vi hyra?',
        a: 'Vi hyr ut från tre månader och uppåt. Tillgängligheten varierar, så kontakta oss för att stämma av era datum.',
      },
    ],
    sources: [
      {
        title: 'Etablering av datacenter i Gävle-Sandviken',
        publisher: 'Gävle kommun',
        url: 'https://www.gavle.se/kommun-och-politik/samarbeten-projekt-och-arbetssatt/etablering-av-datacenter/',
        checkedDate: '2026-11-12',
      },
      {
        title: 'Hur Microsoft adresserar digital suveränitet i Sverige',
        publisher: 'Microsoft',
        url: 'https://news.microsoft.com/source/emea/2026/10/hur-microsoft-adresserar-digital-suveranitet-i-sverige/?lang=sv',
        checkedDate: '2026-11-12',
      },
    ],
  },
  {
    slug: 'boende-figeholm-okg-clab',
    title: {
      sv: 'Boende i Figeholm för arbete på OKG och Clab',
      en: 'Accommodation in Figeholm for work at OKG and Clab',
      pl: 'Zakwaterowanie w Figeholm przy pracy w OKG i Clab',
    },
    description: {
      sv: 'Söker ni boende i Figeholm nära OKG och Clab i Simpevarp? Jämför Figeholm och Oskarshamn för skiftlag och revisionsteam. Företagsboende från tre månader.',
      en: 'Looking for accommodation in Figeholm near OKG and Clab in Simpevarp? Compare Figeholm and Oskarshamn for shift and outage teams. Stays from three months.',
      pl: 'Szukasz noclegów w Figeholm blisko OKG i Clab w Simpevarp? Porównaj Figeholm i Oskarshamn dla ekip zmianowych. Pobyty od trzech miesięcy.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-11-07',
    updatedDate: '2026-11-12',
    category: 'Lokal guide',
    tags: ['Figeholm', 'Oskarshamn', 'OKG', 'Clab', 'personalboende', 'montörboende'],
    readingTime: 5,
    audience: 'foretag',
    keyTakeaways: [
      'Figeholm ligger knappt två mil norr om Oskarshamns stad och enligt kommunen bara några kilometer från OKG.',
      'Utgå från infarten eller mötesplatsen i Simpevarp och lagets skifttider när ni jämför Figeholm med Oskarshamn.',
      'SKB planerar en inkapslingsanläggning intill Clab; byggstarten är inte fastställd och boendebehovet utgår från er egen bekräftade tidplan.',
      'StayOnSite hyr ut möblerade företagsboenden i Oskarshamns kommun för perioder från tre månader.',
    ],
    faq: [
      {
        q: 'Finns det företagsboende i Figeholm?',
        a: 'Ja. StayOnSite ordnar möblerade hus och lägenheter för arbetslag i Figeholm och resten av Oskarshamns kommun. Utbudet varierar, så kontakta oss för att stämma av tillgänglighet för era datum.',
      },
      {
        q: 'Är Figeholm eller Oskarshamn bäst för arbete på OKG?',
        a: 'Figeholm ger ofta kortare resväg till Simpevarp, medan Oskarshamn har fler bostäder och mer service. Jämför restiden från den konkreta bostaden vid lagets skifttider.',
      },
      {
        q: 'Hur länge kan vi hyra?',
        a: 'Vi hyr ut från tre månader och uppåt. Ange bekräftade datum och den period som kan tillkomma, så går vi igenom villkoren för förlängning innan ni bokar.',
      },
      {
        q: 'Ordnar ni tillträde till OKG eller Clab?',
        a: 'Nej. Tillträdeshandlingar, kontroller och utbildningar hanteras enligt anläggningens och arbetsgivarens rutiner. StayOnSite hjälper till med boendet.',
      },
    ],
    sources: [
      {
        title: 'Bostad och fritid',
        publisher: 'OKG',
        url: 'https://okg.se/arbeta-pa-okg/for-dig-som-ska-arbeta-pa-okg/bostad-och-fritid/',
        checkedDate: '2026-11-12',
      },
      {
        title: 'Planlagd mark för bostäder med havsutsikt i Figeholm',
        publisher: 'Oskarshamns kommun',
        url: 'https://www.oskarshamn.se/bygga-bo-miljo/samhallsplanering-kart--och-mattjanster/mark-och-exploatering/planlagd-mark-for-bostader-med-havsutsikt-i-figeholm/',
        checkedDate: '2026-11-07',
      },
      {
        title: 'För dig som ska arbeta på OKG',
        publisher: 'OKG',
        url: 'https://okg.se/arbeta-pa-okg/for-dig-som-ska-arbeta-pa-okg/',
        checkedDate: '2026-11-07',
      },
      {
        title: 'Inkapslingsanläggning',
        publisher: 'SKB',
        url: 'https://skb.se/projekt-for-framtiden/inkapslingsanlaggning/',
        checkedDate: '2026-11-07',
      },
    ],
  },
  {
    slug: 'boende-norrsundet-foretag',
    title: {
      sv: 'Boende i Norrsundet för företag och arbetslag',
      en: 'Accommodation in Norrsundet for companies and project teams',
      pl: 'Zakwaterowanie w Norrsundet dla firm i ekip projektowych',
    },
    description: {
      sv: 'Söker ni boende i Norrsundet utanför Gävle? StayOnSite hjälper företag med personalboende från tre månader. Kontakta oss för aktuell tillgänglighet.',
      en: 'Looking for company accommodation in Norrsundet near Gävle? Contact StayOnSite about availability for stays of at least three months.',
      pl: 'Szukasz zakwaterowania dla firmy w Norrsundet koło Gävle? Skontaktuj się ze StayOnSite w sprawie dostępności pobytów od trzech miesięcy.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-11-04',
    category: 'Lokal guide',
    tags: ['Norrsundet', 'Gävle', 'företagsboende', 'personalboende', 'projektboende'],
    readingTime: 4,
    audience: 'foretag',
    keyTakeaways: [
      'StayOnSite har boende registrerat i Norrsundet. Möjlig inflyttning är registrerad från januari 2027; aktuell tillgänglighet bekräftas vid förfrågan.',
      'Våra företagsboenden hyrs ut för perioder från tre månader. Antal platser, standard och pris stäms av för det aktuella boendet.',
      'Utgå från den faktiska arbetsplatsen och jämför Norrsundet med närliggande orter utifrån skift, transport och parkering.',
    ],
    faq: [
      {
        q: 'Finns det företagsboende i Norrsundet?',
        a: 'Ja. StayOnSite har boende registrerat i Norrsundet med möjlig inflyttning från januari 2027. Kontakta oss för att kontrollera tillgänglighet och villkor för era datum.',
      },
      {
        q: 'Hur länge behöver vi hyra?',
        a: 'StayOnSite erbjuder företagsboende från tre månader och uppåt. Berätta hur lång period ni behöver och om ni vill kunna förlänga.',
      },
      {
        q: 'Vad kostar personalboende i Norrsundet?',
        a: 'Priset beror bland annat på boendet, antal personer, hyresperiod och vad som ingår. Skicka era behov till oss så kan vi återkomma med ett förslag utifrån tillgängligheten.',
      },
      {
        q: 'Kan ni hjälpa oss att hitta boende nära Norrsundet om det inte finns plats på orten?',
        a: 'Ja, vi kan undersöka alternativ i området. Ange arbetsplatsens adress och era skifttider så att vi kan jämföra boendets läge och resväg.',
      },
    ],
    sources: [
      {
        title: 'Norrsundet',
        publisher: 'Gavlegårdarna',
        url: 'https://www.gavlegardarna.se/hyr-bostad/vara-omraden/norrsundet/',
        checkedDate: '2026-11-04',
      },
      {
        title: 'Om Norrsundets hamn',
        publisher: 'Norrsundets Hamn',
        url: 'https://norrsundetshamn.com/',
        checkedDate: '2026-11-04',
      },
      {
        title: 'Ny kärnkraft – samråd',
        publisher: 'Länsstyrelsen Gävleborg',
        url: 'https://www.lansstyrelsen.se/gavleborg/samhalle/ny-karnkraft.html',
        checkedDate: '2026-11-04',
      },
    ],
  },
  {
    slug: 'checklista-personalboende-boendebrief',
    title: {
      sv: 'Checklista för personalboende: fri boendebrief och PDF-mall',
      en: 'Worker accommodation checklist: free housing brief and PDF template',
      pl: 'Lista kontrolna zakwaterowania pracowników: bezpłatny formularz PDF',
    },
    description: {
      sv: 'Fri, ifyllbar PDF-mall för projektledare. Samla arbetslagets boendekrav och skicka briefen till StayOnSite för hjälp med personalboende. Ingen registrering behövs.',
      en: 'Free fillable PDF for project managers. Record your team’s housing needs and send the brief to StayOnSite for help with accommodation. No registration required.',
      pl: 'Bezpłatny formularz PDF dla kierowników projektów. Zbierz wymagania zespołu i wyślij je do StayOnSite, aby uzyskać pomoc w zakwaterowaniu. Bez rejestracji.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-10-13',
    category: 'Praktisk guide',
    tags: ['personalboende', 'projektboende', 'checklista', 'boendebrief', 'projektledare'],
    readingTime: 5,
    audience: 'foretag',
    keyTakeaways: [
      'Ladda ned en fri, ifyllbar PDF med boendebrief, projektfaser och kontroller inför bokning och inflyttning.',
      'Jämför offerter för samma antal personer, period och inkluderad service.',
      'Ange arbetsplatsens adress, skifttider, rumsfördelning och parkeringsbehov redan i första förfrågan.',
      'Fyll i briefen och skicka den till StayOnSite, så hjälper vi er att hitta boende. Ingen registrering behövs.',
    ],
    faq: [
      {
        q: 'Hur skickar vi boendebriefen till StayOnSite?',
        a: 'Fyll i PDF-mallen och mejla den till kajsa@stayonsite.se, så hjälper vi er att hitta boende för arbetslaget. Mallen är gratis och kräver ingen registrering.',
      },
      {
        q: 'Kan PDF-mallen fyllas i digitalt?',
        a: 'Ja. Ladda ned filen och öppna den i en PDF-läsare som stöder formulär. Spara en egen kopia när ni har fyllt i den. Den går också att skriva ut.',
      },
      {
        q: 'Vad gör vi om slutdatum eller bemanning inte är bestämt?',
        a: 'Ange det ni vet, markera det som är preliminärt och bestäm datum för nästa avstämning. Vi går igenom villkoren för ändringar med er innan ni bokar.',
      },
    ],
  },
  {
    slug: 'personalboende-okg-oskarshamn-guide',
    title: {
      sv: 'Personalboende vid OKG i Oskarshamn inför 2027',
      en: 'Worker accommodation near OKG in Oskarshamn: contractor guide',
      pl: 'Zakwaterowanie przy OKG w Oskarshamn: poradnik dla wykonawców',
    },
    description: {
      sv: 'Planera boende för arbete vid OKG 2027. Jämför Oskarshamn och Figeholm, räkna på överlappande skift och se vilka datum ni behöver bekräfta.',
      en: 'Plan accommodation near OKG and in Oskarshamn around shifts, travel, parking and access requirements. A practical contractor checklist.',
      pl: 'Zaplanuj noclegi przy OKG i w Oskarshamn pod kątem zmian, dojazdu, parkingu i wymogów dostępu. Praktyczna lista kontrolna.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-09-06',
    updatedDate: '2026-12-12',
    category: 'Lokal guide',
    tags: ['Oskarshamn', 'OKG', 'personalboende', 'montörboende', 'kärnkraft'],
    readingTime: 7,
    audience: 'foretag',
    keyTakeaways: [
      'Utgå från arbetsplatsen i Simpevarp och lagets skifttider när ni jämför Oskarshamn, Figeholm och andra boendelägen.',
      'OKG:s tillträdeshandlingar, kontroller och utbildningar är ett separat ansvar från själva boendet.',
      'OKG uppgav att revisionen 2026 omfattade omkring 2 000 arbetsordrar; siffran beskriver 2026 och är inte en prognos för kommande revisioner.',
      'Begär alltid exakt adress, parkeringsvillkor och en fullständig lista över vad som ingår innan boendet bokas.',
    ],
    faq: [
      {
        q: 'Är boende i Figeholm alltid bäst för den som arbetar på OKG?',
        a: 'Inte alltid. Figeholm kan ge ett läge närmare Simpevarp, men standard, kapacitet, parkering och tillgänglighet måste vägas mot alternativ i Oskarshamn.',
      },
      {
        q: 'Kan StayOnSite ordna inpassering till OKG?',
        a: 'Nej. Tillträdeshandlingar, kontroller och utbildningar hanteras enligt OKG:s och arbetsgivarens rutiner. StayOnSite hjälper till med boendet.',
      },
      {
        q: 'Hur tidigt bör ett revisionsteam boka boende?',
        a: 'Börja så snart bemanning och ungefärliga datum är kända. Koncentrerad efterfrågan gör att större team ofta behöver kombineras över flera bostäder.',
      },
    ],
    sources: [
      {
        title: 'Oskarshamn 3 (O3) åter i drift',
        publisher: 'OKG',
        url: 'https://www.mynewsdesk.com/se/okg/pressreleases/oskarshamn-3-o3-aater-i-drift-3457278',
        checkedDate: '2026-12-12',
      },
      {
        title: 'Bostad och fritid',
        publisher: 'OKG',
        url: 'https://okg.se/arbeta-pa-okg/for-dig-som-ska-arbeta-pa-okg/bostad-och-fritid/',
        checkedDate: '2026-11-12',
      },
      {
        title: 'Revision 2026 – en viktig pusselbit för framtidens drift',
        publisher: 'OKG AB',
        url: 'https://www.mynewsdesk.com/se/okg/news/revision-2026-en-viktig-pusselbit-foer-framtidens-drift-507304',
        checkedDate: '2026-09-06',
      },
      {
        title: 'För dig som ska arbeta på OKG',
        publisher: 'OKG',
        url: 'https://okg.se/arbeta-pa-okg/for-dig-som-ska-arbeta-pa-okg/',
        checkedDate: '2026-09-06',
      },
      {
        title: 'Vårt näringslivs historia och framtid',
        publisher: 'Oskarshamns kommun',
        url: 'https://www.oskarshamn.se/tillvaxt-och-naringsliv/vart-naringslivs-historia-och-framtid/',
        checkedDate: '2026-09-06',
      },
    ],
  },
  {
    slug: 'personalboende-dalarna-falun-borlange-ludvika',
    title: {
      sv: 'Personalboende i Dalarna: Falun, Borlänge och Ludvika',
      en: 'Worker accommodation in Dalarna: Falun, Borlänge and Ludvika',
      pl: 'Zakwaterowanie pracownicze w Dalarna: Falun, Borlänge i Ludvika',
    },
    description: {
      sv: 'Guide till personalboende i Dalarna för projekt i Falun, Borlänge, Ludvika och övriga länet. Välj ort utifrån arbetsplats, skift och aktuell tidplan.',
      en: 'A guide to worker accommodation in Dalarna for projects in Falun, Borlänge, Ludvika and across the county.',
      pl: 'Poradnik dotyczący zakwaterowania pracowniczego w Dalarna dla projektów w Falun, Borlänge, Ludvika i całym regionie.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-09-06',
    updatedDate: '2026-10-27',
    category: 'Lokal guide',
    tags: ['Dalarna', 'Falun', 'Borlänge', 'Ludvika', 'personalboende'],
    readingTime: 8,
    audience: 'foretag',
    keyTakeaways: [
      'Dalarna är en flerkärnig arbetsmarknad; välj boendebas efter arbetsplatsen i stället för att behandla hela länet som en pendlingszon.',
      'Falun–Borlänge, Ludvika–Smedjebacken, Avesta–Hedemora och Mora behöver bedömas som separata sökområden.',
      'Trafikverkets arbeten på bland annat E16, väg 70 och sträckor kring Ludvika gör skifttider och aktuell trafikplan viktiga i boendebeslutet.',
      'Kontrollera alltid senaste projekttidplan; byggstarten för etapp 3 på E16/väg 70 flyttades exempelvis till våren 2027 efter överprövning.',
    ],
    faq: [
      {
        q: 'Är Falun eller Borlänge bäst som gemensam bas?',
        a: 'Det beror på arbetsplatsen och skifttiderna. För projekt längs stråket kan båda fungera, men adress, trafikläge och parkering behöver jämföras före bokning.',
      },
      {
        q: 'Kan ett team bo i Falun och arbeta i Ludvika?',
        a: 'Det är möjligt, men daglig restid kan bli onödigt stor. För längre projekt bör Ludvika och Smedjebacken alltid ingå i jämförelsen.',
      },
      {
        q: 'När bör personalboende i Dalarna bokas?',
        a: 'Börja när den första bemanningsplanen finns, men bind exakta datum först när projektägare och entreprenör har bekräftat tidplanen och avtalet hanterar eventuella förskjutningar.',
      },
    ],
    sources: [
      {
        title: 'Fastställd länsplan 2022–2033',
        publisher: 'Region Dalarna',
        url: 'https://www.regiondalarna.se/globalassets/bilder/faststalld-lansplan-2022-2033-rf-221003-002.pdf',
        checkedDate: '2026-09-06',
      },
      {
        title: 'Sårbarhetsanalys – Dalarnas näringsliv och arbetsmarknad',
        publisher: 'Region Dalarna',
        url: 'https://samhallsanalys.regiondalarna.se/sarbarhetsanalys',
        checkedDate: '2026-09-06',
      },
      {
        title: 'Historisk satsning på Dalarnas väg',
        publisher: 'Trafikverket',
        url: 'https://www.trafikverket.se/om-oss/nyheter/lansnyheter/dalarna/2026/historisk-satsning-pa-dalarnas-vag/',
        checkedDate: '2026-09-06',
      },
      {
        title: 'Falun–Borlänge, kapacitets- och säkerhetshöjande åtgärder på järnvägen',
        publisher: 'Trafikverket',
        url: 'https://www.trafikverket.se/vara-projekt/projekt-i-dalarnas-lan/falun-borlange-kapacitets--och-sakerhetshojande-atgarder-pa-jarnvagen/',
        checkedDate: '2026-09-06',
      },
      {
        title: 'E16/väg 70: tilldelning av entreprenör överprövad',
        publisher: 'Trafikverket',
        url: 'https://www.trafikverket.se/vara-projekt/projekt-i-dalarnas-lan/e16vag-70-borlangedjuras-motesfri-vag/nyheter-for-e16vag-70-borlangedjuras-motesfri-vag/2026/tilldelning-av-entreprenor-overprovad/',
        checkedDate: '2026-09-06',
      },
    ],
  },
  {
    slug: 'personalboende-guide-2026',
    title: {
      sv: 'Personalboende 2026: Komplett guide för byggföretag',
      en: 'Worker Accommodation 2026: Complete Guide for Construction Companies',
      pl: 'Zakwaterowanie pracownicze 2026: Kompletny przewodnik'
    },
    description: {
      sv: 'Allt du behöver veta om personalboende i Sverige 2026. Kostnader, lagar, städer och hur du hittar rätt boendelösning för ditt byggteam.',
      en: 'Everything you need to know about worker accommodation in Sweden 2026. Costs, regulations, cities and how to find the right housing solution.',
      pl: 'Wszystko o zakwaterowaniu pracowniczym w Szwecji 2026. Koszty, przepisy i rozwiązania.'
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-02-07',
    category: 'Guide',
    tags: ['personalboende', 'byggbolag', 'företagsboende'],
    readingTime: 8,
    audience: 'foretag',
    keyTakeaways: [
      'Personalboende kostar ca 200–550 kr per person och natt (från 5 900 kr per person och månad) mot hotellets 900–1 800 kr — ett team på 10 sparar 60–75 procent.',
      'Boverket: Sverige behöver bygga ca 67 000 bostäder per år till 2030, men 2025 påbörjades bara ca 30 000 — ett gap på 35 000 bostäder per år.',
      'Arbetsmiljöverkets föreskrifter AFS 2020:1 kräver att arbetsgivarens tillfälliga boende har enskilda sovplatser, kök, hygienutrymmen och brandskydd.',
      'Privatuthyrningslag (2026:772) gäller för nya privatuthyrningsavtal från 1 juli 2026; äldre avtal följer övergångsregler och blockhyra regleras i hyreslagen.',
      'Snittpriset på svenska hotellrum steg 8,3 procent under 2025 (SCB), och byggbranschen behöver rekrytera 50 000 nya medarbetare till 2030 (Byggföretagen).',
    ],
  },
  {
    slug: 'privatuthyrningslagen-reform-2026',
    title: {
      sv: 'Privatuthyrningslagen 2026: Det här gäller från 1 juli',
      en: 'Swedish Private Rental Act 2026: Rules from 1 July',
      pl: 'Ustawa o wynajmie prywatnym 2026: zasady od 1 lipca'
    },
    description: {
      sv: 'Ny privatuthyrningslag gäller från 1 juli 2026. Läs om tvåbostadsgränsen, friare hyressättning, gamla avtal och schablonavdraget på 40 000 kr.',
      en: 'A new Swedish Private Rental Act applies from 1 July 2026. Learn about the two-home threshold, rent rules, old contracts and the SEK 40,000 deduction.',
      pl: 'Nowa szwedzka ustawa obowiązuje od 1 lipca 2026 r. Wyjaśniamy limit dwóch lokali, czynsz, stare umowy i odliczenie 40 000 SEK.'
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-02-07',
    updatedDate: '2026-09-06',
    category: 'Lagstiftning',
    tags: ['privatuthyrningslagen', 'blockhyra', 'husägare', 'skatt'],
    readingTime: 8,
    audience: 'husagare',
    keyTakeaways: [
      'Privatuthyrningslag (2026:772) gäller för nya avtal från 1 juli 2026; äldre avtal fortsätter att följa den upphävda lagen (2012:978).',
      'Lagen gäller inte om hyresvärden regelmässigt hyr ut fler än två fristående lägenheter; bedömningen gäller verksamheten över tid.',
      'Parterna får som utgångspunkt avtala om inflyttningshyran, men hyresgästen kan få en väsentligt för hög hyra prövad av hyresnämnden.',
      'Skattereglerna ändrades inte av reformen: Skatteverket anger fortfarande ett schablonavdrag på högst 40 000 kr per bostad och år.',
      'Riksdagen antog proposition 2025/26:187 den 20 maj 2026 och den nya lagen trädde i kraft den 1 juli 2026.',
    ],
    faq: [
      {
        q: 'När träder de nya reglerna i kraft?',
        a: 'Privatuthyrningslag (2026:772) trädde i kraft den 1 juli 2026. Den gäller för avtal som ingås från och med det datumet.',
      },
      {
        q: 'Gäller den nya lagen för ett äldre hyresavtal?',
        a: 'Nej. Avtal som ingicks enligt den äldre lagen fortsätter att omfattas av den, även efter den 1 juli 2026.',
      },
      {
        q: 'Kan jag hyra ut två bostäder?',
        a: 'Ja, lagen kan omfatta uthyrning av högst två fristående lägenheter. Vid regelmässig uthyrning av fler än två gäller normalt hyreslagen för upplåtelserna.',
      },
      {
        q: 'Är hyran helt fri?',
        a: 'Parterna får som utgångspunkt avtala om inflyttningshyran. Hyresgästen kan dock ansöka hos hyresnämnden om sänkning om hyran är väsentligt högre än för liknande eller lika efterfrågade privatuthyrda bostäder.',
      },
      {
        q: 'Höjdes schablonavdraget till 50 000 kr?',
        a: 'Nej. Skatteverket anger för 2026 ett schablonavdrag på högst 40 000 kr per bostad och år. Reformen av privatuthyrningslagen ändrade hyresreglerna, inte schablonavdraget.',
      },
      {
        q: 'Gäller privatuthyrningslagen för en hyresrätt?',
        a: 'Nej. Den nya privatuthyrningslagen gäller inte när hyresvärden själv innehar bostaden med hyresrätt. Då gäller i stället reglerna i 12 kap. jordabalken.',
      },
    ],
    sources: [
      {
        title: 'Privatuthyrningslag (2026:772)',
        publisher: 'Svensk författningssamling',
        url: 'https://svenskforfattningssamling.se/doc/2026772.html',
        checkedDate: '2026-09-06',
      },
      {
        title: 'Proposition 2025/26:187 – En mer flexibel hyresmarknad',
        publisher: 'Sveriges riksdag',
        url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/proposition/en-mer-flexibel-hyresmarknad_hd03187/',
        checkedDate: '2026-09-06',
      },
      {
        title: 'Riksdagsskrivelse 2025/26:272',
        publisher: 'Sveriges riksdag',
        url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/riksdagsskrivelse/riksdagsskrivelse-202526272_hd0k272/',
        checkedDate: '2026-09-06',
      },
      {
        title: 'Hyra ut privatbostad – bostadsrätt, småhus och hyresrätt',
        publisher: 'Skatteverket',
        url: 'https://www.skatteverket.se/privat/skatter/arbeteochinkomst/inkomster/hyrautbostadbilochsaker/hyrautprivatbostad.106.1c68351d170ce554527ef5.html',
        checkedDate: '2026-09-06',
      },
    ],
  },
  {
    slug: 'gron-omstallning-norr-boende',
    title: {
      sv: 'Grön omställning i norra Sverige: Boendebehov 2026\u20132030',
      en: 'Green Transition in Northern Sweden: Housing Needs 2026\u20132030',
      pl: 'Zielona transformacja w p\u00f3\u0142nocnej Szwecji: Potrzeby mieszkaniowe 2026\u20132030'
    },
    description: {
      sv: 'H2 Green Steel, LKAB, datacenter och batteriindustrin driver enorm efterfrågan på personalboende i Norrbotten och Västerbotten.',
      en: 'H2 Green Steel, LKAB, data centers and the battery industry drive enormous demand for worker accommodation in northern Sweden.',
      pl: 'H2 Green Steel, LKAB, centra danych i przemysł bateryjny napędzają popyt na zakwaterowanie w północnej Szwecji.'
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-02-07',
    category: 'Marknad',
    tags: ['norrbotten', 'grön omställning', 'batteriindustri', 'datacenter', 'luleå', 'boden'],
    readingTime: 7,
    audience: 'bada',
    keyTakeaways: [
      'Norra Sverige har över 1 100 miljarder kr i planerade investeringar till 2040 och behöver 100 000+ nya invånare samt 40 000–50 000 nya industrijobb.',
      'H2 Green Steel i Boden beräknas vara i full drift 2026–2027 med ca 1 500 permanenta jobb; upp till 3 000 byggarbetare har varit aktiva samtidigt under byggfasen.',
      'LKAB:s omställning till fossilfri produktion kräver ca 700 miljarder kr i investeringar till 2045 och 10 000 nya medarbetare i Malmfälten 2025–2040.',
      'Skellefteås bostadskö överstiger 10 000 personer och bostadsrättspriserna har stigit över 40 procent sedan 2020.',
      'Microsoft investerar över 30 miljarder kr i ny datacenterkapacitet i Norrbotten; Stordalens Aurora Village i Luleå planerar upp till 2 000 rum för personalboende.',
    ],
  },
  {
    slug: 'infrastruktur-personalboende-karta-2026',
    title: {
      sv: 'Var behövs personalboende 2026? Infrastrukturkartan',
      en: 'Where Is Worker Housing Needed in 2026? Sweden\'s Biggest Infrastructure Projects',
      pl: 'Gdzie potrzebne zakwaterowanie w 2026? Największe projekty infrastrukturalne Szwecji'
    },
    description: {
      sv: 'Vi kartlägger de största pågående infrastrukturprojekten i Sverige och analyserar var behovet av personalboende är störst under 2026.',
      en: 'We map Sweden\'s largest ongoing infrastructure projects and analyze where the demand for worker accommodation is highest in 2026.',
      pl: 'Mapujemy największe projekty infrastrukturalne w Szwecji i analizujemy zapotrzebowanie na zakwaterowanie pracownicze w 2026.'
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-02-10',
    category: 'Analys',
    tags: ['infrastruktur', 'personalboende', 'ostlänken', 'norrbotniabanan', 'byggprojekt'],
    readingTime: 8,
    audience: 'bada',
    keyTakeaways: [
      'Trafikverkets nationella plan 2022–2033 omfattar över 900 miljarder kr i vägar och järnvägar; anläggningsinvesteringarna ökade 12 procent under 2025.',
      'Ostlänken (Järna–Linköping) sysselsätter 2 000–3 000 byggnadsarbetare 2024–2035 och pressar bostadsmarknaden i Norrköping, Linköping och Nyköping.',
      'Norrbotniabanan kräver 1 000–1 500 arbetare 2024–2030+ och klassas tillsammans med H2 Green Steel och LKAB som projekt med mycket högt boendebehov.',
      'Boden har ca 28 000 invånare — H2 Green Steels etablering med 1 500+ arbetare fram till 2028 innebär en massiv ökning av boendebehovet.',
      'Västlänken i Göteborg sysselsätter 1 500–2 000 arbetare till 2029 och E4 Förbifart Stockholm 1 000–1 500 till 2030.',
    ],
  },
  {
    slug: 'forsakring-ansvar-personalboende-guide-2026',
    title: {
      sv: 'Försäkring och ansvar vid personalboende – vad gäller?',
      en: 'Insurance and liability for worker accommodation – what applies?',
      pl: 'Ubezpieczenie i odpowiedzialność za zakwaterowanie pracowników – co obowiązuje?',
    },
    description: {
      sv: 'Guide om försäkringar, ansvarsförsäkring och skydd vid uthyrning av personalboende till byggföretag och montörer i Sverige.',
      en: 'Guide on insurance, liability coverage and protection when renting accommodation to construction companies and contractors.',
      pl: 'Przewodnik po ubezpieczeniach, odpowiedzialności i ochronie przy wynajmie zakwaterowania dla firm budowlanych.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-02-11',
    category: 'Guide',
    tags: ['försäkring', 'ansvar', 'uthyrning', 'husägare', 'riskhantering'],
    readingTime: 8,
    audience: 'bada',
    keyTakeaways: [
      'Husägarens hemförsäkring ersätter inte skador eller stölder orsakade av hyresgästen — en uthyrningsförsäkring behövs och kostar oftast 500–1 000 kr per år.',
      'Ansvarsförsäkring för byggföretag kostar 10 000–30 000 kr per år; ett medelstort bolag med ca 10 miljoner i omsättning betalar runt 20 000 kr per år.',
      'Hyresgästen har vårdplikt enligt hyreslagen och ersätter skador genom vårdslöshet; hyresvärden har underhållsplikt och står för normalt slitage.',
      'Hyresvärden måste bevisa att hyresgästen orsakat en skada — besiktningsprotokoll vid in- och utflyttning är det avgörande underlaget.',
      '90 procent av Sveriges arbetstagare omfattas av kollektivavtalade försäkringar; hemförsäkring för hyresrätt ersätter upp till 1,5 miljoner kr vid inbrott och brand.',
    ],
  },
  {
    slug: 'avtalskrav-personalboende-guide-2026',
    title: {
      sv: 'Avtalskrav på personalboende 2026: Guide för företag',
      en: 'Worker Accommodation Contract Requirements 2026: What Applies to Construction Workers?',
      pl: 'Wymagania umowne dotyczące zakwaterowania pracowników 2026: Co obowiązuje?',
    },
    description: {
      sv: 'Kollektivavtal kräver \'tillfredsställande boende\'. Vad betyder det? Guide till avtalskrav, arbetsmiljöregler och vad byggföretag måste erbjuda.',
      en: 'Collective agreements require \'satisfactory accommodation\'. What does that mean? Guide to contract requirements for construction companies.',
      pl: 'Układy zbiorowe wymagają \'odpowiedniego zakwaterowania\'. Co to oznacza? Przewodnik po wymaganiach dla firm budowlanych.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-02-18',
    category: 'Guide',
    tags: ['kollektivavtal', 'arbetsmiljö', 'montörboende', 'avtalskrav', 'byggföretag'],
    readingTime: 7,
    audience: 'foretag',
    keyTakeaways: [
      'Byggavtalet omfattar cirka 100 000 yrkesarbetare och gäller från 1 maj 2025 till 30 april 2027.',
      'Från 1 januari 2026 höjdes det skattefria traktamentsbeloppet från 435 till 450 kronor per dag.',
      'Minimistandard 2026: max 2–4 personer per rum, minst 7 m² per person, dusch/toalett för max 6–8 personer och minst +18 °C inomhus.',
      'Brandskyddskraven innebär brandvarnare i alla sovrum, minst två oberoende utrymningsvägar och handbrandsläckare på varje våningsplan.',
      'Skattefri logi 2026: faktisk kostnad eller schablon 150 kr/natt; traktamente inom Sverige är 300 kr hel dag och 150 kr halv dag.',
    ],
    faq: [
      {
        q: 'Vad säger kollektivavtalen om personalboende?',
        a: 'Byggavtalet och Installationsavtalet kräver att arbetsgivaren tillhandahåller eller bekostar logi av "tillfredsställande beskaffenhet" vid arbete på resande fot. Avtalen saknar detaljerade standardkrav men förutsätter att boendet är hygieniskt och säkert.',
      },
      {
        q: 'Vad innebär "tillfredsställande beskaffenhet" i praktiken?',
        a: 'Domstolspraxis och arbetsmiljöinspektioner har lagt fast miniminivåer: max 2–4 personer per rum med minst 7 m² per person, dusch och toalett för max 6–8 personer, fullt utrustat kök eller pentry, brandskydd, ventilation enligt AFS 2020:1 och minst +18 °C inomhus.',
      },
      {
        q: 'Vad är skattefritt för företag och anställda 2026?',
        a: 'Logi vid tjänsteresa med övernattning är skattefri upp till faktisk kostnad eller schablon 150 kr/natt, och traktamentet är 300 kr för hel dag och 150 kr för halv dag inom Sverige. Vid arbete på samma plats längre än 3 månader kan skattereglerna ändras.',
      },
      {
        q: 'Vad ska man fråga efter vid bokning av personalboende?',
        a: 'Fråga om brandskydd (brandvarnare, släckare, utrymningsplan), antal personer per sovrum och badrum, kök, tvättmaskin och WiFi, skriftligt hyresavtal med uppsägningstid, besiktningsdokumentation samt avstånd till arbetsplats och kollektivtrafik.',
      },
    ],
  },
  {
    slug: 'arbetskraftsinvandring-juni-2026-guide-byggforetag',
    title: {
      sv: 'Arbetskraftsinvandring juni 2026: Nya regler för bygg',
      en: 'New Labor Immigration Rules June 2026 – What Construction Companies Need to Know',
      pl: 'Nowe przepisy dotyczące imigracji zarobkowej czerwiec 2026 – co firmy budowlane muszą wiedzieć',
    },
    description: {
      sv: 'Från 1 juni 2026 skärps reglerna för arbetstillstånd. Byggföretag måste anpassa sig – här är din guide till lönekrav, sanktioner och boendekrav.',
      en: 'From June 1, 2026, work permit rules tighten. Construction companies must adapt – here\'s your guide to salary requirements, sanctions and housing.',
      pl: 'Od 1 czerwca 2026 zaostrzają się zasady pozwoleń na pracę. Firmy budowlane muszą dostosować się – przewodnik po wymaganiach płacowych i mieszkaniowych.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-02-25',
    category: 'Lagstiftning',
    tags: ['arbetskraftsinvandring', 'arbetstillstånd', 'byggbranschen', 'montörboende', 'lönekrav'],
    readingTime: 8,
    audience: 'foretag',
    keyTakeaways: [
      '1 juni 2026 höjs lönekravet för arbetstillstånd från 80 % till 90 % av medianlönen — från 29 680 kr till 33 390 kr per månad.',
      'Sanktionsavgiften vid anställning utan giltigt arbetstillstånd dubbleras: 118 400 kr per person, 236 800 kr vid överträdelser över tre månader.',
      'Arbetstillstånd för vistelser upp till ett år kräver heltäckande sjukförsäkring som gäller i Sverige och täcker vård och hemtransport.',
      'Förlängningsansökningar som lämnas in senast 1 december 2026 prövas enligt de gamla reglerna.',
      'Avgiften gäller även uppdragsgivare i entreprenadkedjan — byggherrar och huvudentreprenörer kan hållas ansvariga för underentreprenörers regelbrott.',
    ],
    faq: [
      {
        q: 'Vad händer 1 juni 2026?',
        a: 'En samlad reform för arbetskraftsinvandring träder i kraft med skärpta grundvillkor för arbetstillstånd: höjt lönekrav till 90 % av medianlönen, obligatorisk sjukförsäkring för vistelser upp till ett år, nya brott mot exploatering och kraftigt höjda sanktionsavgifter.',
      },
      {
        q: 'Vad betyder det höjda lönekravet för byggföretag?',
        a: 'Minimilönen för arbetstillstånd går från 29 680 kr till 33 390 kr per månad, vilket får betydande konsekvenser för arbetsgivare med utländsk arbetskraft nära gränsen. Om kollektivavtalslönen är högre än 90 % av medianlönen måste den högre nivån tillämpas.',
      },
      {
        q: 'Sjukförsäkringskrav för vistelser upp till 1 år — vad gäller?',
        a: 'Den som ansöker om arbetstillstånd och ska vistas i Sverige i högst ett år ska ha, eller ha ansökt om, en heltäckande sjukförsäkring som gäller i Sverige och täcker vård och hemtransport. Liknande krav finns redan för bland annat EU-blåkort, ICT-tillstånd och säsongsarbete.',
      },
      {
        q: 'Vad behöver arbetsgivare göra?',
        a: 'Säkerställa att arbetstagaren tecknat eller ansökt om heltäckande sjukförsäkring före arbetstillståndsansökan, verifiera att den täcker vård och hemtransport, dokumentera försäkringsskyddet och informera utländska arbetstagare om kravet i god tid.',
      },
    ],
  },
  {
    slug: 'datacenter-montorboende-guide-2026',
    title: {
      sv: 'Boende vid datacenterbyggen: planera för team och skift',
      en: 'Data centre construction housing: planning for crews and shifts',
      pl: 'Noclegi przy budowie centrów danych: planowanie ekip i zmian',
    },
    description: {
      sv: 'Planera personalboende vid datacenter i Horndal, Borlänge och Gävle–Sandviken. Guide om bemanning, skift, restid och villkor med verifierade projektkällor.',
      en: 'Plan crew housing at data centre projects in Horndal, Borlänge and Gävle–Sandviken. Staffing, shifts, travel and booking terms with verified project sources.',
      pl: 'Zaplanuj noclegi dla ekip centrów danych w Horndal, Borlänge i Gävle–Sandviken. Liczba osób, zmiany, dojazdy i warunki pobytu ze źródłami projektowymi.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-03-04',
    updatedDate: '2026-10-27',
    category: 'Marknad',
    tags: ['datacenter', 'personalboende', 'montörboende', 'Horndal', 'Borlänge', 'Gävle'],
    readingTime: 5,
    coverImage: {
      src: DATACENTER_IMAGES.site,
      width: DATACENTER_IMAGES.width,
      height: DATACENTER_IMAGES.height,
      alt: {
        sv: datacenterTranslations.sv['datacenter.image.site.alt'],
        en: datacenterTranslations.en['datacenter.image.site.alt'],
        pl: datacenterTranslations.pl['datacenter.image.site.alt'],
      },
      caption: {
        sv: datacenterTranslations.sv['datacenter.image.site.caption'],
        en: datacenterTranslations.en['datacenter.image.site.caption'],
        pl: datacenterTranslations.pl['datacenter.image.site.caption'],
      },
    },
    audience: 'foretag',
    keyTakeaways: [
      'Planera boendet efter entreprenörens bemanning per period. Datacentrets megawatt räcker inte för att beräkna antalet bäddar.',
      'Jämför restid till rätt infart, skift, sovrum och parkering innan boendet bokas.',
      'Kapacitet, förlängning, gästbyten och ändring av antal bostäder behöver bekräftas i offerten.',
    ],
    sources: Object.values(DATACENTER_SOURCES),
  },
  {
    slug: 'regional-bostadsanalys-2026-var-finns-boende-montorer',
    title: {
      sv: 'Regional bostadsanalys 2026: Var finns boende till dina montörer?',
      en: 'Regional Housing Analysis 2026: Where to Find Worker Accommodation',
      pl: 'Regionalna analiza mieszkaniowa 2026: Gdzie znaleźć zakwaterowanie dla pracowników',
    },
    description: {
      sv: 'Boverkets nya statistik visar var det finns överskott och brist på bostäder – och vad det innebär för ditt byggprojekt 2026.',
      en: 'New housing statistics reveal where accommodation is available – and what it means for your construction project.',
      pl: 'Nowe statystyki pokazują, gdzie są mieszkania dostępne – i co to znaczy dla Twojego projektu budowlanego.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-03-11',
    category: 'Analys',
    tags: ['bostadsmarknad', 'regional-analys', 'infrastruktur', 'boverket'],
    readingTime: 7,
    audience: 'foretag',
    keyTakeaways: [
      'Enligt Boverkets bostadsmarknadsenkät 2025 uppger 127 kommuner bostadsbrist medan 48 har överskott — 27 fler överskottskommuner än året innan.',
      'Behovet är 52 300 nya bostäder per år enligt Boverket, men prognosen för 2026 är att endast 35 000 bostäder påbörjas.',
      '41 av överskottskommunerna har färre än 25 000 invånare, med vakansgrader upp till 8 % — bäst möjligheter för korttidsboende åt montörer.',
      '46 av 51 kommuner i Storstockholm, Storgöteborg och Stormalmö bedömer att det råder underskott på bostadsmarknaden.',
      '2026 förväntas 46 % av påbörjade bostäder vara hyresrätter, 34 % bostadsrätter och 19 % småhus.',
    ],
  },
  {
    slug: 'infrastrukturkontrakt-personalboende-checklista-2026',
    title: {
      sv: 'Checklista: Så säkrar du personalboende inför stora infrastrukturkontrakt 2026-2028',
      en: 'Checklist: Securing Worker Accommodation for Major Infrastructure Contracts 2026-2028',
      pl: 'Lista kontrolna: Zapewnienie zakwaterowania dla pracowników przy dużych kontraktach infrastrukturalnych 2026-2028',
    },
    description: {
      sv: 'Ostlänken, Norrbotniabanan och hundratals miljardprojekt startas 2026-2028. Guide för byggföretag som behöver planera personalboende.',
      en: 'Ostlänken, Norrbotniabanan and billions in projects start 2026-2028. Guide for contractors planning worker accommodation.',
      pl: 'Ostlänken, Norrbotniabanan i projekty za miliardy rozpoczynają się 2026-2028. Przewodnik dla firm budowlanych planujących zakwaterowanie.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-03-18',
    category: 'Guide',
    tags: ['infrastruktur', 'personalboende', 'anbudskalkyl', 'trafikverket', 'ostlänken'],
    readingTime: 9,
    audience: 'foretag',
    keyTakeaways: [
      'Norrbotniabanan bygger 27 mil ny järnväg Umeå–Luleå, med större byggstarter Dåva–Skellefteå under 2026 och planerad trafikstart 2032.',
      'I februari 2026 tilldelades Ostlänken-kontrakten för Vagnhärad och Skavsta — totalentreprenader för cirka sex mil järnväg.',
      'Akut bokat boende kostar 30–50 % mer än förbokat: hotell 1 200–1 800 kr/natt jämfört med 600–900 kr/natt för modulboende.',
      'Kostnad per arbetare och månad i Norrland: hotell 39 000–48 000 kr, modulboende 22 000–28 000 kr, privatuthyrning 16 000–24 000 kr.',
      'Exempel Norrköping: 20 arbetare i 6 månader kostar 4,86 mkr på hotell mot 2,22 mkr via privatuthyrning — en besparing på upp till 2,6 mkr.',
    ],
  },
  {
    slug: 'kompetens-rekrytering-byggsektorn-guide-2026',
    title: {
      sv: 'Kompetensbrist möter arbetslöshet: Så matchar du rätt byggkompetens 2026',
      en: 'Skills shortage meets unemployment: How to match construction talent in 2026',
      pl: 'Niedobór kompetencji spotyka bezrobocie: Jak dopasować talenty budowlane w 2026',
    },
    description: {
      sv: '76% av byggföretagen kämpar med rekrytering. Samtidigt finns tusentals lediga bygg arbetare. Lös matchningsproblemet med vår guide.',
      en: '76% of construction firms struggle to recruit. Yet thousands of construction workers are available. Solve the matching problem.',
      pl: '76% firm budowlanych ma problem z rekrutacją. Jednocześnie tysiące pracowników szuka pracy. Rozwiąż problem dopasowania.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-03-18',
    category: 'Guide',
    tags: ['rekrytering', 'kompetensförsörjning', 'arbetskraftsbrist', 'byggarbetsmarknad', 'personalplanering'],
    readingTime: 8,
    audience: 'foretag',
    keyTakeaways: [
      'Vart fjärde rekryteringsförsök i byggsektorn misslyckas och 76 % av Byggföretagens medlemsföretag har svårt att rekrytera (Svenskt Näringslivs enkät 2025/2026).',
      'Arbetslösheten i byggarbetarnas a-kassa var 4,6 % Q4 2025; endast 431 varslades i byggindustrin i februari 2026, en minskning med 68 % på ett år.',
      'Arbetslösheten varierar från 3,8 % i Norrbotten och 3,7 % i Västerbotten till 8,9 % i Skåne — arbetskraften finns i söder, projekten i norr.',
      'Över 3 500 lediga byggjobb fanns hos Arbetsförmedlingen i mars 2026, men byggföretag rekryterar hellre via nätverk och sociala medier.',
      'Byggindustrin sysselsätter cirka 387 000 personer (mars 2026); från 2028 väntas omkring 8 000 pensionsavgångar per år.',
    ],
  },
  {
    slug: 'nya-bolaneregler-april-2026-personalboende-guide',
    title: {
      sv: 'Nya bolånereglerna april 2026: Så påverkar de dig som hyr ut personalboende',
      en: 'New mortgage rules April 2026: How they affect temporary accommodation landlords',
      pl: 'Nowe zasady kredytów hipotecznych kwiecień 2026: Jak wpływają na wynajmujących zakwaterowanie',
    },
    description: {
      sv: 'Från 1 april 2026 gäller nya bolåneregler i Sverige. Här är vad fastighetsägare som hyr ut till byggföretag behöver veta.',
      en: 'New mortgage rules from April 1, 2026. What property owners renting to construction companies need to know.',
      pl: 'Nowe zasady kredytów od 1 kwietnia 2026. Co właściciele wynajmujący firmom budowlanym muszą wiedzieć.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-04-01',
    category: 'Guide',
    tags: ['bolåneregler', 'fastighetsägare', 'investering', 'personalboende'],
    readingTime: 7,
    audience: 'husagare',
    keyTakeaways: [
      'Från 1 april 2026 höjs bolånetaket från 85 till 90 % — kontantinsatsen sänks från 15 till 10 % (riksdagsbeslut 4 mars 2026).',
      'Det skärpta amorteringskravet från 2018 (extra 1 % vid lån över 4,5 gånger årsinkomsten) slopas; grundkravet på 1–2 % per år kvarstår.',
      'Tilläggslån skärps: maximal belåningsgrad sänks från 85 till 80 %, och en ny tröghetsregel tillåter omvärdering för högre bolån bara vart femte år.',
      'För en bostad värd 3 miljoner kronor sjunker kontantinsatsen från 450 000 kr till 300 000 kr — en skillnad på 150 000 kr.',
      'Schablonavdraget för privatuthyrning är 40 000 kr per år (skattefri hyra upp till 3 333 kr/mån); ny privatuthyrningslag träder i kraft 1 juli 2026.',
    ],
  },
  {
    slug: 'sa-fungerar-det-fran-intresse-till-forsta-hyran',
    title: {
      sv: 'Så fungerar det: Från intresseanmälan till första hyran',
      en: 'How It Works: From Sign-Up to Your First Rent Payment',
      pl: 'Jak to działa: Od zgłoszenia do pierwszego czynszu',
    },
    description: {
      sv: 'Steg för steg genom processen att hyra ut ditt hus till företag via StayOnSite. Från anmälan till att pengarna landar på kontot.',
      en: 'Step by step through the process of renting out your property to companies via StayOnSite.',
      pl: 'Krok po kroku przez proces wynajmu nieruchomości firmom przez StayOnSite.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-04-06',
    category: 'Guide',
    tags: ['husägare', 'uthyrning', 'process', 'onboarding', 'garanterad hyra'],
    readingTime: 6,
    audience: 'husagare',
    keyTakeaways: [
      'StayOnSite hyr bostaden av husägaren till fast månadshyra och hyr ut vidare till företag; hyran betalas ut den 25:e varje månad oavsett beläggning.',
      'StayOnSite tar 0 % i avgift av husägaren, jämfört med Samtrygg (15 %) och Qasa (4,95 %).',
      'Från intresseanmälan till första hyran tar det normalt 3–6 veckor; från signerat avtal till inflyttning 1–3 veckor.',
      'Typiska avtalstider är 6–24 månader, och bostaden besiktigas och dokumenteras med foto eller video före inflyttning.',
      'Exempel: möblerad villa med 3 sovrum i mindre stad ger 25 000 kr/mån (300 000 kr/år); större hus med 5+ sovrum nära industriprojekt ger 40 000 kr/mån.',
    ],
    faq: [
      {
        q: 'Måste jag vara tillgänglig under uthyrningsperioden?',
        a: 'Ja, om inte annat avtalas. Felanmälningar, nyckelbyten och löpande frågor sköter StayOnSite, men du behöver kunna nås om något i bostaden behöver åtgärdas.',
      },
      {
        q: 'Vad händer om bostaden skadas?',
        a: 'Bostaden besiktigas och fotograferas före inflyttning som tydligt utgångsläge. Skador under hyrestiden hanteras inom ramen för avtalet med det hyrande företaget.',
      },
      {
        q: 'Behöver jag informera min bank?',
        a: 'Nej, du behöver inte informera banken om att bostaden hyrs ut. Ditt bolån påverkas inte av uthyrningen.',
      },
      {
        q: 'Vad gäller angående försäkring?',
        a: 'Informera ditt försäkringsbolag om att bostaden hyrs ut till företag. De flesta hemförsäkringar täcker uthyrning, men det kan krävas ett tillägg — kontrollera innan avtalet tecknas.',
      },
      {
        q: 'Måste bostaden vara möblerad?',
        a: 'Inte alltid. Möblerat är vanligast för korttidsuthyrning under 6 månader, medan omöblerat kan fungera för längre avtal. Upplägget anpassas efter vad företagskunderna efterfrågar.',
      },
      {
        q: 'Vad händer när avtalet löper ut?',
        a: 'Förlängning diskuteras normalt 1–2 månader innan avtalet löper ut, och många väljer att förlänga. Vill du avsluta återlämnas bostaden i dokumenterat skick efter avflyttningsbesiktning.',
      },
    ],
  },
  {
    slug: 'hyra-ut-jamforelse-stayonsite-vs-andra-2026',
    title: {
      sv: 'Hyra ut hus till företag: StayOnSite vs egen uthyrning vs andra plattformar',
      en: 'Renting Out Your Property: StayOnSite vs DIY vs Other Platforms',
      pl: 'Wynajem nieruchomości: StayOnSite vs samodzielny wynajem vs inne platformy',
    },
    description: {
      sv: 'Jämförelse för husägare: Avgifter, garantier och trygghet – så skiljer sig StayOnSite från Samtrygg, Qasa och egen uthyrning.',
      en: 'Comparison of options for homeowners renting to companies. Fees, guarantees and security - how StayOnSite differs from other platforms.',
      pl: 'Porównanie opcji dla właścicieli wynajmujących firmom. Opłaty, gwarancje i bezpieczeństwo.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-04-06',
    category: 'Guide',
    tags: ['husägare', 'uthyrning', 'jämförelse', 'samtrygg', 'qasa', 'företagsboende'],
    readingTime: 7,
    audience: 'husagare',
    keyTakeaways: [
      'Samtrygg tar 15 % av månadshyran och Qasa 4,95 %; StayOnSite tar 0 % — hela avtalade hyran betalas ut utan avdrag.',
      'Vid 12 000 kr/mån kostar Samtrygg 21 600 kr/år och Qasa 7 128 kr/år i avgifter; över tre år förlorar husägaren 64 800 kr via Samtrygg.',
      'StayOnSite hyr bostaden på fast månadskontrakt och betalar hyran den 25:e varje månad, oavsett om bostaden är belagd eller inte.',
      'Hos StayOnSite är alla hyresgäster verifierade företag — inga privatpersoner; besiktning och fotodokumentation ingår.',
      'Egen uthyrning ger 0 % avgift och full kontroll, men ingen garanterad hyra och all administration och hyresgästgranskning faller på husägaren.',
    ],
    faq: [
      {
        q: 'Kan jag hyra ut via StayOnSite i vilken stad som helst?',
        a: 'StayOnSite arbetar i orter med aktiv efterfrågan från byggbolag, industri och offentlig sektor. Kontakta oss för att höra om din ort ingår eller är på väg in i nätverket.',
      },
      {
        q: 'Hur lång är bindningstiden med StayOnSite?',
        a: 'Det varierar beroende på avtalet, men StayOnSite strävar efter stabila kontrakt, normalt minst 6 månader.',
      },
      {
        q: 'Vad händer om ett företag som hyr av StayOnSite inte betalar?',
        a: 'Det är StayOnSites risk, inte din. Du har avtal med StayOnSite och din hyra betalas oavsett vad som händer mellan StayOnSite och deras företagskunder.',
      },
      {
        q: 'Kan jag byta från Samtrygg eller Qasa till StayOnSite?',
        a: 'Ja, när befintliga avtal löper ut kan du byta. StayOnSite hjälper till med övergången och kan ta över förvaltningen vid kontraktets slut.',
      },
    ],
  },
  {
    slug: 'personalboende-vanliga-fragor-byggforetag',
    title: {
      sv: 'Personalboende: 8 vanliga frågor från byggföretag',
      en: 'Worker Accommodation: 8 Common Questions from Construction Companies',
      pl: 'Zakwaterowanie pracownicze: 8 najczęstszych pytań firm budowlanych',
    },
    description: {
      sv: 'Svar på de vanligaste frågorna om personalboende – pris, leveranstid, fakturering, ramavtal och vad som ingår. För byggföretag i Sverige.',
      en: 'Answers to the most common questions about worker accommodation - pricing, delivery time, invoicing, framework agreements.',
      pl: 'Odpowiedzi na najczęstsze pytania o zakwaterowanie pracownicze - ceny, czas realizacji, fakturowanie.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-04-06',
    category: 'Guide',
    tags: ['personalboende', 'byggföretag', 'FAQ', 'fakturering', 'ramavtal'],
    readingTime: 6,
    audience: 'foretag',
    keyTakeaways: [
      'StayOnSite presenterar en boendeplan inom 24 timmar; vid akuta behov kan inflyttning ofta ordnas samma vecka.',
      'Personalboende kostar från 5 900 kr per person och månad — hotell kostar 27 000–45 000 kr per person och månad (900–1 500 kr/natt).',
      'StayOnSite täcker 40+ städer i Sverige, med extra kapacitet i Luleå, Boden, Oskarshamn och Gävle.',
      'Fakturering sker som samlad företagsfaktura per adress och månad, med 10 dagars betalningsvillkor och möjlighet till projektmärkning.',
      'Minsta avtalstid är tre månader; övre gräns saknas — kunder har haft samma adresser i 18–24 månader.',
    ],
    faq: [
      {
        q: 'Hur snabbt kan ni ordna boende?',
        a: 'I normalfallet presenteras en boendeplan inom 24 timmar med tillgängliga adresser, antal sovplatser och pris per person. Vid akuta behov kan inflyttning ofta ordnas under samma vecka.',
      },
      {
        q: 'Vad kostar personalboende?',
        a: 'Från 5 900 kr per person och månad för fullt möblerat boende. En hotellnatt kostar 900–1 500 kr, alltså 27 000–45 000 kr per person och månad — personalboende kostar en bråkdel av det.',
      },
      {
        q: 'Vilka städer täcker ni?',
        a: 'StayOnSite finns i 40+ städer från Malmö till Luleå, med hög efterfrågan i bland annat Luleå, Boden, Oskarshamn, Gävle, Falun och Säffle.',
      },
      {
        q: 'Är boendet möblerat?',
        a: 'Ja, allt boende är fullt möblerat: sängar med sängkläder, fullt utrustat kök, tvättmaskin, torktumlare och bredband ingår som standard. Personalen flyttar in med enbart personligt bagage.',
      },
      {
        q: 'Hur fungerar faktureringen?',
        a: 'Ni får en samlad företagsfaktura per adress och månad med 10 dagars betalningsvillkor som standard. Projektmärkning på fakturan är möjlig för er internredovisning.',
      },
      {
        q: 'Vad är minsta avtalstid?',
        a: 'Minsta avtalstid är tre månader. Det finns ingen övre gräns för avtalstiden.',
      },
    ],
    en: {
      slug: 'worker-accommodation-sweden-faq',
      keyTakeaways: [
        'StayOnSite presents a housing plan within 24 hours; for urgent needs, move-in can often be arranged within the same week.',
        'Worker accommodation costs from SEK 5,900 per person per month — hotels cost SEK 27,000–45,000 per person per month (SEK 900–1,500 per night).',
        'StayOnSite covers 40+ cities in Sweden, with extra capacity in Luleå, Boden, Oskarshamn and Gävle.',
        'Invoicing is done as one consolidated company invoice per address and month, with 10-day payment terms and the option to add project references.',
        'The minimum contract length is three months; there is no upper limit — clients have kept the same addresses for 18–24 months.',
      ],
      faq: [
        {
          q: 'How quickly can you arrange accommodation?',
          a: 'In a typical case, a housing plan is presented within 24 hours with available addresses, number of beds and price per person. For urgent needs, move-in can often be arranged within the same week.',
        },
        {
          q: 'What does worker accommodation cost?',
          a: 'From SEK 5,900 per person per month for fully furnished accommodation. A hotel night costs SEK 900–1,500, which is SEK 27,000–45,000 per person per month — worker accommodation costs a fraction of that.',
        },
        {
          q: 'Which cities do you cover?',
          a: 'StayOnSite operates in 40+ cities from Malmö to Luleå, with high demand in Luleå, Boden, Oskarshamn, Gävle, Falun and Säffle, among others.',
        },
        {
          q: 'Is the accommodation furnished?',
          a: 'Yes, all accommodation is fully furnished: beds with bed linen, a fully equipped kitchen, washing machine, tumble dryer and broadband are included as standard. Staff move in with only their personal luggage.',
        },
        {
          q: 'How does invoicing work?',
          a: 'You receive one consolidated company invoice per address and month with 10-day payment terms as standard. Project references on the invoice are available for your internal accounting.',
        },
        {
          q: 'What is the minimum contract length?',
          a: 'The minimum rental period is three months. There is no upper limit on the contract length.',
        },
      ],
    },
  },
  {
    slug: 'personalboende-vs-hotell-kostnad-jamforelse',
    title: {
      sv: 'Personalboende vs hotell: Vad kostar det egentligen?',
      en: 'Worker Accommodation vs Hotel: What Does It Actually Cost?',
      pl: 'Zakwaterowanie pracownicze vs hotel: Ile to naprawdę kosztuje?',
    },
    description: {
      sv: 'Jämförelse av kostnader för personalboende, hotell, Airbnb och egen hantering. Konkreta siffror och räkneexempel för byggföretag.',
      en: 'Cost comparison of worker accommodation, hotels, Airbnb and self-managed housing. Concrete figures for construction companies.',
      pl: 'Porównanie kosztów zakwaterowania pracowniczego, hoteli, Airbnb i samodzielnego zarządzania.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-04-06',
    category: 'Guide',
    tags: ['personalboende', 'hotell', 'kostnadsjämförelse', 'byggföretag', 'budget'],
    readingTime: 7,
    coverImage: {
      src: DATACENTER_IMAGES.home,
      width: DATACENTER_IMAGES.width,
      height: DATACENTER_IMAGES.height,
      alt: {
        sv: datacenterTranslations.sv['datacenter.image.home.alt'],
        en: datacenterTranslations.en['datacenter.image.home.alt'],
        pl: datacenterTranslations.pl['datacenter.image.home.alt'],
      },
      caption: {
        sv: datacenterTranslations.sv['datacenter.image.home.caption'],
        en: datacenterTranslations.en['datacenter.image.home.caption'],
        pl: datacenterTranslations.pl['datacenter.image.home.caption'],
      },
    },
    audience: 'foretag',
    keyTakeaways: [
      'Personalboende via StayOnSite kostar från 5 900 kr per person och månad; hotell 15 000–30 000 kr och Airbnb 8 000–15 000 kr per person och månad.',
      'Räkneexempel 10 personer i 3 månader: personalboende ca 177 000 kr mot hotell ca 540 000 kr — en skillnad på över 330 000 kr per projekt.',
      'En hotellnatt utanför storstäderna kostar 700–1 000 kr, vilket ger 21 000–30 000 kr per person och månad vid 30 nätter.',
      'Egen hantering kostar 15 000–25 000 kr i internkostnad när en projektledare lägger 20–30 timmar på att ordna boende.',
      'Hotell utan kök ger matkostnader på 100–200 kr per person och dag — 30 000–60 000 kr extra per månad för ett team på 10 personer.',
    ],
    faq: [
      {
        q: 'Kan vi boka StayOnSite med kort varsel?',
        a: 'StayOnSite rekommenderar 2–4 veckors framförhållning för bästa tillgänglighet. I vissa städer kan kortare varsel fungera — kontakta oss direkt för att kolla tillgänglighet i den aktuella orten.',
      },
      {
        q: 'Hur fungerar fakturering för Airbnb i praktiken?',
        a: 'Airbnb skickar ett kvitto men inte en faktura med momsspecifikation i juridisk mening. Det försvårar momsavdrag och kan skapa problem vid redovisning och revision.',
      },
      {
        q: 'Kan StayOnSite hantera blandat team med svenska och utländska montörer?',
        a: 'Ja. StayOnSite erbjuder service och kommunikation på svenska, engelska och polska — en konkret fördel när teamet är internationellt.',
      },
      {
        q: 'Vad händer om projektet förlängs?',
        a: 'Med StayOnSite justeras avtalet vid förlängning utan att ni behöver boka om från noll. Med hotell eller Airbnb riskerar ni att boendena är bokade av andra och teamet behöver flytta mitt i projektet.',
      },
    ],
    en: {
      slug: 'worker-accommodation-vs-hotel-cost-comparison',
      keyTakeaways: [
        'Worker accommodation via StayOnSite costs from SEK 5,900 per person per month; hotels SEK 15,000–30,000 and Airbnb SEK 8,000–15,000 per person per month.',
        'Example calculation for 10 people over 3 months: worker accommodation approx. SEK 177,000 versus approx. SEK 540,000 for hotels — a difference of more than SEK 330,000 per project.',
        'A hotel night outside the major cities costs SEK 700–1,000, which adds up to SEK 21,000–30,000 per person per month over 30 nights.',
        'Self-management carries an internal cost of SEK 15,000–25,000 when a project manager spends 20–30 hours arranging housing for a team.',
        'Hotels without kitchens add food costs of SEK 100–200 per person per day — an extra SEK 30,000–60,000 per month for a team of 10.',
      ],
      faq: [
        {
          q: 'Can we book StayOnSite at short notice?',
          a: 'StayOnSite recommends 2–4 weeks of lead time for the best availability. In some cities, shorter notice can work — contact us directly to check availability in the city in question.',
        },
        {
          q: 'How does invoicing work for Airbnb in practice?',
          a: 'Airbnb issues a receipt but not an invoice with a VAT specification in the legal sense. This makes VAT deductions harder and can create problems in accounting and audits.',
        },
        {
          q: 'Can StayOnSite handle a mixed team of Swedish and foreign workers?',
          a: 'Yes. StayOnSite provides service and communication in Swedish, English and Polish — a concrete advantage when the team is international.',
        },
        {
          q: 'What happens if the project is extended?',
          a: 'With StayOnSite, the contract is adjusted for the extension without you having to rebook from scratch. With hotels or Airbnb, you risk the accommodation being booked by others, forcing the team to move in the middle of the project.',
        },
      ],
    },
  },
  {
    slug: 'blockhyra-nya-regler-juli-2026-guide-foretag',
    title: {
      sv: 'Blockhyra 2026: Nya regler från 1 juli – så påverkas ditt företags personalboende',
      en: 'Block rental 2026: New rules from July 1st – how your company accommodation is affected',
      pl: 'Wynajem blokowy 2026: Nowe zasady od 1 lipca – jak wpływa na zakwaterowanie pracowników',
    },
    description: {
      sv: 'Nya blockhyreregler 1 juli 2026 gör det enklare att hyra personalboende. Guide för företag som behöver tillfälliga bostäder till anställda.',
      en: 'New block rental rules July 1, 2026 make employee housing easier. Guide for companies needing temporary accommodation.',
      pl: 'Nowe zasady wynajmu blokowego od 1 lipca 2026 ułatwiają zakwaterowanie pracowników. Przewodnik dla firm.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-04-08',
    updatedDate: '2026-09-06',
    category: 'Lagstiftning',
    tags: ['blockhyra', 'lagstiftning', 'företagsbostäder', '2026'],
    readingTime: 8,
    audience: 'foretag',
    keyTakeaways: [
      'Nya blockhyresregler träder i kraft 1 juli 2026 genom prop. 2025/26:187 \'En mer flexibel hyresmarknad\', som bygger på utredningen SOU 2025:65.',
      'Blockhyra innebär att minst tre bostadslägenheter hyrs ut som ett block till en hyresgäst; kravet på hyresnämndens godkännande förenklas.',
      'Mellanhandsföretag utan eget bostadsbehov, underkända av Svea hovrätt sedan 2022, tillåts som blockhyresgäster under vissa förutsättningar.',
      'Blockhyresgäst och andrahandshyresgäst kan avtala \'anpassad hyra\' som avviker från bruksvärdeshyran, och bulvanregeln undantas för blockhyra.',
      'Blockhyresreformen ändrade inte skattereglerna; Skatteverket anger fortsatt ett schablonavdrag på högst 40 000 kr per bostad och år.',
    ],
    sources: RENTAL_REFORM_SOURCES,
  },
  {
    slug: 'blockhyra-infrastrukturprojekt-ostlanken-norrbotnibanan-2026',
    title: {
      sv: 'Så fungerar blockhyra för Ostlänken och Norrbotniabanan 2026',
      en: 'How block rental works for Ostlänken and Norrbotniabanan 2026',
      pl: 'Jak działa wynajem zbiorczy dla projektów Ostlänken i Norrbotniabanan 2026',
    },
    description: {
      sv: 'Stora infrastrukturkontrakt kräver personalboende i hela Sverige. Så utnyttjar byggföretag de nya blockhyresreglerna från juli 2026.',
      en: 'Major infrastructure contracts require staff accommodation. How construction firms use the new block rental rules from July 2026.',
      pl: 'Duże kontrakty infrastrukturalne wymagają zakwaterowania personelu. Jak firmy budowlane używają nowych zasad wynajmu od lipca 2026.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-04-08',
    category: 'Guide',
    tags: ['blockhyra', 'infrastruktur', 'ostlänken', 'byggsektorn'],
    readingTime: 8,
    audience: 'foretag',
    keyTakeaways: [
      'Den 1 juli 2026 moderniseras blockhyresreglerna: anpassad hyra tillåts, takregeln gäller inte och besittningsskyddet kan avtalas bort i upp till ett år.',
      'Blockhyra kräver minst tre lägenheter — byggföretaget blir kontraktspart mot fastighetsägaren och ansvarar för fördelningen till anställda.',
      'Räkneexempel: 4 lägenheter à 8 500 kr/mån i 8 månader kostar 272 000 kr, mot ca 2,6 miljoner kr för hotell för 12 montörer — över 2,3 miljoner kr sparat.',
      'Regeringen gav byggstartsbeslut för Norrbotniabanan den 11 februari 2025; sträckan Umeå–Dåva ska öppna för godstrafik under 2026.',
      'Hochtief och Bouygues har tilldelats Ostlänkens tiomiljarderskontrakt Vagnhärad respektive Skavsta; börja söka boende 3–6 månader före byggstart.',
    ],
    faq: [
      {
        q: 'Kan vi ingå blockhyresavtal redan innan 1 juli 2026?',
        a: 'Ja, blockhyra finns redan idag, men de nya reglerna gör det enklare och mer förutsägbart. Vid avtal före 1 juli kan det vara värt att inkludera en klausul om att avtalet justeras enligt de nya reglerna när de träder i kraft.',
      },
      {
        q: 'Vad händer om vi behöver fler eller färre lägenheter under projektet?',
        a: 'Det beror på vad ni avtalat med fastighetsägaren. Många fastighetsägare är flexibla om ni kommunicerar i god tid, och StayOnSite kan hjälpa till att hitta kompletterande boende vid behov.',
      },
      {
        q: 'Kan vi hyra möblerade lägenheter via blockhyra?',
        a: 'Ja, många fastighetsägare erbjuder möblerade alternativ, vilket passar montörer som kommer från annan ort. Diskutera detta vid avtalsförhandlingen.',
      },
    ],
  },
  {
    slug: 'sommaruthyrning-montorer-guide-2026',
    title: {
      sv: 'Sommaruthyrning till montörer 2026 – Komplett guide för husägare',
      en: 'Summer rental to contractors 2026 – Complete guide for homeowners',
      pl: 'Wynajem letni dla monterów 2026 – Kompleksowy przewodnik dla właścicieli domów',
    },
    description: {
      sv: 'Praktisk guide för dig som vill hyra ut din bostad till montörer sommaren 2026. Sätt rätt pris, förbered bostaden och hitta hyresgäster.',
      en: 'Practical guide for renting out your property to contractors in summer 2026. Set the right price, prepare your home and find tenants.',
      pl: 'Praktyczny przewodnik dla wynajmujących mieszkanie monterom latem 2026. Ustal odpowiednią cenę i przygotuj nieruchomość.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-04-15',
    category: 'Guide',
    tags: ['uthyrning', 'montörboende', 'sommaruthyrning', 'privatuthyrning', 'ROT-avdrag'],
    readingTime: 9,
    audience: 'husagare',
    keyTakeaways: [
      'ROT-avdraget är 30 % av arbetskostnaden från 1 januari 2026, max 50 000 kr per person och år; taket för ROT+RUT tillsammans är 75 000 kr per person.',
      'Schablonavdraget är 40 000 kr per år plus 20 % av hyresintäkten; den som tjänat under 40 000 kr på privatuthyrning slipper deklarera inkomsten.',
      'Räkneexempel: 80 000 kr i hyresintäkt ger 24 000 kr i skattepliktig inkomst och 7 200 kr i skatt (30 % kapitalbeskattning).',
      'Riktpriser för montörboende: Stockholm 450–700 kr per person/natt, Boden/Luleå/Skellefteå 400–550 kr, mindre orter 300–450 kr.',
      'Vid uthyrning kortare än 9 månader får hyresgästen inget besittningsskydd, förutsatt att avtalet är tydligt tidsbegränsat.',
    ],
  },
  {
    slug: 'schablonavdrag-skatt-blockhyra-husagare-2026',
    title: {
      sv: 'Schablonavdrag och skatt vid blockhyra: Guide för husägare 2026',
      en: 'Tax deductions and block rental: Landlord guide 2026',
      pl: 'Odliczenia podatkowe i wynajem blokowy: Przewodnik dla właścicieli 2026',
    },
    description: {
      sv: 'Hur beskattas blockhyra till företag 2026? Guide till schablonavdrag, ROT/RUT-avdrag och vad den nya lagen betyder för dig som husägare.',
      en: 'How is block rental taxed in 2026? Guide to deductions, ROT/RUT and what the new law means for property owners.',
      pl: 'Jak opodatkowany jest wynajem blokowy w 2026 roku? Przewodnik po odliczeniach i nowej ustawie dla właścicieli nieruchomości.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-04-22',
    updatedDate: '2026-09-06',
    category: 'Guide',
    tags: ['skatt', 'blockhyra', 'schablonavdrag', 'husägare', 'privatuthyrningslagen'],
    readingTime: 9,
    audience: 'husagare',
    keyTakeaways: [
      'Schablonavdraget vid privatuthyrning är fortsatt högst 40 000 kr per bostad och år; reformen den 1 juli 2026 ändrade inte skattereglerna.',
      'För småhus och ägarlägenhet får ägaren normalt dessutom dra av 20 procent av hyresintäkten innan överskottet beskattas.',
      'Tvåbostadsgränsen avgör när privatuthyrningslagen kan gälla; den avgör inte ensam om inkomsten skattemässigt är kapital eller näringsverksamhet.',
      'Vid regelmässig uthyrning av fler än två fristående lägenheter gäller normalt hyreslagen för upplåtelserna.',
      'Skatteverkets beräkningshjälp bör användas eftersom avdragen skiljer sig mellan småhus, bostadsrätt och hyresrätt.',
    ],
    faq: [
      {
        q: 'Höjdes schablonavdraget den 1 juli 2026?',
        a: 'Nej. Skatteverket anger fortsatt högst 40 000 kronor per bostad och år. Reformen ändrade hyresreglerna, inte inkomstskattelagen.',
      },
      {
        q: 'Får två delägare 40 000 kronor var?',
        a: 'Nej. Schablonavdraget gäller per bostad och fördelas mellan delägarna efter ägarandel.',
      },
      {
        q: 'Gäller 20-procentsavdraget för en bostadsrätt?',
        a: 'Nej. Det avdraget gäller småhus och ägarlägenhet. För bostadsrätt beräknas det kompletterande avdraget bland annat utifrån avgiften och uthyrningstiden.',
      },
    ],
    sources: RENTAL_REFORM_SOURCES,
  },
  {
    slug: 'var-aterhamtar-bostadsbyggandet-montorboende-prognos-2026',
    title: {
      sv: 'Var återhämtar sig bostadsbyggandet? Prognos för montörboende 2026-2027',
      en: 'Where is housing construction recovering? Forecast for worker accommodation 2026-2027',
      pl: 'Gdzie budownictwo mieszkaniowe się odradza? Prognoza dla zakwaterowania pracowników 2026-2027',
    },
    description: {
      sv: 'Bostadsbyggandet vänder uppåt 2026. Se vilka regioner som får mest aktivitet och var byggföretag behöver montörboende och personalboende.',
      en: 'Housing construction rebounds in 2026. See which regions will see most activity and where companies need worker accommodation.',
      pl: 'Budownictwo mieszkaniowe rośnie w 2026 r. Zobacz, które regiony będą najbardziej aktywne i gdzie potrzebne będzie zakwaterowanie.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-04-29',
    category: 'Analys',
    tags: ['bostadsbyggande', 'byggprognos', 'regional-analys', 'montörboende-2026'],
    readingTime: 9,
    audience: 'foretag',
    keyTakeaways: [
      'Boverkets byggprognos (mars 2026): ca 35 000 bostäder påbörjas 2026 och nästan 38 000 under 2027, upp från 22 400 påbörjade 2024.',
      'Byggföretagen: bygginvesteringarna ökar ca 8 % under 2026–2027 — Stockholm +11 %, Malmö +6 %, Göteborg +5 %.',
      'Boverkets beräknade bostadsbehov är 52 300 nya bostäder per år, långt över de prognostiserade byggnivåerna 2026–2027.',
      'Hemnets prognos: bostadsrättspriserna stiger 2026 med 8,4 % i Stockholm, 7,6 % i Uppsala och 7,5 % i Malmö.',
      '80 % av kommunerna i storstadsregionerna anger höga produktionskostnader som hinder för bostadsbyggandet — i Göteborg 92 %.',
    ],
  },
  {
    slug: 'hyra-ut-blockhyra-privatuthyrningslagen-juli-2026-husagare',
    title: {
      sv: 'Nya blockhyra-reglerna från 1 juli 2026: Guide för husägare som vill hyra ut',
      en: 'New Block Rental Rules from July 1, 2026: Guide for Property Owners',
      pl: 'Nowe zasady wynajmu blokowego od 1 lipca 2026: Przewodnik dla właścicieli',
    },
    description: {
      sv: 'Sedan 1 juli 2026 gäller nya regler för blockhyra och privatuthyrning. Vad innebär det för dig som vill hyra ut till företag?',
      en: 'Since July 1, 2026, new rules apply to block rental and private leasing. What does it mean for property owners?',
      pl: 'Od 1 lipca 2026 r. obowiązują nowe zasady wynajmu grupowego. Co to oznacza dla właścicieli nieruchomości?',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-05-06',
    updatedDate: '2026-09-06',
    category: 'Lagstiftning',
    tags: ['privatuthyrningslagen', 'blockhyra', 'lagändring 2026', 'skattefrågor uthyrning', 'hyra ut till företag'],
    readingTime: 8,
    audience: 'husagare',
    keyTakeaways: [
      'Från 1 juli 2026 kan privatuthyrningslagen omfatta högst två fristående bostäder; skatteklassificeringen bedöms separat.',
      'Parterna får som utgångspunkt avtala inflyttningshyran, men hyresnämnden kan sänka en hyra som är väsentligt högre än för jämförbara bostäder.',
      'Schablonavdraget är fortsatt högst 40 000 kr per privatbostad och år; reformen ändrade inte skattereglerna.',
      'För småhus medges utöver schablonavdraget även avdrag med 20 % av hyresintäkten — 144 000 kr i årshyra ger 68 800 kr i totala avdrag.',
      'Blockhyra innebär att minst tre lägenheter hyrs ut som ett block till ett företag som i sin tur hyr ut till anställda — ett avtal, mindre administration.',
    ],
    faq: [
      {
        q: 'När träder de nya reglerna i kraft?',
        a: 'Reglerna trädde i kraft den 1 juli 2026 efter riksdagens beslut den 20 maj 2026.',
      },
      {
        q: 'Kan jag hyra ut fler än två bostäder?',
        a: 'Ja, men vid regelmässig uthyrning av fler än två fristående lägenheter gäller normalt hyreslagen i stället för privatuthyrningslagen. Skatteklassificeringen är en separat bedömning.',
      },
      {
        q: 'Måste jag deklarera hyresintäkter under 40 000 kr?',
        a: 'Du redovisar ett eventuellt överskott efter tillåtna avdrag. Om avdragen täcker intäkten uppstår normalt inget överskott att beskatta.',
      },
      {
        q: 'Vad händer om jag tar ut för hög hyra?',
        a: 'För avtal enligt privatuthyrningslagen kan hyresgästen begära att hyresnämnden sänker en hyra som är väsentligt högre än för jämförbara privatuthyrda bostäder. Andra regler kan gälla för andra upplåtelseformer.',
      },
      {
        q: 'Vad är skillnaden mellan blockhyra och vanlig uthyrning?',
        a: 'Vid blockhyra hyr ett företag minst tre bostäder i ett sammanhang och ansvarar för vidareuthyrningen till sina anställda — du får ett enda avtal. Vid vanlig uthyrning tecknar du individuella avtal med varje hyresgäst.',
      },
      {
        q: 'Kan jag hyra ut min sommarstuga som personalboende?',
        a: 'Det kan vara möjligt om upplåtelsen faktiskt avser bostad och övriga villkor är uppfyllda. Privatuthyrningslagen gäller inte när upplåtelsens ändamål är fritid.',
      },
    ],
    sources: RENTAL_REFORM_SOURCES,
  },
  {
    slug: 'infrastrukturplan-2026-2037-personalboende-guide',
    title: {
      sv: 'Regeringens nya infrastrukturplan 2026-2037: Vad betyder den för personalboende?',
      en: 'Sweden\'s National Infrastructure Plan 2026-2037: What It Means for Worker Accommodation',
      pl: 'Krajowy plan infrastruktury Szwecji 2026-2037: Co oznacza dla zakwaterowania pracowników?',
    },
    description: {
      sv: 'Ny infrastrukturplan 2026-2037 med byggstartsbeslut för Ostlänken, Norrbotniabanan och fler projekt. Guide för byggföretag och montörboende.',
      en: 'New infrastructure plan with construction decisions. Guide for contractors on accommodation needs 2026-2037.',
      pl: 'Nowy plan infrastruktury ze startem budowy. Przewodnik dla firm budowlanych o potrzebach zakwaterowania.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-05-13',
    category: 'Analys',
    tags: ['infrastruktur', 'ostlänken', 'norrbotniabanan', 'personalboende', 'trafikverket'],
    readingTime: 9,
    audience: 'foretag',
    keyTakeaways: [
      'Regeringen beslutade 28 april 2026 om en nationell plan för transportinfrastrukturen 2026–2037 omfattande totalt 1 171 miljarder kronor.',
      'Ramen fördelas: 607 mdkr till utveckling av transportsystemet, 354 mdkr till vägunderhåll och 210 mdkr till järnvägsunderhåll — 200 mdkr mer än förra planen.',
      'Ostlänken kostnadsbedöms till 91,4 miljarder kr (2021 års prisnivå), byggs 2024–2034 och öppnar för trafik 2035.',
      'Byggstartsbeslutet ger klartecken för objekt år 1–3 (2026–2028), bl.a. Laxå bangård och mötesspår Kil–Charlottenberg på Värmlandsbanan.',
      'Prognoscentret: anläggningsinvesteringarna ökar 5 % 2025 till 261 mdkr (2023 års prisnivå), därefter 5 % under 2026 och 4 % under 2027.',
    ],
  },
  {
    slug: 'kompetensbristen-byggsektorn-2026-praktisk-rekryteringsguide',
    title: {
      sv: 'Kompetensbristen i byggsektorn 2026: Praktisk guide för företag som rekryterar',
      en: 'Construction Labor Shortage 2026: Practical Recruitment Guide',
      pl: 'Niedobór pracowników w budownictwie 2026: Praktyczny przewodnik rekrutacyjny',
    },
    description: {
      sv: '76% av byggföretagen har problem att rekrytera. Lös kompetensbristen genom flexibel rekrytering och boende. Guide med 5 strategier.',
      en: '76% of construction companies struggle to recruit. Solve talent shortage with flexible hiring and accommodation. Guide with 5 strategies.',
      pl: '76% firm budowlanych ma problemy z rekrutacją. Rozwiąż brak talentów dzięki elastycznej rekrutacji. Przewodnik z 5 strategiami.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-05-20',
    category: 'Guide',
    tags: ['kompetensförsörjning', 'rekrytering', 'arbetskraftsbrist', 'byggsektorn', 'personalstrategi'],
    readingTime: 9,
    audience: 'foretag',
    keyTakeaways: [
      '76 % av Byggföretagens medlemsföretag har svårt att rekrytera och vart fjärde rekryteringsförsök misslyckas helt (Svenskt Näringsliv 2025/2026).',
      'Över 3 500 lediga jobb inom bygg och anläggning finns på Arbetsförmedlingens platsbank; 37 % av företagen har tackat nej till uppdrag pga kompetensbrist.',
      '93 % av företagen påverkas negativt av rekryteringssvårigheter och 69 % anger brist på rätt yrkeserfarenhet som huvudproblem.',
      'Sökande till gymnasiets bygg- och anläggningsprogram ökade med 10 % enligt Skolverket; 730 av 5 500 sökande (13 %) är tjejer.',
      '47 % av de tillfrågade i byggbranschen kan tänka sig att byta bransch om möjligheten gavs — bland byggnadsarbetare är siffran 55 %.',
    ],
  },
  {
    slug: 'nya-hyreslagen-juli-2026-foretag-personalboende-guide',
    title: {
      sv: 'Nya hyreslagen juli 2026: Vad gäller för företag som hyr ut personalboende?',
      en: 'New Rental Law July 2026: What Applies to Companies Providing Staff Accommodation?',
      pl: 'Nowa ustawa czynszowa lipiec 2026: Co obowiązuje firmy wynajmujące zakwaterowanie dla pracowników?',
    },
    description: {
      sv: '1 juli 2026 träder nya hyresregler i kraft. Här är vad byggföretag och boendebolag behöver veta om privatuthyrningslagen och blockhyra.',
      en: 'New rental rules take effect July 1, 2026. Here\'s what construction companies and accommodation providers need to know about the reform.',
      pl: '1 lipca 2026 wchodzą nowe zasady wynajmu. Oto co firmy budowlane i dostawcy zakwaterowania muszą wiedzieć o reformie.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-06-03',
    updatedDate: '2026-09-06',
    category: 'Lagstiftning',
    tags: ['privatuthyrningslagen', 'hyreslagstiftning', 'blockhyra', 'företagsuthyrning', 'nya-regler-2026'],
    readingTime: 9,
    audience: 'foretag',
    keyTakeaways: [
      'Riksdagen antog 20 maj 2026 propositionen \'En mer flexibel hyresmarknad\'; reformen träder i kraft den 1 juli 2026.',
      'Reformen har tre delar: ny privatuthyrningslag (ersätter lagen 2012:978), utökad andrahandsuthyrning av bostadsrätter och moderniserad blockhyra.',
      'Nya privatuthyrningslagen tillåter uthyrning av upp till två bostäder med avtalsfrihet om hyran; hyresgästen kan begära prövning av väsentligt hög hyra.',
      'Blockhyra (minst tre lägenheter) förenklas: hyresnämnden prövar inte längre varje avtalsvillkor, \'anpassad hyra\' tillåts och besittningsskyddet kan lättare avtalas bort.',
      'Hyresreformen ändrade inte schablonavdraget; Skatteverket anger fortsatt högst 40 000 kr per bostad och år.',
    ],
    sources: RENTAL_REFORM_SOURCES,
  },
  {
    slug: 'forbered-fastighet-blockhyra-infrastruktursatsning-2026',
    title: {
      sv: 'Så förbereder du din fastighet för blockhyra när infrastrukturbyggena tar fart',
      en: 'How to Prepare Your Property for Block Rental During Infrastructure Boom',
      pl: 'Jak przygotować nieruchomość do wynajmu grupowego podczas boomu infrastrukturalnego',
    },
    description: {
      sv: 'Regeringens 1171 miljarder i infrastruktur skapar enorm efterfrågan. Gör din fastighet redo för personalboende med denna praktiska checklista.',
      en: 'Government\'s 1171 billion infrastructure plan creates huge demand. Prepare your property for worker accommodation with this practical checklist.',
      pl: 'Rządowy plan infrastrukturalny za 1171 miliardów tworzy ogromny popyt. Przygotuj swoją nieruchomość na zakwaterowanie pracowników.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-06-03',
    category: 'Guide',
    tags: ['blockhyra', 'infrastruktur', 'husägare', 'fastighetsförberedelse', 'renovering', 'personalboende'],
    readingTime: 9,
    audience: 'husagare',
    keyTakeaways: [
      'Den 28 april 2026 beslutade regeringen om nationella transportinfrastrukturplanen 2026–2037 med en total ram på 1 171 miljarder kronor.',
      'E4 Förbifart Stockholm delöppnar Häggvik–Hjulsta hösten 2026; hela vägen klar omkring 2030 med trolig slutkostnad 51,5 miljarder kronor.',
      'ROI-exempel Skellefteå: 550 000 kr i uppgraderingar, blockhyra 8 rum à 5 500 kr/mån ger 528 000 kr/år – 31 % mer än privat uthyrning, payback 4,4 år.',
      'Byggnads kollektivavtal kräver boende av godtagbar standard: eget rum per person, goda dusch- och toalettmöjligheter, gemensamt kök och tvättmöjligheter.',
      'Hyresintäkter från blockhyra beskattas som kapitalinkomst (30 %); schablonavdrag på 40 000 kr per år gäller vid möblerad uthyrning.',
    ],
  },
  {
    slug: 'blockhyra-personalbostader-nya-regler-implementering-2026',
    title: {
      sv: 'Nya hyreslagen är nu aktiv: Vad händer med dina personalboenden?',
      en: 'New Rental Law Now Active: Impact on Staff Accommodation',
      pl: 'Nowe prawo najmu już obowiązuje: Wpływ na zakwaterowanie pracowników',
    },
    description: {
      sv: 'Från 1 juli 2026 gäller nya regler för blockhyra. Så påverkas företagsbostäder och personalboende – praktisk guide för företag.',
      en: 'New block rental rules took effect July 1, 2026. How corporate housing and staff accommodation are affected – practical guide.',
      pl: 'Od 1 lipca 2026 obowiązują nowe zasady najmu blokowego. Wpływ na mieszkania służbowe – praktyczny przewodnik.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-06-10',
    category: 'Lagstiftning',
    tags: ['blockhyra', 'hyreslagen-2026', 'företagsbostäder', 'personalboende', 'lagändringar'],
    readingTime: 9,
    audience: 'foretag',
    keyTakeaways: [
      'Den 1 juli 2026 trädde propositionen \'En mer flexibel hyresmarknad\' i kraft: ny privatuthyrningslag, utökad andrahandsuthyrning och moderniserad blockhyra.',
      'Blockhyra kräver minst tre bostadslägenheter; hyresnämnden prövar nu ändamålet med upplåtelsen i stället för varje enskilt avtalsvillkor.',
      'Vid blockhyra kan det direkta besittningsskyddet avtalas bort och lokalhyresreglerna tillämpas fullt ut om parterna vill det.',
      'Hyresvärd och blockhyresgäst får avtala hyra över bruksvärdeshyran; i andrahandsledet kan \'anpassad hyra\' avtalas med skydd mot väsentligt för hög hyra.',
      'Avtal enligt nya regelverket kan ingås tidigast 1 juli 2026; befintliga blockhyresavtal godkända enligt tidigare regler fortsätter att gälla.',
    ],
    faq: [
      {
        q: 'Måste vi söka nytt tillstånd för befintliga blockhyresavtal?',
        a: 'Nej, befintliga blockhyresavtal som godkänts enligt tidigare regelverk fortsätter att gälla. Det kan dock vara fördelaktigt att se över avtalen och ansöka om nya tillstånd enligt det enklare systemet om ni vill göra förändringar.',
      },
      {
        q: 'Hur lång tid tar det att få tillstånd från hyresnämnden nu?',
        a: 'Prövningen görs enklare och snabbare genom att hyresnämnden endast prövar om blockuthyrning som sådan ska tillåtas. Exakt tid varierar mellan hyresnämnder, men prognosen är betydligt kortare handläggningstid än tidigare.',
      },
      {
        q: 'Kan vi använda blockhyra för korttidsprojekt?',
        a: 'Ja, blockhyra kan användas för tillfälliga projekt. Villkor kan dessutom ändras under pågående hyresförhållande utan att nytt tillstånd behöver sökas.',
      },
      {
        q: 'Vad händer om vi inte följer regelverket?',
        a: 'Hyresnämnden kan avslå ansökningar där det finns särskilda skäl mot tillstånd, för att motverka oseriösa aktörer. Vid bristande regelefterlevnad riskerar företag att förlora sina tillstånd och kan bli skyldiga att återbetala hyra.',
      },
      {
        q: 'Behöver vi anlita jurist för att upprätta avtal?',
        a: 'Det är inte obligatoriskt men rekommenderas starkt för större avtal. Alternativt kan standardmallar från Hyresbostadsägarna Stockholm och Företagsbostadsbolagen användas.',
      },
      {
        q: 'Gäller nya regler även för delningsbostäder (coliving)?',
        a: 'Ja. I delningsbostäder hyr hyresgästerna varsitt rum och delar på gemensamma ytor, och de nya reglerna underlättar specifikt för denna typ av boende.',
      },
    ],
  },
  {
    slug: 'boende-utlandska-arbetare-bygg-praktisk-guide-2026',
    title: {
      sv: 'Boende för utländska arbetare inom bygg: Praktisk guide 2026',
      en: 'Housing for foreign construction workers: Practical guide 2026',
      pl: 'Zakwaterowanie dla zagranicznych pracowników budowlanych: Praktyczny przewodnik 2026',
    },
    description: {
      sv: 'Praktisk guide för byggföretag: Så planerar du boende, avtal och logistik för utländska arbetsteam från EU. Checklista och tips.',
      en: 'Practical guide for construction companies: Plan housing, contracts & logistics for foreign EU workers. Checklist & tips included.',
      pl: 'Praktyczny przewodnik dla firm budowlanych: Jak zaplanować zakwaterowanie, umowy i logistykę dla zagranicznych zespołów z UE.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-06-24',
    category: 'Guide',
    tags: ['utländsk arbetskraft', 'utstationering', 'arbetskraftsbrist', 'infrastrukturprojekt', 'EU-regler'],
    readingTime: 9,
    audience: 'foretag',
    keyTakeaways: [
      '76 % av Byggföretagens medlemsföretag har svårt att rekrytera och vart fjärde rekryteringsförsök misslyckas helt, enligt Svenskt Näringslivs enkät 2025/2026.',
      'Under 2025 fanns nära 75 000 utstationerade arbetstagare i Sverige enligt Arbetsmiljöverket; störst ökning i Norrbotten och Gävleborg.',
      'Från 28 januari 2026 kräver ID06-kort identifiering med giltigt pass eller nationellt ID-kort som godkänns som resehandling inom EU/EES.',
      'Personalboende kostar typiskt 8 000–15 000 kr per person och månad, jämfört med 18 000–35 000 kr för hotell.',
      'Planera boende minst 3–6 månader före projektstart – i Luleå, Kiruna, Boden och Skellefteå är personalboenden ofta fullbokade månader i förväg.',
    ],
    en: {
      slug: 'housing-foreign-construction-workers-sweden-2026',
      keyTakeaways: [
        '76 percent of the member companies of Byggföretagen (the Swedish Construction Federation) report difficulties recruiting, and one in four recruitment attempts fails completely, according to the 2025/2026 survey by Svenskt Näringsliv (the Confederation of Swedish Enterprise).',
        'In 2025 there were nearly 75,000 posted workers in Sweden according to Arbetsmiljöverket (the Swedish Work Environment Authority), with the largest increases in Norrbotten and Gävleborg.',
        'From 28 January 2026, ID06 cards require identification with a valid passport or a national ID card accepted as a travel document within the EU/EEA.',
        'Worker accommodation typically costs SEK 8,000–15,000 per person per month on the open market, compared with SEK 18,000–35,000 for hotels; via StayOnSite from SEK 5,900 per person per month.',
        'Plan housing at least 3–6 months before project start – in Luleå, Kiruna, Boden and Skellefteå, worker accommodation is often fully booked months in advance.',
      ],
    },
  },
  {
    slug: 'forbered-infrastrukturkontrakt-2026-boende-entreprenorer-guide',
    title: {
      sv: 'Förbered er innan infrastrukturkontrakten tecknas hösten 2026 – boendeguide för entreprenörer',
      en: 'Prepare Before Infrastructure Contracts Are Signed Fall 2026 – Housing Guide for Contractors',
      pl: 'Przygotuj się przed podpisaniem kontraktów infrastrukturalnych jesienią 2026 – przewodnik po zakwaterowaniu dla wykonawców',
    },
    description: {
      sv: 'Stora kontrakt inom Ostlänken och Norrbotniabanan tecknas hösten 2026. Så säkrar du boende för din personal i tid.',
      en: 'Major contracts in Ostlänken and Norrbotniabanan signed fall 2026. How to secure worker housing in time.',
      pl: 'Duże kontrakty w Ostlänken i Norrbotniabanan podpisywane jesienią 2026. Jak zabezpieczyć zakwaterowanie dla pracowników.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-07-01',
    category: 'Guide',
    tags: ['infrastruktur', 'ostlänken', 'norrbotniabanan', 'upphandling', 'personalboende', 'entreprenörer'],
    readingTime: 9,
    audience: 'foretag',
    keyTakeaways: [
      '13 februari 2026 tilldelade Trafikverket Ostlänken-kontrakt: Vagnhärad 9,5 miljarder kr till Hochtief och Skavsta 12,0 miljarder kr till Bouygues Travaux Publics.',
      'Norrbotniabanan är en ca 270 km ny kustjärnväg Umeå–Luleå; i mars 2026 fick GRK ett uppdrag värt 595 miljoner kr som ska vara färdigställt 2029.',
      '24 april 2026 fattade regeringen byggstartsbeslut för flera projekt i nationella infrastrukturplanen 2026–2037, totalt omkring 1 200 miljarder kronor.',
      'Från kontraktstilldelning till fungerande boende tar det ofta 3–8 månader: 10 dagars avtalsspärr, 2–6 månaders mobilisering och 1–3 månaders etablering.',
      'Av 668 myndighetsgemensamma kontroller på byggarbetsplatser 2025 gav 92 inspektionsmeddelanden, 88 förbud och 91 faktaunderlag för sanktionsavgifter.',
    ],
  },
  {
    slug: 'foretagsbostader-nya-regler-juli-2026-guide',
    title: {
      sv: 'Företagsbostäder enligt nya reglerna från 1 juli 2026 – guide för arbetsgivare',
      en: 'Corporate Housing Under New Rules from July 1, 2026 – Employer Guide',
      pl: 'Mieszkania służbowe według nowych przepisów od 1 lipca 2026 – przewodnik dla pracodawców',
    },
    description: {
      sv: 'Nya regler för företagsbostäder från 1 juli. Förenklad blockhyra, delningsbostäder och flexiblare avtal. Praktisk guide för byggföretag.',
      en: 'New rules for corporate housing from July 1. Simplified block rentals, co-living spaces, and flexible contracts. Practical guide for construction companies.',
      pl: 'Nowe przepisy dotyczące mieszkań służbowych od 1 lipca. Uproszczone wynajem zbiorowy, wspólne mieszkania i elastyczne umowy.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-07-08',
    updatedDate: '2026-09-06',
    category: 'Guide',
    tags: ['företagsbostäder', 'blockhyra', 'nya-regler-2026', 'lagstiftning', 'personalboende'],
    readingTime: 9,
    audience: 'foretag',
    keyTakeaways: [
      'Riksdagen antog i maj 2026 propositionen \'En mer flexibel hyresmarknad\'; lagändringarna för företagsbostäder träder i kraft den 1 juli 2026.',
      'Blockhyra kräver minst tre lägenheter; hyresnämnden prövar numera ändamålet med blockhyran, inte de enskilda avtalsvillkoren.',
      'Andrahandshyresgäst kan inte kräva förstahandskontrakt om uthyrningen understiger ett år; efter ett år kan besittningsskydd börja gälla.',
      'Privatuthyrningslagen kan nu omfatta uthyrning av upp till två fristående bostäder; skatteklassificeringen är en separat bedömning.',
      'Bostadsbyggandet väntas öka från cirka 30 900 påbörjade bostäder 2025 till 37 000 under 2026, enligt Byggfakta.',
    ],
    faq: [
      {
        q: 'Är de nya reglerna tvingande från 1 juli 2026?',
        a: 'Ja, lagändringarna träder i kraft den 1 juli 2026. Befintliga avtal fortsätter att gälla, men nya avtal måste följa det nya regelverket.',
      },
      {
        q: 'Kan vi hyra färre än tre lägenheter som företagsbostäder?',
        a: 'Färre än tre lägenheter klassas inte som blockhyra. Företag kan i stället hyra en eller två lägenheter från en privatperson enligt privatuthyrningslagen, eller från en professionell fastighetsägare enligt vanliga hyresregler.',
      },
      {
        q: 'Måste vi som företag ha tillstånd från hyresnämnden?',
        a: 'Vid blockhyra är det fastighetsägaren som ansöker om tillstånd, och hyresnämnden prövar ändamålet med blockhyran. Som företag behöver ni samarbeta med fastighetsägaren för att säkerställa att tillstånd söks och beviljas.',
      },
      {
        q: 'Vad händer om en anställd vill bo kvar efter projektets slut?',
        a: 'Andrahandshyresgäst kan inte kräva förstahandskontrakt om uthyrningen understiger ett år, men efter ett år kan besittningsskydd börja gälla. Ha därför tydliga tidsbegränsade avtal och kommunicera detta till de anställda.',
      },
      {
        q: 'Hur beskattas företagsbostäder?',
        a: 'Förmånsvärdet av fri bostad kan bli skattepliktigt för den anställde, medan arbetsgivarens avdragsrätt beror på omständigheterna. För privatuthyrning anger Skatteverket ett schablonavdrag på högst 40 000 kr per bostad och år.',
      },
    ],
    en: {
      slug: 'corporate-housing-sweden-new-rules-july-2026',
      keyTakeaways: [
        'In May 2026, the Riksdag (the Swedish Parliament) passed the government bill \'En mer flexibel hyresmarknad\' (A More Flexible Rental Market); the legislative changes for corporate housing take effect on July 1, 2026.',
        'Blockhyra (block rental) requires at least three apartments; hyresnämnden (the Rent Tribunal) now reviews the purpose of the block rental, not the individual contract terms.',
        'A subtenant cannot claim a first-hand lease if the rental period is shorter than one year; after one year, besittningsskydd (security of tenure) may start to apply.',
        'Privatuthyrningslagen (the Private Rental Act) can now cover up to two separately rented homes; tax classification is assessed separately.',
        'Housing construction is expected to increase from around 30,900 housing starts in 2025 to 37,000 in 2026, according to Byggfakta.',
      ],
      faq: [
        {
          q: 'Are the new rules mandatory from July 1, 2026?',
          a: 'Yes, the legislative changes take effect on July 1, 2026. Existing agreements remain valid, but new agreements must comply with the new rules.',
        },
        {
          q: 'Can we rent fewer than three apartments as corporate housing?',
          a: 'Fewer than three apartments does not count as blockhyra (block rental). Companies can instead rent one or two homes from a private individual under privatuthyrningslagen (the Private Rental Act), or from a professional property owner under regular tenancy rules.',
        },
        {
          q: 'Do we as a company need a permit from the Rent Tribunal?',
          a: 'With block rental, it is the property owner who applies for the permit, and hyresnämnden (the Rent Tribunal) reviews the purpose of the block rental. As a company, you need to work with the property owner to ensure the permit is applied for and granted.',
        },
        {
          q: 'What happens if an employee wants to stay on after the project ends?',
          a: 'A subtenant cannot claim a first-hand lease if the rental period is shorter than one year, but after one year security of tenure may start to apply. Use clearly time-limited agreements and communicate this to your employees.',
        },
        {
          q: 'How is corporate housing taxed?',
          a: 'The benefit value of free housing may be taxable for the employee, while the employer\'s right to deduct the cost depends on the circumstances. The Swedish Tax Agency states a maximum standard deduction of SEK 40,000 per home and year for private rentals.',
        },
      ],
    },
    sources: RENTAL_REFORM_SOURCES,
  },
  {
    slug: 'elnatsutbyggnad-nordsyd-personalboende-guide-2026',
    title: {
      sv: 'Elnätsutbyggnaden NordSyd 2026–2035: var behövs personalboende för kraftledningsprojekten?',
      en: 'Sweden\'s NordSyd Grid Expansion 2026–2035: Where Worker Accommodation Will Be Needed',
      pl: 'Rozbudowa sieci NordSyd 2026–2035: gdzie będzie potrzebne zakwaterowanie dla monterów?',
    },
    description: {
      sv: 'Svenska kraftnät investerar 180 miljarder kr i stamnätet till 2035. Se vilka regioner som behöver personalboende för elmontörer.',
      en: 'Svenska kraftnät invests SEK 180bn in the grid by 2035. See which regions will need worker accommodation for grid crews.',
      pl: 'Svenska kraftnät zainwestuje 180 mld SEK w sieć do 2035 r. Sprawdź, gdzie będzie potrzebne zakwaterowanie dla monterów.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-07-15',
    category: 'Analys',
    tags: ['elnät', 'kraftledningar', 'personalboende', 'Svenska kraftnät', 'NordSyd'],
    readingTime: 9,
    audience: 'foretag',
    keyTakeaways: [
      'Satsningen omfattar cirka 180 miljarder kronor under perioden 2026–2035 för stamnätet.',
      'NordSyd kostar över 100 miljarder kronor och berör åtta län: Västernorrland, Jämtland, Gävleborg, Dalarna, Värmland, Västmanland, Uppsala och Stockholm.',
      'Investeringstakten ökar från 9 miljarder kronor 2025 till 20 miljarder kronor per år 2026 och 2027.',
      'Överföringskapaciteten mellan elområde 2 och 3 ska öka från 7 300 MW till cirka 10 500 MW när NordSyd är klart i slutet av 2030-talet.',
      'Branschen bedöms behöva 100 000 nya tekniker och ingenjörer de kommande tio åren för energiomställningen.',
    ],
    faq: [
      {
        q: 'Vilka regioner påverkas mest av elnätsutbyggnaden 2026–2035?',
        a: 'Störst byggvolym väntas i NordSyd-länen (Västernorrland, Jämtland, Gävleborg, Dalarna, Värmland, Västmanland, Uppsala och Stockholm), men även Norrbotten, Västerbotten, Skåne och Gotland har egna stora investeringsprogram.',
      },
      {
        q: 'När behöver entreprenörer säkra personalboende inför ett kraftledningsprojekt?',
        a: 'Boende bör bokas redan i anbudsskedet, innan upphandling avgörs, eftersom lokalt boendeutbud i glesbygd ofta är begränsat och konkurrensen kan vara hög under intensiva byggperioder.',
      },
      {
        q: 'Vilka yrkesgrupper behöver boende längs kraftledningskorridorerna?',
        a: 'Linjemontörer, ställverkstekniker, byggledare, projektledare samt konsulter inom miljö, geoteknik och arkeologi rör sig längs korridorerna under olika projektfaser.',
      },
      {
        q: 'Hur snabbt kan StayOnSite ta fram en boendeplan för ett kraftledningsprojekt?',
        a: 'Man återkommer oftast inom ett par timmar och kan i regel presentera en konkret boendeplan inom 24 timmar från första kontakt.',
      },
    ],
  },
  {
    slug: 'kriminalvarden-anstaltsbygge-personalboende-2026',
    title: {
      sv: 'Kriminalvårdens fängelseutbyggnad: så påverkas behovet av personalboende',
      en: 'Sweden\'s Prison Expansion: Growing Demand for Worker Accommodation',
      pl: 'Rozbudowa więzień w Szwecji: rosnące zapotrzebowanie na zakwaterowanie pracowników',
    },
    description: {
      sv: 'Kriminalvården bygger ut med tusentals nya platser på ~50 orter. Så säkrar byggföretag personalboende till projekten.',
      en: 'Sweden\'s prison system is expanding at ~50 sites nationwide. Here\'s how construction firms secure worker housing.',
      pl: 'System więzienny w Szwecji rozbudowuje się w ~50 lokalizacjach. Jak firmy budowlane zapewniają zakwaterowanie pracownikom.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-07-22',
    category: 'Analys',
    tags: ['kriminalvården', 'anstaltsbygge', 'personalboende', 'byggprojekt', 'infrastruktur'],
    readingTime: 8,
    audience: 'foretag',
    keyTakeaways: [
      'Kriminalvården planerar cirka 11 000 nya fasta platser på tio år, till totalt cirka 19 500 platser – mer än en fördubbling.',
      'I april 2026 beslutade regeringen om nya hyresavtal för Södertälje, Karlskoga, Hisingen, Värnamo, Trelleborg och Västervik.',
      'Anstalt Trelleborg blir cirka 110 000 kvadratmeter, med byggstart 2026 och drift från cirka 2030–2031, och sysselsätter uppemot 1 000 medarbetare vid spadtaget.',
      'Kristianstad Vä:s andra etapp ger cirka 400 nya platser, vilket totalt för båda etapperna ger cirka 600 platser.',
      'Flera hyresavtal löper på 25 år, medan Västerviks avtal gäller i 18 år och 7 månader med tillträde 2026.',
    ],
    faq: [
      {
        q: 'Hur många nya anstaltsplatser planeras totalt i Sverige?',
        a: 'Kriminalvården planerar omkring 11 000 nya fasta platser under en tioårsperiod, vilket mer än fördubblar dagens kapacitet, med utbyggnad etappvis fram mot mitten av 2030-talet.',
      },
      {
        q: 'Vilka orter är mest aktuella just nu?',
        a: 'Trelleborg, Värnamo, Södertälje, Karlskoga, Hisingen och Västervik ingår i ett samlat regeringsbeslut om nya hyresavtal, medan Kristianstad/Vä byggs ut i separata etapper.',
      },
      {
        q: 'Varför räcker inte lokal arbetskraft till dessa projekt?',
        a: 'Anstalter i högre säkerhetsklass kräver specialistkompetens som sällan finns på mindre orter, och byggtiderna är ofta fyra till sex år, vilket kräver en stabil, inflyttad arbetsstyrka.',
      },
      {
        q: 'Hur bör byggföretag planera personalboende för säkerhetsklassade projekt?',
        a: 'Planeringen bör ske redan i anbudsskedet, med hänsyn till hela byggtiden, bostadsmarknadens begränsningar och eventuella krav på bakgrundskontroller för boendeplatser nära byggarbetsplatsen.',
      },
    ],
  },
  {
    slug: 'vad-kostar-personalboende-sverige-2026-verkliga-priser',
    title: {
      sv: 'Vad kostar personalboende i Sverige 2026? Verkliga priser stad för stad',
      en: 'What Does Worker Accommodation in Sweden Cost in 2026? Real Prices City by City',
      pl: 'Ile kosztuje zakwaterowanie pracownicze w Szwecji 2026? Prawdziwe ceny miasto po mieście',
    },
    description: {
      sv: 'Faktiska priser ur vår portfölj: 38 objekt i juli 2026. Snittpris per bäddplats, hela hus stad för stad och vad som driver priset.',
      en: 'Actual prices from our portfolio: 38 properties in July 2026. Average price per bed, whole houses city by city and what drives the price.',
      pl: 'Rzeczywiste ceny z naszego portfela: 38 obiektów w lipcu 2026. Średnia cena za łóżko i całe domy miasto po mieście.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-07-28',
    category: 'Analys',
    tags: ['personalboende', 'priser', 'företagsbostäder', 'kostnadsjämförelse', 'budget'],
    readingTime: 6,
    audience: 'foretag',
    keyTakeaways: [
      'Snittpriset per bäddplats i StayOnSites bestånd är cirka 7 000 kr per månad (38 objekt, juli 2026); instegspriset är 5 900 kr per person och månad.',
      'Ett helt möblerat hus för ett arbetslag på 5–7 personer kostar typiskt 28 000–42 000 kr per månad i svenska industristäder.',
      'Kiruna är dyrast per bäddplats (ca 8 000 kr/mån) drivet av gruvnäringen och stadsomvandlingen; Luleå och Mönsterås ligger runt 6 100 kr.',
      'Motsvarande hotellboende utanför storstäderna kostar 21 000–30 000 kr per person och månad — tre till fyra gånger priset för en bäddplats i personalboende.',
      'Räkneexempel: 6 montörer i Kiruna i 5 månader kostar ca 185 000 kr i ett helt hus mot ca 810 000 kr på hotell.',
    ],
    faq: [
      {
        q: 'Vad kostar personalboende per person och månad?',
        a: 'Från 5 900 kr per person och månad. Snittet i StayOnSites bestånd är cirka 7 000 kr per bäddplats (38 objekt, juli 2026), och priset per person sjunker med antalet bäddar i boendet.',
      },
      {
        q: 'Varför är Kiruna dyrast per bäddplats?',
        a: 'Efterfrågan från gruvnäringen och stadsomvandlingen är hög samtidigt som utbudet av större bostäder är begränsat. Snittet i Kiruna ligger runt 8 000 kr per bäddplats mot cirka 6 100 kr i Luleå och Mönsterås.',
      },
      {
        q: 'Vad ingår i hyran?',
        a: 'Typiskt möblering, el, värme, vatten och wifi. Sängkläder, löpande städning och annan service avtalas separat utifrån projektets förutsättningar.',
      },
      {
        q: 'Är det billigare att hyra ett helt hus än enskilda bäddplatser?',
        a: 'Ja, nästan alltid. Ett hus med sex till åtta bäddar ger lägst kostnad per person och håller ihop teamet på ett ställe, vilket underlättar vid skiftgång och samåkning.',
      },
    ],
  },
  {
    slug: 'lagenhetshotell-eller-foretagsbostad-2026',
    title: {
      sv: 'Lägenhetshotell eller företagsbostad? Så väljer ni rätt 2026',
      en: 'Aparthotel or Corporate Housing? How to Choose in 2026',
      pl: 'Aparthotel czy mieszkanie firmowe? Jak wybrać w 2026',
    },
    description: {
      sv: 'Skillnaden mellan lägenhetshotell och företagsbostad: priser, avtal, kök och parkering. Med räkneexempel för ett montörsteam på 6 personer.',
      en: 'The difference between aparthotels and corporate housing: prices, contracts, kitchens and parking. With a worked example for a crew of 6.',
      pl: 'Różnica między aparthotelem a mieszkaniem firmowym: ceny, umowy, kuchnie i parking. Z przykładem dla ekipy 6 osób.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-07-28',
    updatedDate: '2026-10-27',
    category: 'Guide',
    tags: ['lägenhetshotell', 'företagsbostäder', 'korttidsboende', 'longstay', 'kostnadsjämförelse'],
    readingTime: 6,
    audience: 'foretag',
    keyTakeaways: [
      'Priser och villkor varierar. Jämför offerter per person och månad för den period och de tjänster ni behöver.',
      'Utbudet av lägenhetshotell och företagsbostäder varierar mellan orter. Jämför tillgänglighet, restid och villkor för de datum ni behöver.',
      'Räkneexempel med antagna priser: 6 montörer i 4 månader kostar 168 000 kr i ett helt hus mot 336 000 kr på lägenhetshotell.',
      'StayOnSite hyr ut från tre månader. Jämför hyresperiod, antal personer, läge och service när ni väljer boende.',
      'Kök, tvätt, parkering och städning varierar mellan boenden. Kontrollera vad som ingår innan ni bokar.',
    ],
    faq: [
      {
        q: 'Är lägenhetshotell och företagslägenhet samma sak?',
        a: 'Nej. Ett lägenhetshotell är ett hotellkoncept med möblerade lägenheter. En företagslägenhet är en möblerad bostad som hyrs till ett företag. Pris, service och hyresperiod kan skilja sig mellan alternativen.',
      },
      {
        q: 'Finns lägenhetshotell i mindre städer?',
        a: 'Ja, det kan finnas även på mindre orter. Utbud och lediga datum varierar, så jämför lägenhetshotell med företagsbostäder utifrån arbetsplats, antal personer, hyresperiod och vad som ingår.',
      },
      {
        q: 'Vad är billigast för ett team på sex personer eller fler?',
        a: 'I vårt räkneexempel blir ett hyrt hus billigare för sex personer. Den faktiska kostnaden beror på tillgänglighet, hyresperiod, rum och service, så jämför offerter för ert projekt.',
      },
      {
        q: 'Ingår städning i en företagsbostad?',
        a: 'Det varierar mellan bostäder och leverantörer. Kontrollera i offerten om slutstädning eller löpande städning ingår och om det finns tillägg.',
      },
    ],
  },
  {
    slug: 'nya-byggregler-juli-2026-ombyggnad-personalboende',
    title: {
      sv: 'Nya byggregler från juli 2026: Så påverkas ombyggnad till personalboende',
      en: 'New Building Regulations July 2026: Impact on Converting Property to Worker Housing',
      pl: 'Nowe przepisy budowlane od lipca 2026: Wpływ na przebudowę na zakwaterowanie pracownicze',
    },
    description: {
      sv: 'Boverkets nya byggregler ersatte BBR fullt ut 1 juli 2026. Så påverkar det dig som vill bygga om till blockhyra.',
      en: 'Boverket\'s new building rules fully replaced BBR on July 1, 2026. How this affects converting property for block rental.',
      pl: 'Nowe przepisy Boverket zastąpiły BBR od 1 lipca 2026. Jak to wpływa na przebudowę na najem blokowy.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-07-29',
    category: 'Lagstiftning',
    tags: ['byggregler', 'BBR', 'brandskydd', 'ombyggnad', 'blockhyra'],
    readingTime: 7,
    audience: 'husagare',
    keyTakeaways: [
      'Från 1 juli 2026 gäller Boverkets nya byggregler fullt ut - övergångsperioden med BBR/EKS avslutades 30 juni 2026',
      'Energikraven ligger kvar i gamla BBR (BBR 31) fram till 1 oktober 2026, som enda undantag',
      'Ändrad användning, t.ex. förråd till sovrum, utlöser nya krav på utrymning och tätning av brandcellsgränser',
      'Byggnader utan avstånd på minst åtta meter kräver brandteknisk konstruktion som brandcellsgräns eller brandvägg',
      'Beslut om lov meddelat före 1 juli 2026 med val av äldre regler gäller även vid startbesked efter detta datum',
    ],
    faq: [
      {
        q: 'Måste jag följa de nya byggreglerna om jag redan har bygglov?',
        a: 'Nej, inte nödvändigtvis. Om beslutet om lov meddelades före 1 juli 2026 och äldre regler valdes då gäller de även vid startbeskedet. För nya ansökningar gäller enbart det nya regelverket.',
      },
      {
        q: 'Räcker det att åtgärden är bygglovsbefriad för att slippa brandkrav?',
        a: 'Nej. En bygglovsbefriad åtgärd är inte detsamma som regelbefriad. Brandskydd, ventilation och VA-installationer är i regel fortsatt anmälningspliktiga.',
      },
      {
        q: 'Vad händer med energikraven efter 1 oktober 2026?',
        a: 'Fram till dess ligger energikraven kvar i gamla BBR. Efter 1 oktober 2026 väntas en ny grundförfattning för energihushållning träda i kraft, samordnad med EU:s direktiv om byggnaders energiprestanda.',
      },
      {
        q: 'Kan jag bygga om ett garage till boenderum för uthyrning till byggpersonal?',
        a: 'Ja, men det räknas som ändrad användning och utlöser krav på bland annat utrymningsvägar, brandcellsgränser, ventilation och ofta våtrumslösningar.',
      },
    ],
  },
  {
    slug: 'byggavtalet-boendestandard-krav-personalboende-2026',
    title: {
      sv: 'Boendestandard i Byggavtalet 2026: Vad krävs av personalboendet?',
      en: 'Housing Standards in Sweden\'s Construction Agreement 2026: What\'s Required?',
      pl: 'Standard zakwaterowania w Byggavtalet 2026: Czego wymaga umowa branżowa?',
    },
    description: {
      sv: 'Byggavtalet ställer krav på fri logi och boendestandard. Så vet byggföretag om personalboendet uppfyller kollektivavtalets krav 2026.',
      en: 'The Swedish Byggavtalet sets rules for free lodging and housing standards. A practical guide for construction companies in 2026.',
      pl: 'Byggavtalet określa wymogi dot. zakwaterowania pracowników. Praktyczny przewodnik dla firm budowlanych na 2026 rok.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-08-05',
    category: 'Guide',
    tags: ['byggavtalet', 'boendestandard', 'kollektivavtal', 'personalboende', 'traktamente'],
    readingTime: 9,
    audience: 'foretag',
    keyTakeaways: [
      'Från 1 januari 2026 höjs högsta skattefria traktamentet från 435 kr till 450 kr per dag',
      'Om arbetsgivaren tillhandahåller fri logi reduceras traktamentet med 35 procent',
      'Rätt till traktamente eller fri logi gäller vid mer än 70 km mellan bostad och arbetsplats med övernattning',
      'Enkelrum bör enligt Byggnads rekommendationer vara minst 8,5 kvadratmeter, och man ska inte behöva dela rum',
      'Matplats ska vara minst 1,2 kvadratmeter per person och sängen minst 80×200 cm',
    ],
    faq: [
      {
        q: 'Måste arbetsgivaren alltid erbjuda fri logi enligt Byggavtalet?',
        a: 'Nej, arbetsgivaren kan istället betala fullt traktamente och låta arbetstagaren ordna eget boende. Väljer man fri logi ska traktamentet reduceras enligt avtalets regler och boendet måste hålla kollektivavtalets standard.',
      },
      {
        q: 'Vad händer om personalboendet inte håller rätt standard?',
        a: 'Arbetstagaren kan ha rätt till kompensation i form av förrättningstillägg, vilket gör bristande standard till en direkt extra kostnad för arbetsgivaren.',
      },
      {
        q: 'Gäller samma boendekrav vid korta och långa uppdrag?',
        a: 'Grundkraven på rum, hygienutrymmen och matlagningsmöjligheter gäller oavsett uppdragets längd, men vid varaktig omplacering tillkommer särskilda regler om tillfällig bostad.',
      },
      {
        q: 'Kan flera anställda dela boende för att sänka kostnaden?',
        a: 'Delat boende är tillåtet i gemensamhetsutrymmen, men varje arbetstagare har rätt till ett eget sovrum om inget annat överenskommits, annars riskerar det förrättningstillägg.',
      },
    ],
  },
  {
    slug: 'vinteruthyrning-montorer-guide-2026',
    title: {
      sv: 'Vinteruthyrning till montörer 2026 – så förbereder du fastigheten för kalla månader',
      en: 'Winter Rental to Construction Workers 2026 – Preparing Your Property for Cold Months',
      pl: 'Wynajem zimowy dla monterów 2026 – jak przygotować nieruchomość na zimne miesiące',
    },
    description: {
      sv: 'Praktisk guide för husägare som vill hyra ut till byggföretag under höst och vinter – värme, snöröjning, avtal och pris.',
      en: 'Practical guide for homeowners renting to construction firms in autumn/winter – heating, snow, contracts and pricing.',
      pl: 'Praktyczny przewodnik dla właścicieli domów wynajmujących firmom budowlanym jesienią i zimą – ogrzewanie, odśnieżanie, umowy.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-08-12',
    category: 'Tips',
    tags: ['vinteruthyrning', 'personalboende', 'husägare', 'fastighetsförberedelse', 'byggföretag'],
    readingTime: 7,
    audience: 'husagare',
    keyTakeaways: [
      'I januari ökade antalet arbetslösa byggjobbare till högsta nivån på 16 år, delvis på grund av vargavintern 2025/2026.',
      'Att sänka innetemperaturen med en grad minskar energianvändningen för uppvärmning med ungefär fem procent.',
      'Traktamentsbeloppet är 450 kr per dag från och med den 1 januari 2026.',
      'Elprisprognos kv1 2026 (exkl. moms): SE1 39 öre/kWh, SE2 34 öre/kWh, SE3 72 öre/kWh, SE4 83 öre/kWh.',
    ],
    faq: [
      {
        q: 'Hur lång framförhållning behöver jag som fastighetsägare inför vintersäsongen?',
        a: 'Börja förberedelserna redan under tidig höst, särskilt om fastigheten har historik av frostkänsliga installationer. Snöröjningsavtal och kontroll av värmesystem bör vara klara innan de första kalla nätterna.',
      },
      {
        q: 'Vad ingår vanligtvis i ett vinterboende för montörer?',
        a: 'Vanligtvis ingår fungerande uppvärmning, snöröjd framkomlighet, belysning vid entréer och tydliga rutiner för elkostnad, men exakt omfattning avtalas per projekt.',
      },
      {
        q: 'Hur undviker jag frusna rör om fastigheten står tom mellan uthyrningar?',
        a: 'Håll aldrig en fastighet kallare än cirka 15 grader i utrymmen med vattenledningar, och se till att någon går igenom fastigheten regelbundet för att upptäcka läckor tidigt.',
      },
      {
        q: 'Bör jag ha rörligt eller bundet elavtal under vintersäsongen?',
        a: 'Det beror på elområde och riskvilja, eftersom priserna kan skilja sig avsevärt mellan till exempel SE1 och SE4 under en kall vinter, och det är viktigt att avtala tydligt om hur elkostnaden hanteras.',
      },
    ],
  },
  {
    slug: 'forsvarssatsning-2026-personalboende-byggforetag-guide',
    title: {
      sv: 'Försvarssatsningen 2026: personalboende vid militära projekt',
      en: 'Sweden\'s 2026 Defense Buildup: What Construction Companies Need to Know About Worker Housing',
      pl: 'Zbrojenia Szwecji 2026: co firmy budowlane muszą wiedzieć o zakwaterowaniu pracowników',
    },
    description: {
      sv: 'Försvarsanslagen ökar 18% 2026. Se hur byggföretag som vill vinna försvarskontrakt bör planera personalboende.',
      en: 'Defense spending rises 18% in 2026. Learn how construction firms should plan worker housing for defense contracts.',
      pl: 'Wydatki na obronę rosną o 18% w 2026. Jak firmy budowlane planują zakwaterowanie pracowników przy kontraktach obronnych.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-08-19',
    category: 'Analys',
    tags: ['försvarssatsning', 'fortifikationsverket', 'personalboende', 'infrastrukturkontrakt', 'byggkontrakt'],
    readingTime: 8,
    audience: 'foretag',
    keyTakeaways: [
      'Försvarsanslagen ökar med 26,6 miljarder kr i budgetpropositionen för 2026 – en ökning med 18 % jämfört med 2025, totalt 175 miljarder kr.',
      'Försvarsutgifterna väntas motsvara 2,8 % av BNP 2026, 3,1 % av BNP från 2028, och Natos mål är 3,5 % av BNP till 2030.',
      'I juni 2025 enades alla riksdagspartier om en historisk försvarsutbyggnad för att nå Natos nya 3,5-procentsmål till 2030.',
      'Enligt säkerhetsskyddslagen (2018:585) krävs säkerhetsprövning och registerkontroll via Säkerhetspolisen för befattningar i säkerhetsklass 1–3.',
      'Regeringens mål är att halvera byggtiden för militära anläggningar, enligt infrastrukturminister Andreas Carlson.',
    ],
    faq: [
      {
        q: 'Vilka byggföretag berörs av försvarssatsningen 2026?',
        a: 'Främst entreprenörer och underentreprenörer som bygger flygbaser, garnisoner och övningsfält, samt el- och VVS-installationsföretag. Även byggföretag utanför försvarsprojekt påverkas genom konkurrensen om samma yrkesgrupper.',
      },
      {
        q: 'Måste alla som jobbar på ett försvarsprojekt säkerhetsprövas?',
        a: 'Inte alla, men alla som kan komma i kontakt med säkerhetskänsliga uppgifter ska säkerhetsprövas enligt säkerhetsskyddslagen, och vissa befattningar kräver dessutom registerkontroll hos Säkerhetspolisen. Omfattningen avgörs av projektets och rollens säkerhetsklass.',
      },
      {
        q: 'Hur påverkar snabbare tillståndsprocesser boendeplaneringen?',
        a: 'Om regeringens mål att halvera byggtiden genomförs kan byggstarter komma med kortare varsel än idag. Boendelösningar behöver därför vara förhandlade och redo att aktiveras snabbt, inte planeras efter att bygglov är klart.',
      },
      {
        q: 'Hur snabbt kan StayOnSite ta fram en boendeplan för ett försvarsprojekt?',
        a: 'StayOnSite återkommer oftast inom ett par timmar och tar fram en boendeplan inom 24 timmar efter första kontakt. Det gör det möjligt att ha en lösning klar redan när anbudet lämnas.',
      },
    ],
  },
  {
    slug: 'aurora-village-lulea-storsta-personalboende-sverige-2026',
    title: {
      sv: 'Aurora Village i Luleå: Vad Sveriges största personalboende betyder för branschen',
      en: 'Aurora Village in Luleå: What Sweden\'s Largest Worker Accommodation Means for the Industry',
      pl: 'Aurora Village w Luleå: Co największe zakwaterowanie pracownicze w Szwecji oznacza dla branży',
    },
    description: {
      sv: 'Aurora Village i Luleå blir Sveriges största personalboende med plats för 2000 personer. Så påverkar trenden marknaden 2026.',
      en: 'Aurora Village in Luleå becomes Sweden\'s largest worker accommodation for 2,000 people. How the trend affects the 2026 market.',
      pl: 'Aurora Village w Luleå to największe zakwaterowanie pracownicze w Szwecji dla 2000 osób. Wpływ trendu na rynek 2026.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-08-26',
    category: 'Analys',
    tags: ['Aurora Village', 'Luleå', 'SSAB', 'personalboende', 'grön omställning', 'storskaligt boende'],
    readingTime: 8,
    audience: 'bada',
    keyTakeaways: [
      'Aurora Village på Storporsön, Luleå, ska rymma cirka 2 000 boenderum på 130 000 kvadratmeter fördelat på 39 byggnader.',
      'Första etappen med 500 bostäder ska stå klar våren 2026, med SSAB som uppdragsgivare.',
      'Adapteo bygger och äger fastigheterna, Strawberry Living driver anläggningen, Bjerking sköter projektering och Tengbom inredningskonceptet.',
      'SSAB:s omställning innebär att bolaget går från att stå för sju procent av Sveriges CO2-utsläpp till noll.',
      'Bygginvesteringarna väntas öka med fyra procent per år under 2026 och 2027, en sammantagen ökning på drygt åtta procent.',
    ],
    faq: [
      {
        q: 'Hur stort är Aurora Village jämfört med andra personalboenden i Sverige?',
        a: 'Aurora Village är Sveriges största personalboende med cirka 2 000 boenderum, en skala som motsvarar Nordens största hotell sett till antal rum, och är betydligt större än tidigare projekt i städer som Stockholm, Göteborg eller Malmö.',
      },
      {
        q: 'Vem bygger och driver Aurora Village?',
        a: 'Fastigheterna byggs och ägs av Adapteo, driften sköts av Strawberry Living, projekteringen har gjorts av Bjerking och inredningskonceptet av Tengbom.',
      },
      {
        q: 'Betyder Aurora Village att efterfrågan på mindre personalboende-lösningar minskar?',
        a: 'Nej, stora byggprojekt och industrietableringar sker på fler orter än Luleå och många företag behöver fortfarande flexibla lösningar för mindre team eller kortare uppdrag, vilket snarare höjer standardförväntningarna på hela marknaden.',
      },
      {
        q: 'Vad kan mindre boendebolag lära sig av projektet?',
        a: 'Vikten av tydliga avtal, transparent prissättning och genomtänkt service, utan att någonsin lova "allt ingår" – det som faktiskt ingår i hyran bör alltid specificeras per projekt.',
      },
    ],
  },
  {
    slug: 'laddstationer-personalboende-husagare-guide-2026',
    title: {
      sv: 'Laddstationer vid personalboende: Guide för husägare 2026',
      en: 'EV Charging at Worker Housing: A Property Owner\'s Guide 2026',
      pl: 'Stacje ładowania przy mieszkaniach dla pracowników: przewodnik dla właścicieli 2026',
    },
    description: {
      sv: 'Så installerar du laddstationer vid personalboende: bidrag, nya byggregler och vad byggföretag kräver 2026.',
      en: 'How to install EV charging at worker housing: grants, new building rules and what construction firms require in 2026.',
      pl: 'Jak zainstalować stacje ładowania przy mieszkaniach dla pracowników: dotacje, nowe przepisy i wymagania firm budowlanych 2026.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-09-02',
    category: 'Tips',
    tags: ['laddstation', 'elbil', 'husägare', 'blockhyra', 'fastighet'],
    readingTime: 7,
    audience: 'husagare',
    keyTakeaways: [
      'Boverkets nya föreskrifter BFS 2026:4 träder i kraft 1 juli 2026, med retroaktiva krav på befintliga lokalbyggnader från 1 januari 2027.',
      'Befintliga lokalbyggnader med fler än 20 p-platser måste välja tomrör till 50 % av platserna eller minst en laddpunkt per 10 platser.',
      'Ladda bilen-bidraget från Naturvårdsverket täcker upp till 15 000 kr per laddpunkt, men gäller endast företag och BRF, inte privatpersoner.',
      'Grönt avdrag ger privata husägare 50 procent skattereduktion på arbete och material, med tak på 50 000 kr per person och år.',
      'Hela processen från projektering till driftsättning av laddinfrastruktur tar normalt 6–9 månader.',
    ],
    faq: [
      {
        q: 'Måste jag installera laddstation för att hyra ut till byggföretag?',
        a: 'Det finns inget generellt lagkrav för privata husägare idag, men allt fler byggföretag ställer det som praktiskt krav vid blockhyra. En laddstation ökar chansen att bli förstahandsval vid upphandling av personalboende.',
      },
      {
        q: 'Kan jag få både Grönt avdrag och Ladda bilen-bidraget?',
        a: 'Nej, man väljer det stöd som passar situationen. Grönt avdrag gäller privatpersoner som installerar i egen bostad, medan Ladda bilen-bidraget riktar sig till företag, BRF:er och organisationer.',
      },
      {
        q: 'Vad händer om jag väntar med installationen till 2027?',
        a: 'Om fastigheten omfattas av de retroaktiva kraven i BFS 2026:4 riskerar man att stå utan godkänd laddinfrastruktur när kravet träder i kraft 1 januari 2027. Eftersom processen ofta tar 6–9 månader är det klokt att påbörja planeringen i god tid.',
      },
      {
        q: 'Behöver varje hyresgäst en egen mätare?',
        a: 'Ja, vid uthyrning till flera hyresgäster eller ett byggföretag med flera fordon bör varje laddpunkt vara förberedd för individuell elmätning så att förbrukningen kan debiteras korrekt per fordon eller hyresgäst.',
      },
    ],
  },
  {
    slug: 'forbered-hus-boden-foretagets-arbetslag-2026',
    title: {
      sv: 'Förbered ditt hus i Boden för företagets arbetslag: möblering, inventarielista och boendekrav 2026',
      en: 'Preparing your house in Boden for a company work crew: furnishing, inventory list and practical requirements 2026',
      pl: 'Przygotowanie domu w Boden dla ekipy pracowników firmy: umeblowanie, lista inwentarzowa i wymagania 2026',
    },
    description: {
      sv: 'Så möblerar och utrustar du ditt hus i Boden för uthyrning till byggföretag – praktisk inventarielista och checklista 2026.',
      en: 'How to furnish and equip your house in Boden for rental to construction companies – practical inventory checklist 2026.',
      pl: 'Jak umeblować i wyposażyć dom w Boden na wynajem dla firm budowlanych – praktyczna lista inwentarzowa 2026.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-10-14',
    category: 'Tips',
    tags: ['Boden', 'möblering', 'inventarielista', 'husägare', 'personalboende'],
    readingTime: 8,
    audience: 'husagare',
    keyTakeaways: [
      'Det finns inget generellt minimiantal sängplatser som gäller för alla arbetslag — kravet styrs av den aktuella förfrågan',
      'Bodens kommuns artikel från januari 2024 beskriver entreprenörsbostäder kopplade till H2 Green Steel, där service och transporter planerades tillsammans med boendet',
      'Arbetsmiljöverkets AFS 2023:12 om utformning av arbetsplatser behandlar hur personalutrymmen ska anpassas till verksamhet och antal användare',
      'StayOnSite är grundat 2016 och erbjuder 0 % avgift för husägare, garanterad hyra och en boendeplan inom 24 timmar',
      'Varje person behöver en egen säng, inte bara en soffa, även om delade sovrum ofta accepteras',
    ],
    faq: [
      {
        q: 'Hur många sängplatser behöver huset ha för att vara intressant för ett byggföretag?',
        a: 'Det beror på företagets aktuella förfrågan. Ange antal egna sängar, sovrum med egen dörr och gemensamma ytor, så företaget kan bedöma om huset passar. Det finns inget generellt minimiantal som gäller för alla projekt.',
      },
      {
        q: 'Måste jag möblera huset helt själv, eller kan byggföretaget ta med egna möbler?',
        a: 'De flesta byggföretag föredrar ett färdigmöblerat hus eftersom det minskar logistiken för dem. Vanligtvis ingår grundmöblering, köksutrustning och tvättmöjlighet, men exakt omfattning avtalas per projekt.',
      },
      {
        q: 'Hur viktigt är snöröjning för uthyrning i Boden vintertid?',
        a: 'Mycket viktigt. Ett hus med dålig vinterframkomlighet riskerar att försena hela arbetslaget, vilket gör att företag ofta frågar om snöröjning redan vid första kontakten.',
      },
      {
        q: 'Hur förbereder jag huset för ett arbetslag som arbetar i skift?',
        a: 'Stäm av skifttider och rumsfördelning med företaget, visa hur sovrum kan avskiljas från kök och vardagsrum, ordna mörkläggning där det behövs och beskriv hur boendet fungerar när några sover medan andra är vakna.',
      },
    ],
    sources: [
      {
        title: 'artikel från januari 2024 om entreprenörsbostäder',
        publisher: 'Bodens kommun',
        url: 'https://boden.se/samhalle-och-utveckling/samhallsutveckling/bodenxt/bodenxt-nyheter/2024-01-10-byggstart-for-h2-green-steels-entreprenorsbostader',
        checkedDate: '2026-10-14',
      },
      {
        title: 'Bodens kommuns information om snöröjning',
        publisher: 'Bodens kommun',
        url: 'https://boden.se/gator-och-trafik/sopning-och-snorojning/snorojning',
        checkedDate: '2026-10-14',
      },
      {
        title: 'Arbetsmiljöverket – AFS 2023:12 Utformning av arbetsplatser',
        publisher: 'Arbetsmiljöverket',
        url: 'https://www.av.se/arbetsmiljoarbete-och-inspektioner/publikationer/foreskrifter/afs-202312/',
        checkedDate: '2026-10-14',
      },
    ],
  },
  {
    slug: 'foretagsbostader-gavle-rattscentrum-nyhamn-guide-2026',
    title: {
      sv: 'Företagsbostäder i Gävle: Så ordnar byggföretag boende till rättscentrum och Nyhamn',
      en: 'Corporate Housing in Gävle: Securing Worker Accommodation for Major Construction Projects',
      pl: 'Mieszkania firmowe w Gävle: jak zapewnić zakwaterowanie dla dużych projektów budowlanych',
    },
    description: {
      sv: 'Planera företagsbostäder i Gävle utifrån projektet i Kungsbäck och planerna för Nyhamn och dubbelspåret Gävle–Kringlan.',
      en: 'Plan corporate housing in Gävle for the Kungsbäck project and the planned developments in Nyhamn and on the Gävle–Kringlan railway.',
      pl: 'Jak planować zakwaterowanie firmowe w Gävle przy projekcie w Kungsbäck oraz planowanych inwestycjach w Nyhamn i na trasie Gävle–Kringlan.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-10-28',
    updatedDate: '2026-10-28',
    category: 'Guide',
    tags: ['Gävle', 'företagsbostäder', 'projektboende', 'infrastruktur', 'byggprojekt'],
    readingTime: 8,
    audience: 'foretag',
    keyTakeaways: [
      'Rättscentrumet i Kungsbäck planeras omfatta cirka 55 000 kvadratmeter enligt Intea.',
      'Häktet får drygt 180 platser, NCC är huvudentreprenör, och Kriminalvården har tecknat ett 25-årigt hyresavtal med Intea.',
      'Kommunen beskrev 2025 en möjlig anstalt i Ersbo syd som en förstudie; planerna omfattade minst 500 platser och cirka 250 arbetstillfällen.',
      'Nyhamn är en planerad första etapp av Näringen; byggstart beror enligt kommunen på marknaden och behovet av bostäder.',
      'Gävle–Kringlan ingår i transportplanen 2026–2037, men planerna revideras och Trafikverkets projektsida anger ännu ingen ny byggstart.',
    ],
    faq: [
      {
        q: 'När bör byggföretag börja boka personalboende i Gävle?',
        a: 'Börja när arbetsplats, ungefärlig bemanning och datum är kända. Kontrollera projektets aktuella tidsplan och bostädernas tillgänglighet innan ni bokar.',
      },
      {
        q: 'Finns det risk för bostadsbrist i Gävle på grund av de stora projekten?',
        a: 'Det går inte att avgöra från projektplanerna ensamma. Tillgången på möblerade bostäder kan variera med läge och period, så kontrollera alternativ för ert arbetslag innan ni bokar.',
      },
      {
        q: 'Kan man blockhyra bostäder nära både Kungsbäck och Nyhamn samtidigt?',
        a: 'Det kan vara möjligt, beroende på tillgänglighet och företagets behov. Jämför adresser, restid och villkor för varje arbetsplats innan ni väljer en eller flera bostäder.',
      },
      {
        q: 'Vad ingår normalt i en företagsbostad i Gävle?',
        a: 'Det varierar mellan bostäder och avtal. Be om en skriftlig specifikation av möblering, internet, städning och övrig service, samt ansvarsfördelning för skador och försäkring.',
      },
    ],
    sources: [
      {
        title: 'Gävle kommun – Trafikpusslet i Gävle',
        publisher: 'Gävle kommun',
        url: 'https://www.gavle.se/bygga-trafik-och-miljo/detaljplaner-byggprojekt-och-driftinformation/vara-pagaende-och-planerade-projekt/trafikpusslet-i-gavle-stora-infrastruktursatsningar-till-ar-2040/',
        checkedDate: '2026-10-28',
      },
      {
        title: 'Polismyndigheten tilldelar Intea polishusprojekt i Gävle',
        publisher: 'Intea',
        url: 'https://www.intea.se/sv/polismyndigheten-tilldelar-intea-polishusprojekt-i-gavle/',
        checkedDate: '2026-10-28',
      },
      {
        title: 'Byggvärlden',
        publisher: 'byggvarlden.se',
        url: 'https://www.byggvarlden.se/klartecken-for-nytt-hakte/',
        checkedDate: '2026-10-28',
      },
      {
        title: 'Pågående projekt – Häkte Gävle',
        publisher: 'Intea',
        url: 'https://www.intea.se/sv/fastigheter/pagaende-projekt/',
        checkedDate: '2026-10-28',
      },
      {
        title: 'Gävle kommun',
        publisher: 'Gävle kommun',
        url: 'https://www.gavle.se/nyhetergavlekommun/kriminalvarden-utreder-ny-tomt-i-gavle/',
        checkedDate: '2026-10-28',
      },
      {
        title: 'Gävle kommun',
        publisher: 'Gävle kommun',
        url: 'https://www.gavle.se/bygga-trafik-och-miljo/detaljplaner-byggprojekt-och-driftinformation/vara-pagaende-och-planerade-projekt/nyhamn-stadsdelen-som-vagar/',
        checkedDate: '2026-10-28',
      },
      {
        title: 'Gävle–Kringlan, nytt dubbelspår',
        publisher: 'Trafikverket',
        url: 'https://www.trafikverket.se/vara-projekt/projekt-i-gavleborgs-lan/gavlekringlan-axmartavlan-nytt-dubbelspar-ostkustbanan-norra-stambanan-och-bergslagsbanan/',
        checkedDate: '2026-10-28',
      },
      {
        title: 'Gävle–Kringlan i transportplanen 2026–2037',
        publisher: 'Trafikverket',
        url: 'https://www.trafikverket.se/vara-projekt/projekt-i-gavleborgs-lan/gavlekringlan-axmartavlan-nytt-dubbelspar-ostkustbanan-norra-stambanan-och-bergslagsbanan/nyheter-for-gavlekringlan-axmartavlan-nytt-dubbelspar-ostkustbanan/2026/regeringen-inkluderar-gavlekringlan-i-transportplanen-20262037/',
        checkedDate: '2026-10-28',
      },
    ],
  },
  {
    slug: 'hyra-ut-hus-till-foretag-saffle-2026',
    title: {
      sv: 'Hyra ut hus till företag i Säffle 2026 – lönar det sig när VA-satsningen och E45-bygget behöver projektpersonal?',
      en: 'Renting Your House to Companies in Säffle 2026 – Is It Worth It as Water Works and E45 Projects Bring in Project Staff?',
      pl: 'Wynajem domu firmom w Säffle 2026 – czy to się opłaca, gdy modernizacja wodociągów i przebudowa E45 sprowadzają pracowników?',
    },
    description: {
      sv: 'Äger du hus i Säffle? Så hyr du ut till företag med projektpersonal under VA-satsningen och E45-bygget – avtal, skatt, standard och prissättning.',
      en: 'Own a house in Säffle? How to rent it to companies housing project staff during the water works upgrade and E45 rebuild – contracts, tax and standards.',
      pl: 'Masz dom w Säffle? Jak wynająć go firmom dla pracowników projektu przy modernizacji wodociągów i E45 – umowy, podatki, standard.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-11-25',
    category: 'Guide',
    tags: ['Säffle', 'hyra ut hus', 'företagsbostäder', 'projektboende', 'Värmland', 'husägare'],
    readingTime: 8,
    audience: 'husagare',
    keyTakeaways: [
      'VA-satsningen i Säffle och Åmål omfattar 26 delprojekt, varav 14 i Åmåls kommun, med en samlad tidplan för 2026–2029.',
      'Enligt lägesrapporten 28 maj 2026 pågår både produktion (fas 2) och detaljprojektering (fas 1) i flera VA-delprojekt.',
      'Den 24 april 2026 fick E45 Hammar–Valnäs byggstartsbeslut under år 1–3 i planen, vilket innebär klartecken att upphandla byggentreprenaden.',
      'E45 Säffle–Hammar är borttagen ur den nationella planen för infrastrukturen 2026–2037.',
      'Vid uthyrning av småhus ger Skatteverket schablonavdrag på högst 40 000 kr plus 20 % av hyresintäkten, men inte vid uthyrning till egen eller närståendes arbetsgivare eller bolag.',
    ],
    faq: [
      {
        q: 'Hur länge brukar ett företag hyra ett hus i Säffle?',
        a: 'Det beror på projektet. VA-satsningen har en samlad tidplan för 2026–2029, men delprojekten startar och avslutas vid olika tidpunkter, så hyrestiden bestäms i varje enskilt avtal.',
      },
      {
        q: 'Får jag använda schablonavdraget när jag hyr ut till ett företag?',
        a: 'Ja, enligt Skatteverket, om huset är en privatbostad och hyresgästen inte är din egen eller en närståendes arbetsgivare, eller ditt eget eller en närståendes bolag. För småhus är avdraget högst 40 000 kronor plus 20 procent av hyresintäkten.',
      },
      {
        q: 'Kan jag hyra ut mitt fritidshus till projektpersonal?',
        a: 'Ja, om huset fungerar för boende året runt med värme, vatten, tvätt och uppkoppling. Ett fritidshus som bara kan användas på sommaren passar sällan för anläggningsprojekt.',
      },
      {
        q: 'Vad kostar det att hyra ut via StayOnSite?',
        a: 'Ingenting. StayOnSite tar 0 % i avgift från husägare, och du får garanterad hyra enligt avtalet.',
      },
    ],
    sources: [
      {
        title: 'Säffle kommun – VA-projekt i Säffle kommun',
        publisher: 'Säffle kommun',
        url: 'https://saffle.se/boende-trafik-och-miljo/vatten-och-avlopp/va-projekt-i-saffle-kommun.html',
        checkedDate: '2026-11-25',
      },
      {
        title: 'Åmåls kommun – Vi rustar upp VA-anläggningar i Säffle och Åmål',
        publisher: 'amal.se',
        url: 'https://amal.se/bygga-bo-och-leva-hallbart/vatten-och-avlopp/va-projekt-i-amals-kommun/vi-rustar-upp-va-anlaggningar-i-saffle-och-amal',
        checkedDate: '2026-11-25',
      },
      {
        title: 'Säffle kommun – Projektet rör sig vidare enligt plan!',
        publisher: 'Säffle kommun',
        url: 'https://saffle.se/boende-trafik-och-miljo/vatten-och-avlopp/va-projekt-i-saffle-kommun/nyhetsfloden-va/aktuellt-inom-upprustning-av-va-anlaggningar-i-saffle-kommun/nyheter-va-process-2026/2026-05-28-projektet-ror-sig-vidare-enligt-plan.html',
        checkedDate: '2026-11-25',
      },
      {
        title: 'Regeringen – Ny nationell plan för infrastrukturen 2026–2037, byggstartsbeslut',
        publisher: 'Regeringen',
        url: 'https://www.regeringen.se/contentassets/be0c107a413542cdbf5b369b864b2cdb/presentationsbilder-fran-presstraff-den-24-april-2026-om-byggstartsbeslut-for-infrastrukturprojekt/',
        checkedDate: '2026-11-25',
      },
      {
        title: 'Regeringen – Regeringen satsar på Värmlandsbanan i den nya planen för transportinfrastrukturen',
        publisher: 'Regeringen',
        url: 'https://www.regeringen.se/pressmeddelanden/2026/04/regeringen-satsar-pa-varmlandsbanan-i-den-nya-planen-for-transportinfrastrukturen/',
        checkedDate: '2026-11-25',
      },
      {
        title: 'Region Värmland – Regeringens beslut om infrastruktur, så påverkas Värmland',
        publisher: 'regionvarmland.se',
        url: 'https://regionvarmland.se/regionvarmland/nyhetsarkiv/region-varmland/2026-04-28-regeringens-beslut-om-infrastruktur---sa-paverkas-varmland',
        checkedDate: '2026-11-25',
      },
      {
        title: 'Skatteverket – Hyra ut privatbostad',
        publisher: 'Skatteverket',
        url: 'https://www.skatteverket.se/privat/fastigheterochbostad/inkomsterfranbostad/hyrautprivatbostadbostadsrattsmahusochhyresratt.4.233f91f71260075abe8800033479.html',
        checkedDate: '2026-11-25',
      },
      {
        title: 'Skatteverket – Avdragslexikon för privatpersoner, U',
        publisher: 'Skatteverket',
        url: 'https://www.skatteverket.se/privat/skatter/arbeteochinkomst/avdragforprivatpersoner/u.4.5fc8c94513259a4ba1d800042761.html',
        checkedDate: '2026-11-25',
      },
    ],
  },
  {
    slug: 'foretagsbostader-lulea-planering-projekt-2027',
    title: {
      sv: 'Företagsbostäder i Luleå 2027: så planerar byggföretag boendet inför arbetena vid Luleå C',
      en: 'Corporate Housing in Luleå 2027: How Contractors Should Plan Crew Accommodation for the Luleå C Rail Works',
      pl: 'Mieszkania firmowe w Luleå 2027: jak firmy budowlane powinny zaplanować zakwaterowanie przy pracach na Luleå C',
    },
    description: {
      sv: 'Projekt i Luleå 2027? Så väljer ni företagsbostäder: ledtider, lägen, vinterkrav och avtal inför järnvägsarbetena vid Luleå C.',
      en: 'Project in Luleå in 2027? How to choose corporate housing: lead times, locations, winter needs and contracts for the Luleå C rail works.',
      pl: 'Projekt w Luleå w 2027? Jak wybrać mieszkania firmowe: terminy, lokalizacje, wymagania zimowe i umowy przy pracach kolejowych Luleå C.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-12-09',
    category: 'Guide',
    tags: ['företagsbostäder', 'Luleå', 'projektboende', 'Norrbotniabanan', 'montörboende', 'Norrbotten'],
    readingTime: 8,
    audience: 'foretag',
    keyTakeaways: [
      'Trafikverket har tilldelat Infranord bangårdsombyggnaden av Luleå C, uppdelad i sju byggdelar varav tre är optioner.',
      'Ombyggnaden av Luleå C startar 2027 och ska vara klar 2030. Personbangården byggs om 2028–2030.',
      'Byggdelarna omfattar sammanlagt närmare 17 000 spårmeter och 46 växlar, bland annat trimningsåtgärder på Luleå malmbangård.',
      'Luleå kommun plogar bostadsgator vid 4–6 centimeter nysnö med en åtgärdstid på 12 timmar. Gårdsplan och uppfart är fastighetsägarens ansvar.',
      'Trafikverket presenterade den 28 september 2026 alternativa linjer för Norrbotniabanan mellan Rosviksbodarna och Notviken. Linjen är inte vald.',
    ],
    faq: [
      {
        q: 'När ska vi boka företagsbostäder i Luleå inför 2027?',
        a: 'Skicka en skarp förfrågan när ni har fått tilldelning eller kontrakt, och be gärna om en preliminär plan redan när ni lämnar anbud. Ju tidigare ni hör av er, desto större är chansen att få bostäder nära arbetsplatsen.',
      },
      {
        q: 'Är Norrbotniabanans sträckning genom Luleå bestämd?',
        a: 'Nej. Trafikverket presenterade alternativa linjer den 28 september 2026, och den slutliga linjen är inte vald. Ombyggnaden av Luleå C är däremot redan upphandlad.',
      },
      {
        q: 'Vad kostar personalboende i Luleå?',
        a: 'Det beror på läge, standard och period. Hos StayOnSite kostar boendet från 5 900 kr per person och månad, och det exakta priset sätts per projekt.',
      },
      {
        q: 'Kan vi blanda blockbokning och enskilda bostäder?',
        a: 'Ja. Ett vanligt upplägg är att blockboka för den fasta grundstyrkan och boka enskilda bostäder för specialister och underentreprenörer under kortare perioder.',
      },
    ],
    sources: [
      {
        title: 'Trafikverket – Trafikverket storsatsar på Luleå C',
        publisher: 'Trafikverket',
        url: 'https://www.trafikverket.se/om-oss/nyheter/lansnyheter/norrbotten/2026/trafikverket-storsatsar-pa-lulea-c/',
        checkedDate: '2026-12-09',
      },
      {
        title: 'Riksdagen – Nationell planering för transportinfrastrukturen 2026–2037 (skr. 2025/26:259)',
        publisher: 'Sveriges riksdag',
        url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/regeringens-skrivelse/nationell-planering-for-transportinfrastrukturen_hd03259/html/',
        checkedDate: '2026-12-09',
      },
      {
        title: 'Trafikverket – Så kan Norrbotniabanan dras mellan Rosviksbodarna och Notviken',
        publisher: 'Trafikverket',
        url: 'https://www.trafikverket.se/vara-projekt/projekt-som-stracker-sig-over-flera-lan/norrbotniabanan/nyheter-norrbotniabanan/2026/sa-kan-norrbotniabanan-dras-mellan-rosviksbodarna-och-notviken/',
        checkedDate: '2026-12-09',
      },
    ],
  },
  {
    slug: 'hyra-ut-hus-till-foretag-oskarshamn-2027',
    title: {
      sv: 'Hyra ut hus till företag i Oskarshamn 2027: kortare toppar eller längre avtal?',
      en: 'Renting Your House to Companies in Oskarshamn 2027: Short Peaks or Longer Contracts?',
      pl: 'Wynajem domu firmom w Oskarshamn 2027: krótkie szczyty czy dłuższe umowy?',
    },
    description: {
      sv: 'Husägare i Oskarshamn: så väljer du mellan korta uthyrningar under revisionsperioder och längre företagsavtal 2027, med avtal, skatt och förberedelser.',
      en: 'Oskarshamn homeowners: how to choose between short lets during maintenance outages and longer corporate contracts in 2027, plus contracts and tax.',
      pl: 'Właściciele domów w Oskarshamn: krótki wynajem w okresach przeglądów czy dłuższe umowy z firmami w 2027? Umowy, podatki i przygotowanie domu.',
    },
    author: 'Kajsa Sihlén',
    publishedDate: '2026-12-23',
    category: 'Guide',
    tags: ['hyra ut hus till företag', 'Oskarshamn', 'husägare', 'företagsbostäder', 'projektboende', 'privatuthyrningslagen'],
    readingTime: 8,
    audience: 'husagare',
    keyTakeaways: [
      'Revisionen av Oskarshamn 3 är anmäld till 10 april–3 maj 2027, alltså 23 dygn, enligt meddelanden till Nord Pool.',
      'Över 850 personer deltog i revisionen av Oskarshamn 3 år 2025, varav 650 var externa specialister som behöver boende under några veckor.',
      'I Boverkets bostadsmarknadsenkät 2026 svarade Oskarshamns kommun att bostadsmarknaden totalt sett är i balans.',
      'Byggebos genomsnittliga uthyrningsgrad var 98,33 procent 2025 mot 99,07 procent året innan; vid årsskiftet 2025/2026 stod 47 lägenheter lediga.',
      'Privatuthyrningslagen (2026:772) trädde i kraft 1 juli 2026 och ersatte lagen (2012:978) om uthyrning av egen bostad.',
    ],
    faq: [
      {
        q: 'Hinner jag hyra ut huset till revisionen 2027?',
        a: 'Ja, om huset är klart under vintern. Revisionen är anmäld till 10 april–3 maj 2027, och leverantörer planerar boende för sin personal i god tid. Räkna med att datumen kan flytta.',
      },
      {
        q: 'Lönar sig korta toppar eller ett längre avtal bäst?',
        a: 'Det beror på om du själv använder huset. Står det tomt året runt ger ett längre avtal oftast jämnare intäkt. Använder du det på sommaren passar en vårtopp kring revisionen ofta bättre.',
      },
      {
        q: 'Vilket läge vill företagen helst ha?',
        a: 'För arbete på Simpevarp är kort bilresa viktigast, och där ligger Figeholm och norra Oskarshamn bra till. Vid längre uppdrag väger service i tätorten också tungt.',
      },
      {
        q: 'Måste jag ändra min hemförsäkring?',
        a: 'Kontakta ditt försäkringsbolag innan du hyr ut. Försäkringen kan ha begränsningar när huset hyrs ut till företag.',
      },
    ],
    sources: [
      {
        title: 'Newsworthy – Så utvecklades bostadsmarknaden i Oskarshamn under mandatperioden',
        publisher: 'newsworthy.se',
        url: 'https://www.newsworthy.se/artikel/437129/s%C3%A5-utvecklades-bostadsmarknaden-i-oskarshamn-under-mandatperioden',
        checkedDate: '2026-12-23',
      },
      {
        title: 'Boverket – Läget på bostadsmarknaden i riket, BME 2026',
        publisher: 'Boverket',
        url: 'https://www.boverket.se/sv/samhallsplanering/bostadsmarknad/bostadsmarknaden/bostadsmarknadsenkaten/region-kommun/riket/',
        checkedDate: '2026-12-23',
      },
      {
        title: 'Oskarshamns-Nytt – Fler lediga lägenheter hos Byggebo',
        publisher: 'oskarshamns-nytt.se',
        url: 'https://www.oskarshamns-nytt.se/fler-lediga-lagenheter-hos-byggebo-samtidigt-planeras-200-nya/',
        checkedDate: '2026-12-23',
      },
      {
        title: 'Nordisk kärnkraft – Revisioner i kärnkraften 2027',
        publisher: 'nordiskkarnkraft.se',
        url: 'https://www.nordiskkarnkraft.se/sv/revisioner/2027',
        checkedDate: '2026-12-23',
      },
      {
        title: 'Energinyheter – Oskarshamn 3 pausas för årlig revision',
        publisher: 'energinyheter.se',
        url: 'https://www.energinyheter.se/20250331/32975/oskarshamn-3-pausas-arlig-revision-efter-325-dagars-drift',
        checkedDate: '2026-12-23',
      },
      {
        title: 'OKG – Uppdaterad tidplan för återstart av Oskarshamn 3',
        publisher: 'mynewsdesk.com',
        url: 'https://www.mynewsdesk.com/se/okg/news/uppdaterad-tidplan-foer-aaterstart-av-oskarshamn-3-510515',
        checkedDate: '2026-12-23',
      },
      {
        title: 'SKB – Inkapslingsanläggning',
        publisher: 'skb.se',
        url: 'https://skb.se/projekt-for-framtiden/inkapslingsanlaggning/',
        checkedDate: '2026-12-23',
      },
      {
        title: 'Riksdagen – Privatuthyrningslag (2026:772)',
        publisher: 'Sveriges riksdag',
        url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/privatuthyrningslag-2026772_sfs-2026-772/',
        checkedDate: '2026-12-23',
      },
      {
        title: 'Riksdagen – Proposition 2025/26:187 En mer flexibel hyresmarknad',
        publisher: 'Sveriges riksdag',
        url: 'https://www.riksdagen.se/sv/dokument-och-lagar/dokument/proposition/en-mer-flexibel-hyresmarknad_hd03187/html/',
        checkedDate: '2026-12-23',
      },
    ],
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return blogPosts.find(p => p.slug === slug);
}

export function getAllBlogSlugs(): string[] {
  return blogPosts.map(p => p.slug);
}

export function getBlogPostByEnSlug(enSlug: string): BlogPost | undefined {
  return blogPosts.find(p => p.en?.slug === enSlug);
}

/** Show relevant articles in the requested language, prioritising shared topics and audience. */
export function getRelatedPosts(slug: string, count = 3, locale: Locale = 'sv'): BlogPost[] {
  const current = getBlogPost(slug);
  if (!current) return [];
  return blogPosts
    .filter(p => p.slug !== slug && (locale !== 'en' || p.en))
    .map(post => ({
      post,
      score:
        post.tags.filter(tag => current.tags.some(currentTag => currentTag.toLocaleLowerCase() === tag.toLocaleLowerCase())).length * 2 +
        (post.category === current.category ? 1 : 0),
    }))
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(b.post.audience === current.audience) - Number(a.post.audience === current.audience) ||
        (b.post.updatedDate || b.post.publishedDate).localeCompare(a.post.updatedDate || a.post.publishedDate)
    )
    .slice(0, count)
    .map(r => r.post);
}
