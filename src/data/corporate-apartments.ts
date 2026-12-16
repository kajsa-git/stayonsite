/**
 * Ämnessidan för "företagslägenhet/företagslägenheter" (sv + en + pl).
 * Stadssidorna rankar på "företagslägenhet <stad>"; den här sidan tar det generella
 * sökordet och länkar vidare till varje stadssida med ankartexten "Företagslägenheter i <stad>".
 * Texterna ligger här i stället för i translations.ts så att sidan är fristående.
 */
export const CORPORATE_APARTMENT_PATHS = {
  sv: '/foretagslagenheter',
  en: '/en/corporate-apartments-sweden',
  pl: '/pl/mieszkania-firmowe-szwecja',
} as const;

export type CorporateApartmentLocale = keyof typeof CORPORATE_APARTMENT_PATHS;

export const CORPORATE_APARTMENT_UPDATED = '2026-12-05';

export const CORPORATE_APARTMENT_CITY_PREFIX: Record<CorporateApartmentLocale, string> = {
  sv: '/stad/',
  en: '/en/corporate-housing/',
  pl: '/pl/zakwaterowanie/',
};

export const CORPORATE_APARTMENT_HOME: Record<CorporateApartmentLocale, string> = {
  sv: '/',
  en: '/en/corporate-housing-sweden',
  pl: '/pl/zakwaterowanie-firmowe',
};

type Card = { title: string; text: string };
type Faq = { q: string; a: string };
type ComparisonRow = { option: string; bestFor: string; kitchen: string; stay: string; cost: string };
type InlineLink = { label: string; href: string };

export interface CorporateApartmentCopy {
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
  definitionTitle: string;
  definition: string[];
  includedTitle: string;
  included: string[];
  includedNote: string;
  comparisonTitle: string;
  comparisonIntro: string;
  comparisonHeaders: [string, string, string, string, string];
  comparison: ComparisonRow[];
  comparisonLink?: InlineLink;
  audienceTitle: string;
  audience: Card[];
  stepsTitle: string;
  steps: Card[];
  citiesTitle: string;
  citiesIntro: string;
  cityLinkLabel: string;
  citiesNote: string;
  faqTitle: string;
  faq: Faq[];
  homeownerText?: string;
  homeownerLink?: InlineLink;
  cityPageLink: string;
}

