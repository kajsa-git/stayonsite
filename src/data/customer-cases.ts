import type { LocalizedString } from '@/types/localized';

/**
 * Kundcase. Varje case hör till en ort och visas automatiskt på den ortens
 * stadssida. Startsidan visar FEATURED_CASE_ID och länkar vidare till orten.
 *
 * Bara bekräftade fakta: inga kundnamn, inga adresser.
 */
export interface CustomerCase {
  id: string;
  citySlug: string;
  image: {
    src: string;
    srcSet?: string;
    alt: LocalizedString;
    /** CSS object-position, t.ex. 'center bottom'. */
    position?: string;
  };
  title: LocalizedString;
  subtitle: LocalizedString;
  timeline: { title: LocalizedString; description: LocalizedString }[];
}

export const FEATURED_CASE_ID = 'oskarshamn-okg';

export const customerCases: CustomerCase[] = [
  {
    id: 'oskarshamn-okg',
    citySlug: 'oskarshamn',
    image: {
      src: '/images/case-okg-oskarshamn-1200.webp',
      srcSet:
        '/images/case-okg-oskarshamn-768.webp 768w, /images/case-okg-oskarshamn-1200.webp 1200w, /images/case-okg-oskarshamn.webp 1672w',
      alt: {
        sv: 'Rött trähus vid kusten med arbetsbilar parkerade på gårdsplanen i morgonljus.',
        en: 'Red wooden house on the coast with work vans parked in the yard in the morning light.',
        pl: 'Czerwony drewniany dom na wybrzeżu z samochodami firmowymi zaparkowanymi na podwórzu w porannym świetle.',
      },
      // Huset + arbetsbilarna till höger i bilden ska synas, texten ligger till vänster.
      position: '75% center',
    },
    title: {
      sv: '10 sängplatser vid OKG, och 6 till samma dag när laget växte',
      en: '10 beds at OKG, and 6 more the same day when the team grew',
      pl: '10 miejsc noclegowych przy OKG i 6 kolejnych tego samego dnia, gdy ekipa się powiększyła',
    },
    subtitle: {
      sv: 'Entreprenad och underhåll vid OKG i Oskarshamn.',
      en: 'Contracting and maintenance at OKG in Oskarshamn.',
      pl: 'Prace wykonawcze i serwisowe w OKG w Oskarshamn.',
    },
    timeline: [
      {
        title: { sv: 'Start · 10 sängplatser', en: 'Start · 10 beds', pl: 'Start · 10 miejsc' },
        description: {
          sv: 'Boende för hela laget nära arbetsplatsen.',
          en: 'Housing for the whole team close to the worksite.',
          pl: 'Zakwaterowanie dla całej ekipy blisko miejsca pracy.',
        },
      },
      {
        title: {
          sv: 'En månad in · 6 till samma dag',
          en: 'One month in · 6 more the same day',
          pl: 'Po miesiącu · 6 kolejnych tego samego dnia',
        },
        description: {
          sv: 'De nya skulle bo nära sina kollegor, med plats för alla bilar. Det var ordnat samma dag.',
          en: 'The new arrivals wanted to stay near their colleagues, with room for every car. It was arranged the same day.',
          pl: 'Nowe osoby miały mieszkać blisko kolegów, z miejscem na wszystkie samochody. Załatwiliśmy to tego samego dnia.',
        },
      },
      {
        title: {
          sv: 'Fler uppdrag vid OKG',
          en: 'More assignments at OKG',
          pl: 'Kolejne zlecenia przy OKG',
        },
        description: {
          sv: 'Vi har också ordnat boende för 30 personer under ett år, med en kombination av egna och inhyrda boenden.',
          en: 'We have also housed 30 people for a full year, combining our own and rented accommodation.',
          pl: 'Zakwaterowaliśmy też 30 osób na cały rok, łącząc własne i wynajmowane lokale.',
        },
      },
    ],
  },
  {
    id: 'monsteras-arbetslag',
    citySlug: 'monsteras',
    image: {
      src: '/images/homeowner-cities/monsteras.webp',
      alt: {
        sv: 'Miljöbild från Mönsterås.',
        en: 'View of Mönsterås.',
        pl: 'Widok Mönsterås.',
      },
      position: 'center',
    },
    title: {
      sv: 'Ett arbetslag blev tre, med boende i Mönsterås i åtta månader',
      en: 'One crew became three, housed in Mönsterås for eight months',
      pl: 'Jedna ekipa zamieniła się w trzy, z zakwaterowaniem w Mönsterås przez osiem miesięcy',
    },
    subtitle: {
      sv: 'Projektledaren behövde först boende för ett lag. Sedan kom två lag till med mycket kort varsel.',
      en: 'The project manager first needed housing for one crew. Then two more crews arrived at very short notice.',
      pl: 'Kierownik projektu najpierw potrzebował noclegu dla jednej ekipy. Potem, w bardzo krótkim czasie, dołączyły dwie kolejne.',
    },
    timeline: [
      {
        title: { sv: 'Start · Ett arbetslag', en: 'Start · One crew', pl: 'Start · Jedna ekipa' },
        description: {
          sv: 'Boende för det första laget när projektet drog i gång.',
          en: 'Housing for the first crew as the project got under way.',
          pl: 'Zakwaterowanie dla pierwszej ekipy na start projektu.',
        },
      },
      {
        title: {
          sv: 'Kort varsel · Två lag till',
          en: 'Short notice · Two more crews',
          pl: 'Krótki termin · Dwie kolejne ekipy',
        },
        description: {
          sv: 'Boendet var klart när de nya lagen kom.',
          en: 'Housing was ready when the new crews arrived.',
          pl: 'Zakwaterowanie było gotowe, gdy przyjechały nowe ekipy.',
        },
      },
      {
        title: { sv: '8 månader', en: '8 months', pl: '8 miesięcy' },
        description: {
          sv: 'Vi höll i boendet för alla lagen under hela projektet.',
          en: 'We handled housing for every crew throughout the project.',
          pl: 'Zajmowaliśmy się zakwaterowaniem wszystkich ekip przez cały projekt.',
        },
      },
    ],
  },
  {
    id: 'saffle-solcellspark',
    citySlug: 'saffle',
    image: {
      src: '/images/solar-park-saffle-1200.webp',
      srcSet:
        '/images/solar-park-saffle-768.webp 768w, /images/solar-park-saffle-1200.webp 1200w, /images/solar-park-saffle.webp 1536w',
      alt: {
        sv: 'Rader av solpaneler vid skogsbrynet i kvällsljus.',
        en: 'Rows of solar panels at the edge of a forest in the evening light.',
        pl: 'Rzędy paneli słonecznych na skraju lasu w wieczornym świetle.',
      },
      position: 'center bottom',
    },
    title: {
      sv: 'Så hjälpte vi ett polskt bolag med 45 montörer i Säffle',
      en: 'How we helped a Polish company house 45 installers in Säffle',
      pl: 'Jak pomogliśmy polskiej firmie zakwaterować 45 monterów w Säffle',
    },
    subtitle: {
      sv: 'Solcellspark med kort varsel, från förfrågan till inflytt på 48 timmar.',
      en: 'Solar park on short notice, from inquiry to move-in within 48 hours.',
      pl: 'Farma fotowoltaiczna w krótkim czasie, od zapytania do wprowadzki w 48 godzin.',
    },
    timeline: [
      {
        title: { sv: '24 h · Förslag', en: '24 h · Proposal', pl: '24 h · Oferta' },
        description: {
          sv: 'Tre alternativ skickades samma dygn tack vare lokala hyresvärdar.',
          en: 'Three options were sent the same day thanks to local landlords.',
          pl: 'Dzięki lokalnym wynajmującym w ciągu doby przedstawiliśmy trzy opcje.',
        },
      },
      {
        title: { sv: '48 h · Inflytt', en: '48 h · Move-in', pl: '48 h · Wprowadzka' },
        description: {
          sv: 'Teamet flyttade in i fullt möblerade hus och lägenheter.',
          en: 'The team moved into fully furnished houses and apartments.',
          pl: 'Ekipa wprowadziła się do w pełni umeblowanych domów i mieszkań.',
        },
      },
      {
        title: { sv: 'Vidare samarbete', en: 'Ongoing partnership', pl: 'Dalsza współpraca' },
        description: {
          sv: 'Kunden använder oss nu vid tre etableringar i Sverige.',
          en: 'The customer now uses us for three sites in Sweden.',
          pl: 'Klient korzysta dziś z naszych usług przy trzech projektach w Szwecji.',
        },
      },
    ],
  },
];

export const getCustomerCase = (id: string) => customerCases.find((c) => c.id === id);

export const casesForCity = (citySlug: string) =>
  customerCases.filter((c) => c.citySlug === citySlug);
