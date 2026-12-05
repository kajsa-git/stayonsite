/**
 * Segmentsidan för forskare, ingenjörer och relocation (sv + en).
 * Texterna ligger här i stället för i translations.ts så att sidan är fristående.
 */
export const RELOCATION_PATHS = {
  sv: '/relocation-boende',
  en: '/en/relocation-housing-sweden',
} as const;

export type RelocationLocale = keyof typeof RELOCATION_PATHS;

export const RELOCATION_UPDATED = '2026-12-05';

export const RELOCATION_IMAGE = {
  src: '/images/hero-kitchen-livingroom.webp',
  width: 1600,
  height: 1600,
} as const;

export const RELOCATION_SOURCES = {
  uppsalaHousingOffice: {
    publisher: 'Uppsala universitet',
    url: 'https://www.uu.se/en/about-uu/join-us/accommodation/',
  },
  uppsalaHub: {
    publisher: 'Uppsala International Hub',
    url: 'https://internationalhub.uppsala.se/live-in-uppsala/finding-your-new-home',
  },
} as const;

type Card = { title: string; text: string };
type ResearchCity = { slug: string; name: string; text: string; areas: string };
type Faq = { q: string; a: string };

export interface RelocationCopy {
  metaTitle: string;
  metaDescription: string;
  nav: string;
  breadcrumb: string;
  eyebrow: string;
  title: string;
  intro: string;
  cta: string;
  citiesCta: string;
  fit: string;
  needsTitle: string;
  needs: Card[];
  audienceTitle: string;
  audienceIntro: string;
  audience: Card[];
  universityNote: string;
  universityNoteSource: string;
  citiesTitle: string;
  citiesIntro: string;
  cities: ResearchCity[];
  cityLinkLabel: string;
  citiesDisclaimer: string;
  imageAlt: string;
  imageCaption: string;
  briefTitle: string;
  briefIntro: string;
  brief: string[];
  availability: string;
  faqTitle: string;
  faq: Faq[];
}