const sv: CorporateApartmentCopy = {
  metaTitle: 'Företagslägenheter – hyr möblerad företagslägenhet | StayOnSite',
  metaDescription:
    'Hyr en möblerad företagslägenhet för personal på uppdrag i flera månader. Lägenheter och hus på 40 orter, ett avtal och en faktura. Boendeplan inom 24 timmar.',
  nav: 'Företagslägenheter',
  breadcrumb: 'Brödsmulor',
  eyebrow: 'För bygg-, energi-, industri- och konsultföretag',
  title: 'Företagslägenheter för personal på långa uppdrag',
  intro:
    'En företagslägenhet är en möblerad lägenhet som ett företag hyr åt sin personal under ett uppdrag på annan ort. StayOnSite ordnar företagslägenheter och hus i hela Sverige för team som stannar i månader, inte nätter. Företaget står på avtalet och får en samlad faktura per månad.',
  cta: 'Få förslag på företagslägenheter',
  citiesCta: 'Välj ort',
  fit: 'Vi hyr ut till företag och organisationer. Privatpersoner som söker egen bostad hänvisar vi till andra tjänster.',
  definitionTitle: 'Vad är en företagslägenhet?',
  definition: [
    'En företagslägenhet är en vanlig bostad med eget kök och badrum som hyrs ut möblerad till ett företag i stället för till en privatperson. Den som bor där är anställd, inhyrd eller konsult hos företaget och arbetar på orten under en begränsad tid.',
    'Skillnaden mot hotell är att personalen får ett riktigt hem att komma tillbaka till efter arbetsdagen: plats att laga mat, tvätta och vila. För uppdrag som pågår i flera månader blir det både billigare och mer hållbart för den som bor där.',
    'Ordet företagsbostad används ofta som ett bredare begrepp som även omfattar hus och radhus. När ett helt arbetslag ska bo tillsammans är ett hus ofta ett bättre val än flera lägenheter.',
  ],
  includedTitle: 'Det här brukar ingå i en företagslägenhet',
  included: [
    'Möbler, sängar och utrustat kök – inflyttningsklart från första dagen',
    'Wifi, el och värme i månadshyran',
    'Tillgång till tvättmaskin i lägenheten eller tvättstuga',
    'Parkering för egen bil eller servicebil där det behövs',
    'Separata sängar när kollegor delar lägenhet',
  ],
  includedNote: 'Exakt vad som ingår skiljer sig mellan boenden och står per adress i boendeplanen.',
  comparisonTitle: 'Företagslägenhet, hotell eller lägenhetshotell?',
  comparisonIntro:
    'Rätt boendeform beror på hur länge personalen stannar, hur många de är och var arbetsplatsen ligger. Så här brukar alternativen skilja sig åt.',
  comparisonHeaders: ['Boendeform', 'Passar bäst för', 'Kök och tvätt', 'Typisk vistelse', 'Kostnad över tid'],
  comparison: [
    {
      option: 'Företagslägenhet',
      bestFor: 'En till fyra personer på uppdrag i månader',
      kitchen: 'Eget kök, tvättmöjlighet',
      stay: 'Från någon månad till hela projekttiden',
      cost: 'Fast månadshyra, lägre per natt än hotell vid längre vistelser',
    },
    {
      option: 'Hus för arbetslag',
      bestFor: 'Team på fem personer eller fler som vill bo tillsammans',
      kitchen: 'Eget kök, ofta egen tvättmaskin',
      stay: 'Månader, ofta hela projekttiden',
      cost: 'Lägst kostnad per person när huset är fullt belagt',
    },
    {
      option: 'Lägenhetshotell',
      bestFor: 'Kortare uppdrag i större städer',
      kitchen: 'Pentry eller kök',
      stay: 'Veckor till några månader',
      cost: 'Pris per natt, rabatt vid längre bokning',
    },
    {
      option: 'Hotell',
      bestFor: 'Enstaka nätter och korta besök',
      kitchen: 'Inget eget kök',
      stay: 'Nätter till någon vecka',
      cost: 'Högst kostnad per natt när vistelsen blir lång',
    },
  ],
  comparisonLink: {
    label: 'Läs mer: lägenhetshotell eller företagsbostad – vad passar ert projekt?',
    href: '/blogg/lagenhetshotell-eller-foretagsbostad-2026',
  },
  audienceTitle: 'Vilka hyr företagslägenheter genom oss?',
  audience: [
    {
      title: 'Bygg och anläggning',
      text: 'Entreprenörer och underentreprenörer som bemannar byggen, vägar och järnväg på orter där hotellen inte räcker till.',
    },
    {
      title: 'Energi och kärnkraft',
      text: 'Revisionspersonal, montörer och tekniker vid Forsmark, Ringhals och Oskarshamn, nätutbyggnad och vindkraft.',
    },
    {
      title: 'Datacenter och industri',
      text: 'Installations- och montageföretag vid datacenteretableringar och stora industriprojekt, ofta med varierande bemanning.',
    },
    {
      title: 'Konsulter och nyanställda',
      text: 'Specialister, ingenjörer och nyanställda som behöver ett möblerat hem i några månader innan de hittar något permanent.',
    },
  ],
  stepsTitle: 'Så hyr ni en företagslägenhet',
  steps: [
    {
      title: '1. Skicka en kort brief',
      text: 'Ort eller arbetsplats, antal personer, startdatum, ungefärlig längd och krav som parkering eller egna sovrum.',
    },
    {
      title: '2. Få en boendeplan',
      text: 'Vi svarar oftast inom ett par timmar och skickar en boendeplan med adresser, priser och avstånd till arbetsplatsen, normalt inom 24 timmar.',
    },
    {
      title: '3. Ett avtal, en faktura',
      text: 'Företaget står på avtalet och får en samlad faktura per månad, även när personalen bor på flera adresser.',
    },
    {
      title: '4. En kontakt under hela uppdraget',
      text: 'Byte av personal, förlängning eller fler sängar går genom samma kontaktperson hos oss.',
    },
  ],
  citiesTitle: 'Företagslägenheter per ort',
  citiesIntro:
    'Vi har egna sidor för de orter där vi oftast ordnar boende, med områden, aktuella projekt och lediga boenden. Välj ort för att se mer.',
  cityLinkLabel: 'Företagslägenheter i',
  citiesNote: 'Saknas er ort? Vi ordnar boende även på andra orter efter förfrågan.',
  faqTitle: 'Vanliga frågor om företagslägenheter',
  faq: [
    {
      q: 'Vad kostar en företagslägenhet?',
      a: 'Priset beror på ort, storlek, standard och hur länge ni hyr. Vid vistelser över en månad blir en företagslägenhet eller ett delat hus oftast billigare per person än hotell. Ni får pris per adress i boendeplanen, normalt inom 24 timmar efter att vi fått er brief.',
    },
    {
      q: 'Hur länge kan vi hyra en företagslägenhet?',
      a: 'Våra företagslägenheter är anpassade för uppdrag som pågår i flera månader, ofta hela projekttiden. Avtalstid, förlängning och uppsägning bestäms per boende och står i avtalet.',
    },
    {
      q: 'Kan privatpersoner hyra en företagslägenhet?',
      a: 'Nej. Vi hyr ut till företag och organisationer som ordnar boende åt sin personal. Företaget står på avtalet och betalar hyran.',
    },
    {
      q: 'Vem står på avtalet och hur faktureras det?',
      a: 'Det hyrande företaget står på avtalet. Ni får en samlad faktura per månad, även när personalen bor i flera lägenheter eller på flera orter.',
    },
    {
      q: 'Kan flera kollegor dela på en företagslägenhet?',
      a: 'Ja. Många väljer lägenheter med ett sovrum per person, eller separata sängar när två delar rum. För större arbetslag ordnar vi hela hus där teamet bor tillsammans.',
    },
    {
      q: 'Hur snabbt kan vi få en företagslägenhet?',
      a: 'Vi svarar oftast inom ett par timmar och skickar en boendeplan med adresser och priser normalt inom 24 timmar. När inflyttning kan ske beror på tillgången på orten.',
    },
    {
      q: 'Ordnar ni företagslägenheter på orter som inte finns i listan?',
      a: 'Ja. Listan visar orter där vi ofta ordnar boende, men vi tar fram förslag även på andra orter efter förfrågan, särskilt nära större projekt och arbetsplatser.',
    },
    {
      q: 'Vad är skillnaden mellan en företagslägenhet och en företagsbostad?',
      a: 'En företagslägenhet är en lägenhet som hyrs ut möblerad till ett företag. Företagsbostad är ett bredare begrepp som även omfattar hus och radhus. Vi ordnar båda, och för arbetslag på fem personer eller fler är ett hus ofta det bästa valet.',
    },
  ],
  homeownerText: 'Har ni en lägenhet eller ett hus som kan hyras ut som företagslägenhet?',
  homeownerLink: { label: 'Hyr ut till företag', href: '/for-husagare' },
  cityPageLink: 'Så fungerar det att hyra företagslägenhet – kostnad, avtal och jämförelse med hotell',
};

