import { defineGuide, ls } from './common';

export const horndalGuide = defineGuide({
  name: 'Horndal',
  hero: ls(
    'Personalboende i Horndal och Avesta – för Googles datacenterbygge och industrin',
    'Corporate housing in Horndal and Avesta – for the Google data centre build and local industry',
    'Zakwaterowanie pracownicze w Horndal i Avesta – przy budowie centrum danych Google i w przemyśle',
  ),
  intro: ls(
    'Google bygger sitt första svenska datacenter i Horndal, med byggstart i juni 2026 och 2028 som mål för färdigställande. Det betyder entreprenörer inom mark, bygg, el och kyla på en ort med drygt tusen invånare och få hotellrum. StayOnSite hjälper er att hitta möblerade hus och lägenheter i Horndal, Avesta och orterna runt omkring, med egna sovrum, parkering och en hyrestid som följer er etapp av bygget.',
    'Google is building its first Swedish data centre in Horndal. Construction started in June 2026 and is due for completion in 2028. That brings groundwork, construction, electrical and cooling contractors to a village of just over a thousand residents and very few hotel rooms. StayOnSite helps you find furnished houses and apartments in Horndal, Avesta and the surrounding area, with private bedrooms, parking and a rental period matched to your phase of the build.',
    'Google buduje swoje pierwsze szwedzkie centrum danych w Horndal. Budowa ruszyła w czerwcu 2026 r., a zakończenie planowane jest na 2028 r. Do miejscowości liczącej nieco ponad tysiąc mieszkańców i mającej niewiele pokoi hotelowych przyjeżdżają firmy od robót ziemnych, budowlanych, elektrycznych i chłodniczych. StayOnSite pomaga znaleźć umeblowane domy i mieszkania w Horndal, Avesta i okolicy, z własnymi sypialniami, parkingiem i okresem najmu dopasowanym do etapu budowy.',
  ),
  metadata: ls(
    'Personalboende i Horndal och Avesta för Googles datacenterbygge och industrin. Möblerade hus med egna sovrum och parkering. Svar oftast inom ett par timmar.',
    'Corporate housing in Horndal and Avesta for the Google data centre build and local industry. Furnished houses with private bedrooms and parking. Replies usually within a couple of hours.',
    'Zakwaterowanie pracownicze w Horndal i Avesta przy budowie centrum danych Google. Umeblowane domy z własnymi sypialniami i parkingiem. Odpowiedź zwykle w ciągu kilku godzin.',
  ),
  projects: [
    {
      name: ls('Googles datacenter i Horndal', 'Google data centre in Horndal', 'Centrum danych Google w Horndal'),
      description: ls(
        'Google köpte marken av Avesta kommun 2017 och tog första spadtaget den 2 juni 2026. Bygglovet gäller en huvudbyggnad på cirka 29 000 kvadratmeter. Under byggtiden avlöser olika entreprenader varandra, och hur många som behöver bo nära bygget förändras från etapp till etapp. Ange när ert lag mobiliserar, hur många ni blir och om fler personer tillkommer senare, så planerar vi boendet efter det.',
        'Google bought the land from Avesta Municipality in 2017 and broke ground on 2 June 2026. The building permit covers a main building of around 29,000 square metres. Different contracts follow one another during construction, so the number of people who need housing near the site changes from phase to phase. Tell us when your team mobilises, how many you will be and whether more people join later, and we plan the housing around that.',
        'Google kupił działkę od gminy Avesta w 2017 r., a pierwszą łopatę wbito 2 czerwca 2026 r. Pozwolenie na budowę obejmuje budynek główny o powierzchni ok. 29 000 m². W trakcie budowy kolejne kontrakty następują po sobie, więc liczba osób potrzebujących noclegu zmienia się z etapu na etap. Podaj, kiedy ekipa zaczyna, ile osób będzie i czy ktoś dołączy później, a zaplanujemy zakwaterowanie pod ten harmonogram.',
      ),
    },
    {
      name: ls('Outokumpu och stålindustrin i Avesta', 'Outokumpu and the steel industry in Avesta', 'Outokumpu i przemysł stalowy w Avesta'),
      description: ls(
        'Outokumpus stålverk i Avesta ger ett återkommande behov av boende för underhåll, revisioner och installation. Stopp och revisioner innebär ofta många personer under en kort period, medan serviceuppdrag kan pågå i månader. Ange om ni arbetar skift och om laget behöver vara på plats före övriga entreprenörer.',
        'Outokumpu’s steelworks in Avesta creates a recurring need for housing for maintenance, shutdowns and installation work. Shutdowns often bring many people for a short period, while service contracts can run for months. Tell us whether you work shifts and whether the team needs to be on site before other contractors.',
        'Huta Outokumpu w Avesta regularnie potrzebuje noclegów dla ekip zajmujących się konserwacją, postojami remontowymi i montażem. Postoje oznaczają często wiele osób przez krótki czas, a kontrakty serwisowe mogą trwać miesiącami. Podaj, czy pracujecie na zmiany i czy ekipa musi być na miejscu przed innymi wykonawcami.',
      ),
    },
    {
      name: ls('Elnät och infrastruktur i södra Dalarna', 'Power grid and infrastructure in southern Dalarna', 'Sieć energetyczna i infrastruktura w południowej Dalarnie'),
      description: ls(
        'Ett datacenter kräver ny elanslutning, och Google har knutit avtal om ny förnybar el i Sverige. Nät-, väg- och VA-arbeten i området kan därför ligga på andra adresser än själva datacentret. Om ert uppdrag gäller ledningar eller anslutningar, ange var arbetet börjar och slutar, så kan vi bedöma om en bas i Horndal, Avesta eller Hedemora passar bäst.',
        'A data centre needs a new grid connection, and Google has signed agreements for new renewable power in Sweden. Grid, road and water works in the area may therefore be at other addresses than the data centre itself. If your assignment involves lines or connections, tell us where the work starts and ends so we can judge whether a base in Horndal, Avesta or Hedemora suits you best.',
        'Centrum danych wymaga nowego przyłącza energetycznego, a Google podpisał umowy na nową energię odnawialną w Szwecji. Prace sieciowe, drogowe i wodno-kanalizacyjne mogą więc odbywać się pod innymi adresami niż samo centrum danych. Jeśli zlecenie dotyczy linii lub przyłączy, podaj, gdzie praca się zaczyna i kończy, a ocenimy, czy lepsza będzie baza w Horndal, Avesta czy Hedemora.',
      ),
    },
  ],
  areas: [
    {
      name: 'Horndal',
      suitableFor: ls(
        'Kortast väg till datacentertomten. Passar lag som vill bo nära bygget och klara sig utan längre bilresor varje dag.',
        'The shortest journey to the data centre site. Suits teams that want to live close to the build without long daily drives.',
        'Najkrótszy dojazd na teren centrum danych. Dla ekip, które chcą mieszkać blisko budowy bez długich dojazdów.',
      ),
      check: ls(
        'Utbudet är litet och efterfrågan stiger under bygget. Börja tidigt, och fråga efter matbutik och service eftersom orten är liten.',
        'Supply is small and demand rises during the build. Start early, and check grocery shops and services, as the village is small.',
        'Oferta jest niewielka, a popyt rośnie w trakcie budowy. Zacznij wcześnie i sprawdź dostęp do sklepów i usług, bo miejscowość jest mała.',
      ),
    },
    {
      name: 'Avesta och Krylbo',
      suitableFor: ls(
        'Störst utbud av lägenheter och hus i kommunen, med butiker, restauranger och tågstationen Avesta Krylbo. Passar större lag och personal som reser hem med tåg mellan arbetsperioderna.',
        'The largest supply of apartments and houses in the municipality, with shops, restaurants and Avesta Krylbo railway station. Suits larger teams and staff who travel home by train between work periods.',
        'Największa oferta mieszkań i domów w gminie, ze sklepami, restauracjami i stacją kolejową Avesta Krylbo. Dla większych ekip i osób wracających do domu pociągiem między okresami pracy.',
      ),
      check: ls(
        'Räkna med cirka 25 kilometer till Horndal. Kontrollera körtiden mot skiftstarten och att alla servicebilar får plats vid bostaden.',
        'Allow for around 25 kilometres to Horndal. Check the drive against shift start times and that every work van can park at the property.',
        'Do Horndal jest ok. 25 km. Sprawdź czas dojazdu względem początku zmiany i czy wszystkie auta służbowe zmieszczą się przy obiekcie.',
      ),
    },
    {
      name: 'By och Folkärna',
      suitableFor: ls(
        'Landsbygd mellan Avesta och Horndal med villor och gårdar. Passar ett lag som vill bo tillsammans i ett större hus med egen tomt.',
        'Countryside between Avesta and Horndal with detached houses and farms. Suits a team that wants to live together in a larger house with its own plot.',
        'Tereny wiejskie między Avesta a Horndal z domami jednorodzinnymi i gospodarstwami. Dla ekipy, która chce mieszkać razem w większym domu z działką.',
      ),
      check: ls(
        'Bil krävs. Fråga om antal separata sovrum och badrum, uppvärmning, tvätt och wifi, och om huset kan hyras under hela er period.',
        'A car is essential. Ask about separate bedrooms and bathrooms, heating, laundry and wifi, and whether the house is available for your whole period.',
        'Samochód jest niezbędny. Zapytaj o oddzielne sypialnie i łazienki, ogrzewanie, pranie i wifi oraz czy dom jest dostępny przez cały okres.',
      ),
    },
    {
      name: 'Hedemora',
      suitableFor: ls(
        'Ett alternativ när Horndal och Avesta är fullbokade, eller när ert lag också arbetar mot Borlänge och Falun.',
        'An option when Horndal and Avesta are fully booked, or when your team also works towards Borlänge and Falun.',
        'Opcja, gdy Horndal i Avesta są zajęte lub gdy ekipa pracuje również w kierunku Borlänge i Falun.',
      ),
      check: ls(
        'Längre resväg till Horndal. Jämför den dagliga körtiden för hela laget med kostnaden för ett boende närmare bygget.',
        'A longer journey to Horndal. Compare the daily drive for the whole team with the cost of housing closer to the site.',
        'Dłuższy dojazd do Horndal. Porównaj codzienny czas jazdy całej ekipy z kosztem noclegu bliżej budowy.',
      ),
    },
  ],
  planning: [
    {
      title: ls('Boka tidigt – utbudet runt Horndal är litet', 'Book early – supply around Horndal is limited', 'Rezerwuj wcześnie – oferta wokół Horndal jest niewielka'),
      paragraphs: [
        ls(
          'Horndal har få lägenheter och nästan inga hotellrum, och flera entreprenörer söker boende samtidigt under bygget. Skicka en förfrågan så fort ni vet ungefär när ni mobiliserar, även om datumen inte är spikade. Då hinner vi leta bland privata hus i området som inte annonseras och stämma av med husägarna innan andra lag hinner före.',
          'Horndal has few apartments and almost no hotel rooms, and several contractors look for housing at the same time during the build. Send an enquiry as soon as you roughly know when you mobilise, even if the dates are not fixed. That gives us time to search among private houses in the area that are not advertised, and to agree terms with the owners before other teams get there first.',
          'W Horndal jest niewiele mieszkań i prawie nie ma pokoi hotelowych, a w czasie budowy wielu wykonawców szuka noclegów jednocześnie. Wyślij zapytanie, gdy tylko wiesz mniej więcej, kiedy zaczynacie, nawet jeśli daty nie są ostateczne. Zyskamy czas, by przeszukać prywatne domy w okolicy, które nie są ogłaszane, i uzgodnić warunki z właścicielami, zanim zrobią to inne ekipy.',
        ),
      ],
    },
    {
      title: ls('Planera efter er etapp, inte hela bygget', 'Plan for your phase, not the whole build', 'Planuj pod swój etap, a nie całą budowę'),
      paragraphs: [
        ls(
          'Mark- och grundarbeten, stomme, installation och driftsättning har olika bemanning och olika längd. Ett boende som passar sex personer under tre månader passar inte nödvändigtvis när laget växer till femton. Berätta hur bemanningen ser ut över tid, så kan vi föreslå en kombination av hus där vissa kan sägas upp tidigare och andra förlängas.',
          'Groundworks, structure, installation and commissioning have different crew sizes and different durations. Housing that suits six people for three months does not necessarily suit a team that grows to fifteen. Tell us how your staffing changes over time, and we can propose a mix of houses where some can end early and others be extended.',
          'Roboty ziemne, konstrukcja, instalacje i rozruch mają różną obsadę i różny czas trwania. Nocleg dla sześciu osób na trzy miesiące nie musi pasować, gdy ekipa urośnie do piętnastu. Opisz, jak zmienia się obsada w czasie, a zaproponujemy zestaw domów, z których część można wypowiedzieć wcześniej, a inne przedłużyć.',
        ),
      ],
    },
    {
      title: ls('Äger du ett hus i Horndal, Avesta eller Hedemora?', 'Do you own a house in Horndal, Avesta or Hedemora?', 'Masz dom w Horndal, Avesta lub Hedemorze?'),
      paragraphs: [
        ls(
          'Vi söker fler möblerade hus och lägenheter i området inför datacenterbygget. Företaget som hyr betalar en fast månadshyra, och du betalar ingen avgift till oss. Anmäl din bostad på sidan för husägare i Horndal, så hör vi av oss.',
          'We are looking for more furnished houses and apartments in the area ahead of the data centre build. The company renting pays a fixed monthly rent, and you pay no fee to us. Register your home on the page for homeowners in Horndal and we will be in touch.',
          'Szukamy kolejnych umeblowanych domów i mieszkań w okolicy w związku z budową centrum danych. Firma najmująca płaci stały czynsz miesięczny, a Ty nie płacisz nam żadnej prowizji. Zgłoś swój dom na stronie dla właścicieli w Horndal, a skontaktujemy się z Tobą.',
        ),
      ],
    },
  ],
  faq: [
    {
      question: ls('Kan ni ordna boende för arbete på Googles datacenter i Horndal?', 'Can you arrange housing for work on the Google data centre in Horndal?', 'Czy możecie zorganizować noclegi do pracy przy centrum danych Google w Horndal?'),
      answer: ls(
        'Ja. Skicka datum, antal personer, hur många separata sovrum ni behöver och hur många bilar laget har. Vi söker i Horndal först och därefter i Avesta, By och Hedemora om det behövs, och återkommer med ett förslag där restid, kostnad och villkor framgår.',
        'Yes. Send your dates, headcount, how many separate bedrooms you need and how many vehicles the team has. We search Horndal first, then Avesta, By and Hedemora if needed, and come back with a proposal showing travel time, cost and terms.',
        'Tak. Prześlij terminy, liczbę osób, liczbę potrzebnych oddzielnych sypialni i liczbę aut. Najpierw szukamy w Horndal, a w razie potrzeby w Avesta, By i Hedemorze, i wracamy z propozycją zawierającą czas dojazdu, koszt i warunki.',
      ),
    },
    {
      question: ls('Hur långt är det från Avesta till Horndal?', 'How far is Avesta from Horndal?', 'Jak daleko jest z Avesta do Horndal?'),
      answer: ls(
        'Cirka 25 kilometer. Avesta har betydligt fler bostäder, butiker och tågstationen Avesta Krylbo, så många lag väljer att bo där och köra till bygget. Vi jämför restiden mot era skifttider innan ni bestämmer er.',
        'Around 25 kilometres. Avesta has far more housing, shops and Avesta Krylbo railway station, so many teams choose to live there and drive to the site. We compare the journey with your shift times before you decide.',
        'Ok. 25 km. Avesta ma znacznie więcej mieszkań, sklepów i stację kolejową Avesta Krylbo, więc wiele ekip mieszka tam i dojeżdża na budowę. Przed decyzją porównujemy czas dojazdu z godzinami zmian.',
      ),
    },
    {
      question: ls('Har ni lediga boenden i Horndal just nu?', 'Do you have available housing in Horndal right now?', 'Czy macie teraz wolne noclegi w Horndal?'),
      answer: ls(
        'Publicerade boenden i området visas längre ned på sidan. Många hus i Horndal och Avesta hyrs ut utan att annonseras, så skicka en förfrågan även om listan är kort. Vi letar då bland privata husägare utifrån era datum och krav.',
        'Published properties in the area are shown further down this page. Many houses in Horndal and Avesta are let without being advertised, so send an enquiry even if the list is short. We then search among private owners based on your dates and requirements.',
        'Opublikowane oferty z okolicy są widoczne niżej na tej stronie. Wiele domów w Horndal i Avesta jest wynajmowanych bez ogłoszeń, więc wyślij zapytanie, nawet jeśli lista jest krótka. Poszukamy wtedy wśród prywatnych właścicieli według Twoich terminów i wymagań.',
      ),
    },
    {
      question: ls('Kan vi bo tillsammans i ett hus som lag?', 'Can our team live together in one house?', 'Czy nasza ekipa może mieszkać razem w jednym domu?'),
      answer: ls(
        'Ja, villor och gårdar runt Horndal och By passar ofta lag på fyra till åtta personer. Ange om alla behöver eget sovrum, hur många badrum som krävs och om ni behöver plats för arbetskläder och verktyg.',
        'Yes, detached houses and farms around Horndal and By often suit teams of four to eight. Tell us whether everyone needs a private bedroom, how many bathrooms you need and whether you need space for workwear and tools.',
        'Tak, domy i gospodarstwa wokół Horndal i By często pasują dla ekip od czterech do ośmiu osób. Podaj, czy każdy potrzebuje własnej sypialni, ile łazienek jest potrzebnych i czy potrzebujecie miejsca na odzież roboczą i narzędzia.',
      ),
    },
  ],
  sources: [
    { title: 'Google – Datacenter i Horndal', url: 'https://datacenters.google/locations/horndal/' },
    { title: 'Google – Google tar spadtaget för sitt första datacenter i Sverige', url: 'https://blog.google/intl/sv-se/foretagsnyheter/google-tar-spadtaget-for-sitt-forsta-datacenter-i-sverige/' },
    { title: 'SVT Dalarna – Beskedet: Google bygger datacenter i Horndal', url: 'https://www.svt.se/nyheter/lokalt/dalarna/beskedet-google-bygger-datacenter-i-horndal' },
    { title: 'Fastighetsvärlden – Googles jättebygge har fått bygglov i Horndal', url: 'https://www.fastighetsvarlden.se/notiser/googles-jattebygge-har-fatt-bygglov-i-horndal/' },
  ],
  nearby: ['falun', 'gavle'],
});