const sv: RelocationCopy = {
  metaTitle: 'Boende för forskare, ingenjörer och relocation | StayOnSite',
  metaDescription:
    'Möblerade lägenheter för forskare, ingenjörer och nyanställda som flyttar till Uppsala, Lund, Göteborg, Linköping eller Umeå. Företaget står på avtalet och får en månadsfaktura.',
  nav: 'Forskar- och relocationboende',
  breadcrumb: 'Brödsmulor',
  eyebrow: 'För HR, relocationbyråer, forskningsbolag och institutioner',
  title: 'Möblerat boende för forskare, ingenjörer och relocation',
  intro:
    'När en forskare, specialist eller nyanställd ingenjör flyttar till en universitetsstad behövs ofta en möblerad bostad i flera månader innan det går att hitta något permanent. StayOnSite tar fram lägenheter av god standard nära campus, sjukhus och forskningsparker. Arbetsgivaren står på avtalet och får en samlad faktura per månad.',
  cta: 'Få förslag på boende',
  citiesCta: 'Se forskningsorter',
  fit: 'För vistelser från tre månader och uppåt. Vi hjälper företag och organisationer, inte privatpersoner som söker bostad på egen hand.',
  needsTitle: 'Vad som skiljer relocation från projektboende',
  needs: [
    {
      title: 'Egen bostad av god standard',
      text: 'En person eller en familj ska bo och arbeta hemifrån ibland, inte dela hus med ett arbetslag. Vi söker lägenheter med eget kök, arbetsplats, tvätt och internet, i lägen med kort väg till campus eller arbetsplatsen.',
    },
    {
      title: 'Företaget som avtalspart',
      text: 'Arbetsgivaren eller relocationbyrån tecknar avtalet och får en faktura per månad med det som ingår. Den som flyttar behöver inte själv söka bostad på andrahandsmarknaden eller ställa sig i bostadskö.',
    },
    {
      title: 'Längd som följer anställningen',
      text: 'Vanliga upplägg är tre till tolv månader, till exempel under en provanställning, ett gästforskaruppdrag eller medan familjen letar permanent boende. Förlängning och ändrade datum stäms av i offerten.',
    },
  ],
  audienceTitle: 'Vem vi hjälper',
  audienceIntro:
    'Förfrågan kommer oftast från den som ansvarar för flytten, inte från den som ska bo. Vi har engelskspråkig kontakt när den som flyttar inte talar svenska.',
  audience: [
    {
      title: 'HR och mobilitet',
      text: 'Life science-, tech- och industriföretag som rekryterar specialister från andra länder eller orter och vill ha boendet klart före första arbetsdagen.',
    },
    {
      title: 'Relocationbyråer',
      text: 'Byråer som sköter hela flytten åt en arbetsgivare och behöver en leverantör som kan ta fram möblerade alternativ med kort varsel i flera städer.',
    },
    {
      title: 'Forskningsinstitutioner och forskargrupper',
      text: 'Värdinstitutioner som tar emot gästforskare, postdoktorer eller gästlärare när universitetets egna gästbostäder är fullbokade.',
    },
  ],
  universityNote:
    'Universitetens gästforskarbostäder är en bra första väg men räcker inte alltid. Uppsala universitet skriver till exempel att efterfrågan på bostäderna via Housing Office är hög och att plats inte kan garanteras. Då behövs ett alternativ som går att boka i företagets eller institutionens namn.',
  universityNoteSource: 'Källa',
  citiesTitle: 'Forskningsorter där vi tar fram boende',
  citiesIntro:
    'Ange arbetsplatsen så söker vi efter restid till den, inte bara efter stadsdel. Vi tar också emot förfrågningar för andra universitets- och forskningsorter.',
  cities: [
    {
      slug: 'uppsala',
      name: 'Uppsala',
      text: 'Uppsala universitet, SLU, Akademiska sjukhuset, BMC och Ångströmlaboratoriet samt life science-företag i Boländerna och vid Uppsala Science Park.',
      areas: 'Lägen som ofta passar: centrum, Luthagen, Kåbo, Rosendal och Ultuna.',
    },
    {
      slug: 'lund',
      name: 'Lund',
      text: 'Lunds universitet, Skånes universitetssjukhus, Medicon Village, Ideon samt forskningsanläggningarna MAX IV och ESS på Brunnshög.',
      areas: 'Lägen som ofta passar: centrum, Brunnshög, Norra Fäladen och Malmö med pendeltåg.',
    },
    {
      slug: 'goteborg',
      name: 'Göteborg',
      text: 'Chalmers, Göteborgs universitet, Sahlgrenska universitetssjukhuset, Lindholmen Science Park och life science-klustret i Mölndal.',
      areas: 'Lägen som ofta passar: Johanneberg, Guldheden, Lindholmen och Mölndal.',
    },
    {
      slug: 'linkoping',
      name: 'Linköping',
      text: 'Linköpings universitet, Universitetssjukhuset i Linköping, Mjärdevi Science Park och försvars- och flygindustrin.',
      areas: 'Lägen som ofta passar: Valla, Vasastaden, Ryd och centrum.',
    },
    {
      slug: 'umea',
      name: 'Umeå',
      text: 'Umeå universitet, SLU i Umeå och Norrlands universitetssjukhus, med campus och sjukhus nära varandra.',
      areas: 'Lägen som ofta passar: centrum, Öst på stan, Ålidhem och Haga.',
    },
  ],
  cityLinkLabel: 'Företagsboende i',
  citiesDisclaimer:
    'Lärosäten, sjukhus och forskningsparker nämns för att beskriva orterna. StayOnSite har inga avtal med dem.',
  imageAlt: 'Illustration av en möblerad lägenhet med kök, matbord och vardagsrum.',
  imageCaption: 'Illustrationsbild',
  briefTitle: 'Det här behöver vi för att ta fram förslag',
  briefIntro: 'Skicka det du vet. Datum och arbetsplats räcker för att vi ska kunna börja söka.',
  brief: [
    'Stad och arbetsplats, till exempel campus, sjukhus eller kontor.',
    'Antal personer som ska bo: en person, par eller familj med barn.',
    'Inflyttning, planerat slutdatum och om förlängning kan bli aktuell.',
    'Krav på standard, antal rum, arbetsplats i bostaden, parkering eller husdjur.',
    'Vilket företag eller vilken organisation som står på avtalet och tar emot fakturan.',
  ],
  availability:
    'Pris, lediga bostäder, vad som ingår och villkor bekräftas i offert. En förfrågan är ingen bokning.',
  faqTitle: 'Vanliga frågor om forskar- och relocationboende',
  faq: [
    {
      q: 'Kan arbetsgivaren stå på avtalet och få fakturan?',
      a: 'Ja. Företaget, relocationbyrån eller institutionen tecknar avtalet med oss och får en faktura per månad. Det är så vi arbetar med alla kunder.',
    },
    {
      q: 'Hur länge kan man bo?',
      a: 'Från tre månader och uppåt. Många relocationuppdrag är tre till tolv månader. Om anställningen eller forskningsprojektet förlängs försöker vi förlänga i samma bostad.',
    },
    {
      q: 'Vad kostar en möblerad lägenhet för en forskare eller nyanställd?',
      a: 'Det beror på stad, läge, storlek, standard och period. Skicka arbetsplats, datum och antal personer så får ni en offert med pris per månad och vad som ingår.',
    },
    {
      q: 'Kan familjen bo med?',
      a: 'Ja. Ange hur många vuxna och barn som ska bo, så söker vi bostäder med rätt antal rum. Avstånd till skola eller förskola kan vägas in om ni anger det.',
    },
    {
      q: 'Är det här ett alternativ till universitetets gästforskarbostäder?',
      a: 'Det är ett komplement. Sök gärna först via universitetets housing office. Om de inte har plats, eller om vistelsen inte passar deras regler, kan vi ta fram alternativ i institutionens eller företagets namn.',
    },
    {
      q: 'Hjälper ni den anställde att hitta permanent bostad?',
      a: 'Nej, vi ordnar det tillfälliga boendet. Det ger tid att söka permanent bostad i lugn och ro, på egen hand eller med en relocationbyrå.',
    },
  ],
};