const en: CorporateApartmentCopy = {
  metaTitle: 'Corporate Apartments in Sweden for Long Assignments | StayOnSite',
  metaDescription:
    'Furnished corporate apartments and houses in 40 Swedish locations for staff on assignments lasting months. One contract, one monthly invoice. Housing plan within 24 hours.',
  nav: 'Corporate apartments',
  breadcrumb: 'Breadcrumb',
  eyebrow: 'For construction, energy, industrial and consulting companies',
  title: 'Corporate apartments in Sweden for long assignments',
  intro:
    'A corporate apartment is a furnished apartment that a company rents for its staff while they work away from home. StayOnSite arranges corporate apartments and houses across Sweden for teams that stay for months, not nights. The company signs the agreement and receives one invoice per month.',
  cta: 'Get apartment options',
  citiesCta: 'Choose a location',
  fit: 'We rent to companies and organisations. Private individuals looking for their own home are better served elsewhere.',
  definitionTitle: 'What is a corporate apartment?',
  definition: [
    'A corporate apartment (företagslägenhet in Swedish) is an ordinary home with its own kitchen and bathroom, rented furnished to a company rather than to a private tenant. The person living there is an employee, contractor or consultant working in the area for a limited period.',
    'Unlike a hotel, staff get a real home to return to after work: space to cook, do laundry and rest. For assignments lasting several months this is both cheaper and easier to sustain for the people living there.',
    'Corporate housing is the broader term and also covers houses. When a whole crew needs to live together, a house is often a better choice than several apartments.',
  ],
  includedTitle: 'What is usually included',
  included: [
    'Furniture, beds and an equipped kitchen, ready from day one',
    'Wi-Fi, electricity and heating in the monthly rent',
    'Access to a washing machine in the apartment or a shared laundry room',
    'Parking for cars or service vans where needed',
    'Separate beds when colleagues share an apartment',
  ],
  includedNote: 'Exactly what is included varies between properties and is listed per address in the housing plan.',
  comparisonTitle: 'Corporate apartment, hotel or aparthotel?',
  comparisonIntro:
    'The right option depends on how long staff stay, how many they are and where the worksite is. This is how the alternatives usually compare.',
  comparisonHeaders: ['Option', 'Best for', 'Kitchen and laundry', 'Typical stay', 'Cost over time'],
  comparison: [
    {
      option: 'Corporate apartment',
      bestFor: 'One to four people on assignments lasting months',
      kitchen: 'Own kitchen, laundry access',
      stay: 'From a month to the full project',
      cost: 'Fixed monthly rent, lower per night than a hotel for longer stays',
    },
    {
      option: 'House for a crew',
      bestFor: 'Teams of five or more who want to live together',
      kitchen: 'Own kitchen, often own washing machine',
      stay: 'Months, often the full project',
      cost: 'Lowest cost per person when fully occupied',
    },
    {
      option: 'Aparthotel',
      bestFor: 'Shorter assignments in larger cities',
      kitchen: 'Kitchenette or kitchen',
      stay: 'Weeks to a few months',
      cost: 'Nightly rate, discounts for longer bookings',
    },
    {
      option: 'Hotel',
      bestFor: 'Single nights and short visits',
      kitchen: 'No own kitchen',
      stay: 'Nights to a week',
      cost: 'Highest cost per night as the stay gets longer',
    },
  ],
  audienceTitle: 'Who rents corporate apartments through us?',
  audience: [
    {
      title: 'Construction and civil engineering',
      text: 'Contractors and subcontractors staffing building, road and rail projects where hotels cannot cover demand.',
    },
    {
      title: 'Energy and nuclear',
      text: 'Outage staff, fitters and technicians at Forsmark, Ringhals and Oskarshamn, grid expansion and wind power.',
    },
    {
      title: 'Data centres and industry',
      text: 'Installation and assembly companies on data centre builds and large industrial projects, often with changing headcount.',
    },
    {
      title: 'Consultants and new hires',
      text: 'Specialists, engineers and new employees who need a furnished home for a few months before finding something permanent.',
    },
  ],
  stepsTitle: 'How to rent a corporate apartment',
  steps: [
    {
      title: '1. Send a short brief',
      text: 'Location or worksite, number of people, start date, approximate length and needs such as parking or private bedrooms.',
    },
    {
      title: '2. Get a housing plan',
      text: 'We usually reply within a couple of hours and send a housing plan with addresses, prices and distance to the worksite, normally within 24 hours.',
    },
    {
      title: '3. One contract, one invoice',
      text: 'The company signs the agreement and receives one invoice per month, even when staff live at several addresses.',
    },
    {
      title: '4. One contact throughout',
      text: 'Staff changes, extensions or extra beds go through the same contact person at StayOnSite.',
    },
  ],
  citiesTitle: 'Corporate apartments by location',
  citiesIntro:
    'We have dedicated pages for the locations where we most often arrange housing, with areas, current projects and available homes.',
  cityLinkLabel: 'Corporate apartments in',
  citiesNote: 'Location not listed? We also arrange housing in other places on request.',
  faqTitle: 'Corporate apartment FAQ',
  faq: [
    {
      q: 'How much does a corporate apartment cost in Sweden?',
      a: 'The price depends on location, size, standard and length of stay. For stays longer than a month, a corporate apartment or a shared house is usually cheaper per person than a hotel. You receive a price per address in the housing plan, normally within 24 hours of your brief.',
    },
    {
      q: 'How long can we rent a corporate apartment?',
      a: 'Our corporate apartments are suited to assignments lasting several months, often the full project. Contract length, extension and notice are set per property and stated in the agreement.',
    },
    {
      q: 'Can private individuals rent a corporate apartment?',
      a: 'No. We rent to companies and organisations arranging housing for their staff. The company signs the agreement and pays the rent.',
    },
    {
      q: 'Who signs the agreement and how is it invoiced?',
      a: 'The renting company signs the agreement and receives one invoice per month, even when staff live in several apartments or locations.',
    },
    {
      q: 'Can colleagues share a corporate apartment?',
      a: 'Yes. Many choose apartments with one bedroom per person, or separate beds when two share a room. For larger crews we arrange whole houses.',
    },
    {
      q: 'How quickly can we get a corporate apartment?',
      a: 'We usually reply within a couple of hours and send a housing plan with addresses and prices normally within 24 hours. Move-in timing depends on availability in the area.',
    },
    {
      q: 'Do you arrange apartments in locations not listed here?',
      a: 'Yes. The list shows locations where we often arrange housing, but we also put together options elsewhere on request, especially near large projects and worksites.',
    },
  ],
  cityPageLink: 'How renting a corporate apartment in Sweden works: cost, contract and hotel comparison',
};

const pl: CorporateApartmentCopy = {
  metaTitle: 'Mieszkania firmowe w Szwecji dla ekip i projektów | StayOnSite',
  metaDescription:
    'Umeblowane mieszkania firmowe i domy w 40 miejscowościach w Szwecji dla pracowników na wielomiesięcznych kontraktach. Jedna umowa, jedna faktura miesięcznie.',
  nav: 'Mieszkania firmowe',
  breadcrumb: 'Nawigacja okruszkowa',
  eyebrow: 'Dla firm budowlanych, energetycznych, przemysłowych i montażowych',
  title: 'Mieszkania firmowe w Szwecji na długie kontrakty',
  intro:
    'Mieszkanie firmowe to umeblowane mieszkanie, które firma wynajmuje dla swoich pracowników na czas pracy w innej miejscowości. StayOnSite organizuje mieszkania firmowe i domy w całej Szwecji dla ekip, które zostają na miesiące, a nie na noce. Umowę podpisuje firma i otrzymuje jedną fakturę miesięcznie.',
  cta: 'Otrzymaj propozycje mieszkań',
  citiesCta: 'Wybierz miejscowość',
  fit: 'Wynajmujemy firmom i organizacjom, nie osobom prywatnym szukającym własnego mieszkania.',
  definitionTitle: 'Czym jest mieszkanie firmowe?',
  definition: [
    'Mieszkanie firmowe (po szwedzku företagslägenhet) to zwykłe mieszkanie z własną kuchnią i łazienką, wynajmowane z umeblowaniem firmie, a nie osobie prywatnej. Mieszkają w nim pracownicy, podwykonawcy lub konsultanci pracujący w okolicy przez określony czas.',
    'W odróżnieniu od hotelu pracownicy mają prawdziwy dom po pracy: miejsce do gotowania, prania i odpoczynku. Przy kontraktach trwających kilka miesięcy to rozwiązanie tańsze i wygodniejsze.',
    'Gdy cała ekipa ma mieszkać razem, dom jest często lepszym wyborem niż kilka mieszkań.',
  ],
  includedTitle: 'Co zwykle jest wliczone',
  included: [
    'Meble, łóżka i wyposażona kuchnia, gotowe od pierwszego dnia',
    'Wi-Fi, prąd i ogrzewanie w miesięcznym czynszu',
    'Dostęp do pralki w mieszkaniu lub w pralni',
    'Parking dla samochodów i busów serwisowych, gdy jest potrzebny',
    'Osobne łóżka, gdy współpracownicy dzielą mieszkanie',
  ],
  includedNote: 'Dokładny zakres różni się między obiektami i jest podany dla każdego adresu w planie zakwaterowania.',
  comparisonTitle: 'Mieszkanie firmowe, hotel czy aparthotel?',
  comparisonIntro:
    'Właściwy wybór zależy od długości pobytu, liczby osób i lokalizacji budowy. Tak zwykle wypada porównanie.',
  comparisonHeaders: ['Rodzaj', 'Najlepsze dla', 'Kuchnia i pranie', 'Typowy pobyt', 'Koszt w czasie'],
  comparison: [
    {
      option: 'Mieszkanie firmowe',
      bestFor: 'Od jednej do czterech osób na wielomiesięcznym kontrakcie',
      kitchen: 'Własna kuchnia, dostęp do pralki',
      stay: 'Od miesiąca do końca projektu',
      cost: 'Stały czynsz miesięczny, taniej za noc niż hotel przy dłuższym pobycie',
    },
    {
      option: 'Dom dla ekipy',
      bestFor: 'Ekipy od pięciu osób, które chcą mieszkać razem',
      kitchen: 'Własna kuchnia, często własna pralka',
      stay: 'Miesiące, często cały projekt',
      cost: 'Najniższy koszt na osobę przy pełnym obłożeniu',
    },
    {
      option: 'Aparthotel',
      bestFor: 'Krótsze kontrakty w większych miastach',
      kitchen: 'Aneks kuchenny lub kuchnia',
      stay: 'Od tygodni do kilku miesięcy',
      cost: 'Cena za noc, rabat przy dłuższej rezerwacji',
    },
    {
      option: 'Hotel',
      bestFor: 'Pojedyncze noce i krótkie wizyty',
      kitchen: 'Brak własnej kuchni',
      stay: 'Od nocy do tygodnia',
      cost: 'Najwyższy koszt za noc przy długim pobycie',
    },
  ],
  audienceTitle: 'Kto wynajmuje u nas mieszkania firmowe?',
  audience: [
    {
      title: 'Budownictwo i infrastruktura',
      text: 'Wykonawcy i podwykonawcy na budowach, drogach i kolei tam, gdzie brakuje miejsc hotelowych.',
    },
    {
      title: 'Energetyka i elektrownie jądrowe',
      text: 'Personel remontowy, monterzy i technicy w Forsmark, Ringhals i Oskarshamn oraz przy sieciach i farmach wiatrowych.',
    },
    {
      title: 'Centra danych i przemysł',
      text: 'Firmy instalacyjne i montażowe przy budowie centrów danych i dużych projektach przemysłowych.',
    },
    {
      title: 'Specjaliści i konsultanci',
      text: 'Inżynierowie i specjaliści, którzy potrzebują umeblowanego mieszkania na kilka miesięcy.',
    },
  ],
  stepsTitle: 'Jak wynająć mieszkanie firmowe',
  steps: [
    {
      title: '1. Wyślij krótki brief',
      text: 'Miejscowość lub budowa, liczba osób, data rozpoczęcia, przybliżona długość i wymagania, np. parking lub osobne sypialnie.',
    },
    {
      title: '2. Otrzymaj plan zakwaterowania',
      text: 'Zwykle odpowiadamy w ciągu kilku godzin, a plan z adresami, cenami i odległością do budowy wysyłamy zwykle w ciągu 24 godzin.',
    },
    {
      title: '3. Jedna umowa, jedna faktura',
      text: 'Umowę podpisuje firma i otrzymuje jedną fakturę miesięcznie, nawet gdy pracownicy mieszkają pod kilkoma adresami.',
    },
    {
      title: '4. Jeden opiekun przez cały kontrakt',
      text: 'Zmiany ekipy, przedłużenia i dodatkowe łóżka załatwiasz z tą samą osobą kontaktową.',
    },
  ],
  citiesTitle: 'Mieszkania firmowe według miejscowości',
  citiesIntro:
    'Mamy osobne strony dla miejscowości, w których najczęściej organizujemy zakwaterowanie, z dzielnicami, projektami i dostępnymi mieszkaniami.',
  cityLinkLabel: 'Mieszkania firmowe:',
  citiesNote: 'Nie ma Twojej miejscowości? Organizujemy zakwaterowanie także w innych miejscach na zapytanie.',
  faqTitle: 'Najczęstsze pytania o mieszkania firmowe',
  faq: [
    {
      q: 'Ile kosztuje mieszkanie firmowe w Szwecji?',
      a: 'Cena zależy od miejscowości, wielkości, standardu i długości wynajmu. Przy pobytach dłuższych niż miesiąc mieszkanie firmowe lub wspólny dom jest zwykle tańszy na osobę niż hotel. Cenę dla każdego adresu otrzymasz w planie zakwaterowania, zwykle w ciągu 24 godzin.',
    },
    {
      q: 'Na jak długo można wynająć mieszkanie firmowe?',
      a: 'Nasze mieszkania firmowe są przeznaczone na kontrakty trwające kilka miesięcy, często cały projekt. Długość umowy, przedłużenie i wypowiedzenie ustalane są dla każdego obiektu w umowie.',
    },
    {
      q: 'Czy osoba prywatna może wynająć mieszkanie firmowe?',
      a: 'Nie. Wynajmujemy firmom i organizacjom, które organizują zakwaterowanie dla pracowników. Umowę podpisuje i czynsz płaci firma.',
    },
    {
      q: 'Czy kilku pracowników może dzielić jedno mieszkanie?',
      a: 'Tak. Wiele firm wybiera mieszkania z osobną sypialnią dla każdej osoby lub osobnymi łóżkami. Dla większych ekip organizujemy całe domy.',
    },
    {
      q: 'Jak szybko można dostać mieszkanie firmowe?',
      a: 'Zwykle odpowiadamy w ciągu kilku godzin, a plan z adresami i cenami wysyłamy zwykle w ciągu 24 godzin. Termin wprowadzenia zależy od dostępności w okolicy.',
    },
    {
      q: 'Czy organizujecie mieszkania w miejscowościach spoza listy?',
      a: 'Tak. Lista pokazuje miejscowości, w których często organizujemy zakwaterowanie, ale przygotowujemy propozycje także w innych miejscach na zapytanie.',
    },
  ],
  cityPageLink: 'Mieszkania firmowe w Szwecji: koszty, umowa i porównanie z hotelem',
};

export const corporateApartmentCopy: Record<CorporateApartmentLocale, CorporateApartmentCopy> = { sv, en, pl };

export const toCorporateApartmentLocale = (language: string): CorporateApartmentLocale =>
  language === 'en' || language === 'pl' ? language : 'sv';