const en: RelocationCopy = {
  metaTitle: 'Housing for Researchers & Relocation in Sweden | StayOnSite',
  metaDescription:
    'Furnished apartments for researchers, engineers and new hires moving to Uppsala, Lund, Gothenburg, Linköping or Umeå. The employer signs the agreement and gets one monthly invoice.',
  nav: 'Researcher & relocation housing',
  breadcrumb: 'Breadcrumb',
  eyebrow: 'For HR, relocation agencies, research companies and universities',
  title: 'Furnished housing for researchers, engineers and relocation in Sweden',
  intro:
    'When a researcher, specialist or newly hired engineer moves to a Swedish university city, they often need a furnished home for several months before anything permanent is available. StayOnSite sources good-standard apartments close to campuses, hospitals and science parks. The employer signs the agreement and receives one invoice per month.',
  cta: 'Get housing options',
  citiesCta: 'See research cities',
  fit: 'For stays of three months or longer. We work with companies and organisations, not private individuals searching on their own.',
  needsTitle: 'How relocation housing differs from project housing',
  needs: [
    {
      title: 'A home of good standard',
      text: 'One person or a family will live there and sometimes work from home, rather than share a house with a crew. We look for apartments with their own kitchen, a desk, laundry and internet, with a short trip to campus or the workplace.',
    },
    {
      title: 'The company as the contracting party',
      text: 'The employer or relocation agency signs the agreement and receives a monthly invoice listing what is included. The person moving does not need to search the sublet market or join a Swedish housing queue.',
    },
    {
      title: 'A length that follows the assignment',
      text: 'Typical stays run three to twelve months, for example during a probation period, a visiting researcher appointment or while the family looks for a permanent home. Extensions and date changes are agreed in the quote.',
    },
  ],
  audienceTitle: 'Who we help',
  audienceIntro:
    'Enquiries usually come from whoever manages the move rather than the person who will live there. We handle the whole process in English.',
  audience: [
    {
      title: 'HR and global mobility',
      text: 'Life science, tech and industrial companies that recruit specialists from abroad or other Swedish cities and want housing ready before day one.',
    },
    {
      title: 'Relocation agencies',
      text: 'Agencies that run the whole move for an employer and need a supplier who can source furnished options at short notice in several cities.',
    },
    {
      title: 'Universities and research groups',
      text: 'Host departments receiving visiting researchers, postdocs or guest lecturers when the university\'s own guest apartments are fully booked.',
    },
  ],
  universityNote:
    'University guest housing is a good first step but is not always enough. Uppsala University, for example, says demand for apartments through its Housing Office is high and that a place cannot be guaranteed. That is when a host needs an option that can be booked in the company\'s or department\'s name.',
  universityNoteSource: 'Source',
  citiesTitle: 'Research cities where we source housing',
  citiesIntro:
    'Tell us the workplace and we search by travel time to it, not just by district. We also take enquiries for other university and research cities in Sweden.',
  cities: [
    {
      slug: 'uppsala',
      name: 'Uppsala',
      text: 'Uppsala University, SLU, Uppsala University Hospital (Akademiska), BMC and the Ångström Laboratory, plus life science companies in Boländerna and at Uppsala Science Park.',
      areas: 'Areas that often suit: the city centre, Luthagen, Kåbo, Rosendal and Ultuna.',
    },
    {
      slug: 'lund',
      name: 'Lund',
      text: 'Lund University, Skåne University Hospital, Medicon Village, Ideon and the MAX IV and ESS research facilities at Brunnshög.',
      areas: 'Areas that often suit: the city centre, Brunnshög, Norra Fäladen and Malmö by commuter train.',
    },
    {
      slug: 'goteborg',
      name: 'Gothenburg',
      text: 'Chalmers, the University of Gothenburg, Sahlgrenska University Hospital, Lindholmen Science Park and the life science cluster in Mölndal.',
      areas: 'Areas that often suit: Johanneberg, Guldheden, Lindholmen and Mölndal.',
    },
    {
      slug: 'linkoping',
      name: 'Linköping',
      text: 'Linköping University, Linköping University Hospital, Mjärdevi Science Park and the defence and aerospace industry.',
      areas: 'Areas that often suit: Valla, Vasastaden, Ryd and the city centre.',
    },
    {
      slug: 'umea',
      name: 'Umeå',
      text: 'Umeå University, SLU Umeå and Norrland University Hospital, with campus and hospital close together.',
      areas: 'Areas that often suit: the city centre, Öst på stan, Ålidhem and Haga.',
    },
  ],
  cityLinkLabel: 'Corporate housing in',
  citiesDisclaimer:
    'Universities, hospitals and science parks are named to describe each city. StayOnSite has no agreements with them.',
  imageAlt: 'Illustration of a furnished apartment with a kitchen, dining table and living room.',
  imageCaption: 'Illustration',
  briefTitle: 'What we need to send you options',
  briefIntro: 'Send what you know. Dates and the workplace are enough for us to start searching.',
  brief: [
    'City and workplace, such as a campus, hospital or office.',
    'Who will live there: one person, a couple or a family with children.',
    'Move-in date, planned end date and whether an extension is likely.',
    'Requirements for standard, number of rooms, a home office, parking or pets.',
    'Which company or organisation signs the agreement and receives the invoice.',
  ],
  availability:
    'Price, availability, what is included and terms are confirmed in a quote. An enquiry is not a booking.',
  faqTitle: 'Frequently asked questions about researcher and relocation housing',
  faq: [
    {
      q: 'Can the employer sign the agreement and receive the invoice?',
      a: 'Yes. The company, relocation agency or university department signs the agreement with us and receives one invoice per month. That is how we work with every client.',
    },
    {
      q: 'How long can someone stay?',
      a: 'From three months upwards. Many relocation assignments last three to twelve months. If the job or research project is extended, we try to extend in the same apartment.',
    },
    {
      q: 'What does a furnished apartment for a researcher or new hire cost?',
      a: 'It depends on the city, location, size, standard and length of stay. Send the workplace, dates and number of people and you will get a quote with a monthly price and what is included.',
    },
    {
      q: 'Can the family come too?',
      a: 'Yes. Tell us how many adults and children will live there and we will look for homes with the right number of rooms. Distance to a school or preschool can be taken into account if you mention it.',
    },
    {
      q: 'Is this an alternative to university guest housing?',
      a: 'It is a complement. Apply through the university housing office first. If they have no space, or the stay does not fit their rules, we can source options in the department\'s or company\'s name.',
    },
    {
      q: 'Do you help the employee find a permanent home?',
      a: 'No, we arrange the temporary housing. It gives the person time to look for a permanent home on their own or with a relocation agency.',
    },
  ],
};

export const relocationCopy: Record<RelocationLocale, RelocationCopy> = { sv, en };

export const toRelocationLocale = (language: string): RelocationLocale => (language === 'en' ? 'en' : 'sv');
