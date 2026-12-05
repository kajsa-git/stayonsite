import { defineGuide, ls } from './common';

export const smedjebackenGuide = defineGuide({
  name: 'Smedjebacken',
  hero: ls(
    'Personalboende i Smedjebacken – för EcoDataCenters datacenterbygge och industrin',
    'Corporate housing in Smedjebacken – for the EcoDataCenter build and local industry',
    'Zakwaterowanie pracownicze w Smedjebacken – przy budowie centrum danych EcoDataCenter i w przemyśle',
  ),
  intro: ls(
    'EcoDataCenter planerar ett datacentercampus på 52 hektar i Röbackens industriområde i Smedjebacken. Förberedande mark- och vägarbeten väntas börja hösten 2026 och själva bygget runt mitten av 2027, med flera hundra personer från entreprenörer under byggtiden. StayOnSite hjälper företag att hitta möblerade hus och lägenheter i Smedjebacken, Ludvika och orterna runt omkring, med egna sovrum, parkering och en hyrestid som följer er etapp.',
    'EcoDataCenter is planning a 52-hectare data centre campus in the Röbacken industrial area in Smedjebacken. Preparatory ground and road works are expected to start in autumn 2026 and construction itself around mid-2027, with several hundred contractor staff during the build. StayOnSite helps companies find furnished houses and apartments in Smedjebacken, Ludvika and the surrounding villages, with private bedrooms, parking and a rental period that follows your phase.',
    'EcoDataCenter planuje kampus centrum danych o powierzchni 52 ha w strefie przemysłowej Röbacken w Smedjebacken. Prace przygotowawcze, ziemne i drogowe mają ruszyć jesienią 2026 r., a sama budowa około połowy 2027 r., z udziałem kilkuset pracowników firm wykonawczych. StayOnSite pomaga znaleźć umeblowane domy i mieszkania w Smedjebacken, Ludvice i okolicy, z własnymi sypialniami, parkingiem i okresem najmu dopasowanym do etapu prac.',
  ),
  metadata: ls(
    'Personalboende i Smedjebacken och Ludvika för EcoDataCenters datacenterbygge, Ovako och elnätsindustrin. Möblerade hus från tre månader. Svar oftast inom ett par timmar.',
    'Worker accommodation in Smedjebacken and Ludvika for the EcoDataCenter build, Ovako and the grid industry. Furnished houses from three months. Replies usually within a couple of hours.',
    'Zakwaterowanie pracownicze w Smedjebacken i Ludvice przy budowie EcoDataCenter, w Ovako i przemyśle sieciowym. Umeblowane domy od trzech miesięcy. Odpowiedź zwykle w ciągu kilku godzin.',
  ),
  projects: [
    {
      name: ls('EcoDataCenters campus i Röbacken', 'EcoDataCenter campus in Röbacken', 'Kampus EcoDataCenter w Röbacken'),
      description: ls(
        'Campuset blir EcoDataCenters tredje i Dalarna, efter Falun och Borlänge. Enligt planen startar bygget runt mitten av 2027 och det första datacentret tas i drift 2029, varefter campuset byggs ut i etapper. Miljötillstånd och bygglov återstår, så tidsplanen kan ändras. Ange när ert lag mobiliserar och hur bemanningen förändras, så planerar vi boendet efter det.',
        'The campus will be EcoDataCenter’s third in Dalarna, after Falun and Borlänge. According to the plan, construction starts around mid-2027 and the first data centre comes into operation in 2029, after which the campus is expanded in phases. The environmental and building permits are still pending, so the schedule may change. Tell us when your team mobilises and how staffing changes, and we plan the housing around that.',
        'Będzie to trzeci kampus EcoDataCenter w Dalarnie, po Falun i Borlänge. Zgodnie z planem budowa ruszy około połowy 2027 r., a pierwsze centrum danych zacznie działać w 2029 r.; potem kampus będzie rozbudowywany etapami. Pozwolenie środowiskowe i budowlane wciąż są w toku, więc harmonogram może się zmienić. Podaj, kiedy ekipa zaczyna i jak zmienia się obsada, a zaplanujemy zakwaterowanie.',
      ),
    },
    {
      name: ls('Ovako och stålindustrin', 'Ovako and the steel industry', 'Ovako i przemysł stalowy'),
      description: ls(
        'Ovakos stålverk i Smedjebacken ger ett återkommande behov av boende vid underhållsstopp, installationer och ombyggnader. Stopp innebär ofta många personer under kort tid, medan installationsprojekt kan pågå i månader.',
        'Ovako’s steelworks in Smedjebacken creates a recurring need for housing during maintenance shutdowns, installations and rebuilds. Shutdowns often bring many people for a short time, while installation projects can run for months.',
        'Huta Ovako w Smedjebacken regularnie potrzebuje noclegów przy postojach remontowych, instalacjach i przebudowach. Postoje oznaczają często wiele osób na krótko, a projekty instalacyjne mogą trwać miesiącami.',
      ),
    },
    {
      name: ls('Hitachi Energy och elnätet i Ludvika', 'Hitachi Energy and the grid in Ludvika', 'Hitachi Energy i sieć energetyczna w Ludvice'),
      description: ls(
        'Hitachi Energy har verksamhet både i Smedjebacken och i Ludvika, och datacentret kräver ny elanslutning. Nät- och installationsuppdrag i området kan därför ligga på andra adresser än själva campuset. Ange var arbetet utförs, så bedömer vi om en bas i Smedjebacken eller Ludvika passar bäst.',
        'Hitachi Energy operates in both Smedjebacken and Ludvika, and the data centre needs a new grid connection. Grid and installation assignments in the area may therefore be at other addresses than the campus itself. Tell us where the work is done and we will judge whether a base in Smedjebacken or Ludvika suits you best.',
        'Hitachi Energy działa zarówno w Smedjebacken, jak i w Ludvice, a centrum danych wymaga nowego przyłącza. Zlecenia sieciowe i instalacyjne mogą więc odbywać się pod innymi adresami niż sam kampus. Podaj, gdzie wykonywana jest praca, a ocenimy, czy lepsza będzie baza w Smedjebacken czy w Ludvice.',
      ),
    },
  ],
  areas: [
    {
      name: 'Smedjebacken',
      suitableFor: ls(
        'Kortast väg till Röbacken och Ovako, med butiker och service i centrum. Passar lag som vill bo nära bygget.',
        'The shortest journey to Röbacken and Ovako, with shops and services in the centre. Suits teams that want to live close to the build.',
        'Najkrótszy dojazd do Röbacken i Ovako, ze sklepami i usługami w centrum. Dla ekip, które chcą mieszkać blisko budowy.',
      ),
      check: ls(
        'Utbudet är begränsat och efterfrågan stiger när bygget startar. Fråga tidigt och kontrollera parkering för alla bilar.',
        'Supply is limited and demand rises when construction starts. Ask early and check parking for every vehicle.',
        'Oferta jest ograniczona, a popyt rośnie po rozpoczęciu budowy. Pytaj wcześnie i sprawdź parking dla wszystkich aut.',
      ),
    },
    {
      name: 'Ludvika',
      suitableFor: ls(
        'Större utbud av lägenheter och hus, och tågstation. Ett bra alternativ för större lag och för personal som också arbetar hos Hitachi Energy.',
        'A larger supply of apartments and houses, plus a railway station. A good option for larger teams and for staff who also work at Hitachi Energy.',
        'Większa oferta mieszkań i domów oraz stacja kolejowa. Dobra opcja dla większych ekip i osób pracujących także w Hitachi Energy.',
      ),
      check: ls(
        'Räkna med en kvarts bilresa till Smedjebacken. Ludvika har egna stora projekt, så utbudet kan vara ansträngt även där.',
        'Allow for a fifteen-minute drive to Smedjebacken. Ludvika has large projects of its own, so supply can be tight there too.',
        'Do Smedjebacken jest ok. 15 minut samochodem. Ludvika ma własne duże projekty, więc i tam oferta bywa ograniczona.',
      ),
    },
    {
      name: 'Söderbärke',
      suitableFor: ls(
        'Mindre ort öster om Smedjebacken med villor och hus vid sjöarna. Passar lag som vill bo tillsammans i ett större hus.',
        'A smaller village east of Smedjebacken with houses by the lakes. Suits teams that want to live together in a larger house.',
        'Mniejsza miejscowość na wschód od Smedjebacken z domami nad jeziorami. Dla ekip, które chcą mieszkać razem w większym domu.',
      ),
      check: ls(
        'Bil krävs. Fråga om antal separata sovrum och badrum, uppvärmning, tvätt och wifi.',
        'A car is essential. Ask about separate bedrooms and bathrooms, heating, laundry and wifi.',
        'Samochód jest niezbędny. Zapytaj o oddzielne sypialnie i łazienki, ogrzewanie, pranie i wifi.',
      ),
    },
    {
      name: 'Fagersta och Norberg',
      suitableFor: ls(
        'Ett alternativ österut när Smedjebacken och Ludvika är fullbokade.',
        'An option to the east when Smedjebacken and Ludvika are fully booked.',
        'Opcja na wschodzie, gdy Smedjebacken i Ludvika są zajęte.',
      ),
      check: ls(
        'Längre resväg. Jämför den dagliga körtiden för hela laget med kostnaden för ett boende närmare bygget.',
        'A longer journey. Compare the daily drive for the whole team with the cost of housing closer to the site.',
        'Dłuższy dojazd. Porównaj codzienny czas jazdy całej ekipy z kosztem noclegu bliżej budowy.',
      ),
    },
  ],
  planning: [
    {
      title: ls('Börja tidigt – flera stora projekt i samma region', 'Start early – several large projects in one region', 'Zacznij wcześnie – kilka dużych projektów w jednym regionie'),
      paragraphs: [
        ls(
          'Södra Dalarna har flera stora byggen samtidigt, med datacenter i Borlänge och Horndal och nätutbyggnad runt Ludvika. Skicka en förfrågan så snart ni vet ungefär när ni mobiliserar, även om datumen inte är spikade. Då hinner vi leta bland privata hus som inte annonseras.',
          'Southern Dalarna has several large builds at once, with data centres in Borlänge and Horndal and grid expansion around Ludvika. Send an enquiry as soon as you roughly know when you mobilise, even if the dates are not fixed. That gives us time to search among private houses that are not advertised.',
          'W południowej Dalarnie trwa jednocześnie kilka dużych budów: centra danych w Borlänge i Horndal oraz rozbudowa sieci wokół Ludviki. Wyślij zapytanie, gdy tylko wiesz mniej więcej, kiedy zaczynacie, nawet jeśli daty nie są ostateczne. Zyskamy czas na przeszukanie prywatnych domów, które nie są ogłaszane.',
        ),
      ],
    },
    {
      title: ls('Planera efter er etapp', 'Plan for your phase', 'Planuj pod swój etap'),
      paragraphs: [
        ls(
          'Mark- och vägarbeten, stomme, installation och driftsättning har olika bemanning och olika längd. Berätta hur bemanningen ser ut över tid, så föreslår vi en kombination av boenden där vissa kan sägas upp tidigare och andra förlängas.',
          'Ground and road works, structure, installation and commissioning have different crew sizes and durations. Tell us how your staffing changes over time, and we will propose a mix of housing where some can end early and others be extended.',
          'Roboty ziemne i drogowe, konstrukcja, instalacje i rozruch mają różną obsadę i czas trwania. Opisz, jak zmienia się obsada w czasie, a zaproponujemy zestaw noclegów, z których część można wypowiedzieć wcześniej, a inne przedłużyć.',
        ),
      ],
    },
    {
      title: ls('Äger du ett hus i Smedjebacken eller Ludvika?', 'Do you own a house in Smedjebacken or Ludvika?', 'Masz dom w Smedjebacken lub Ludvice?'),
      paragraphs: [
        ls(
          'Vi söker fler möblerade hus och lägenheter i området inför datacenterbygget. Företaget som hyr betalar en fast månadshyra, och du betalar ingen avgift till oss. Anmäl din bostad på sidan för husägare, så hör vi av oss.',
          'We are looking for more furnished houses and apartments in the area ahead of the data centre build. The company renting pays a fixed monthly rent, and you pay no fee to us. Register your home on the page for homeowners and we will be in touch.',
          'Szukamy kolejnych umeblowanych domów i mieszkań w okolicy w związku z budową centrum danych. Firma najmująca płaci stały czynsz miesięczny, a Ty nie płacisz nam żadnej prowizji. Zgłoś swój dom na stronie dla właścicieli, a skontaktujemy się z Tobą.',
        ),
      ],
    },
  ],
  faq: [
    {
      question: ls('Kan ni ordna boende för EcoDataCenters bygge i Smedjebacken?', 'Can you arrange housing for the EcoDataCenter build in Smedjebacken?', 'Czy możecie zorganizować noclegi przy budowie EcoDataCenter w Smedjebacken?'),
      answer: ls(
        'Ja. Skicka datum, antal personer, hur många separata sovrum ni behöver och hur många bilar laget har. Vi söker i Smedjebacken först och därefter i Ludvika och Söderbärke, och återkommer med ett förslag där restid, kostnad och villkor framgår.',
        'Yes. Send your dates, headcount, how many separate bedrooms you need and how many vehicles the team has. We search Smedjebacken first, then Ludvika and Söderbärke, and come back with a proposal showing travel time, cost and terms.',
        'Tak. Prześlij terminy, liczbę osób, liczbę oddzielnych sypialni i liczbę aut. Najpierw szukamy w Smedjebacken, potem w Ludvice i Söderbärke, i wracamy z propozycją zawierającą czas dojazdu, koszt i warunki.',
      ),
    },
    {
      question: ls('När börjar datacenterbygget i Smedjebacken?', 'When does the data centre build in Smedjebacken start?', 'Kiedy rusza budowa centrum danych w Smedjebacken?'),
      answer: ls(
        'Enligt EcoDataCenters plan börjar förberedande arbeten hösten 2026 och själva bygget runt mitten av 2027. Miljötillstånd och bygglov återstår, så tidsplanen kan ändras. Hör av er i god tid så bevakar vi utbudet åt er.',
        'According to EcoDataCenter’s plan, preparatory works start in autumn 2026 and construction itself around mid-2027. The environmental and building permits are still pending, so the schedule may change. Get in touch early and we will watch the market for you.',
        'Zgodnie z planem EcoDataCenter prace przygotowawcze zaczynają się jesienią 2026 r., a sama budowa około połowy 2027 r. Pozwolenia środowiskowe i budowlane są w toku, więc harmonogram może się zmienić. Odezwij się wcześnie, a będziemy dla Ciebie śledzić ofertę.',
      ),
    },
    {
      question: ls('Hur långt är det från Ludvika till Smedjebacken?', 'How far is Smedjebacken from Ludvika?', 'Jak daleko jest z Ludviki do Smedjebacken?'),
      answer: ls(
        'Ungefär en kvart med bil. Ludvika har fler bostäder och tågstation, så många lag väljer att bo där. Vi jämför restiden mot era skifttider innan ni bestämmer er.',
        'About fifteen minutes by car. Ludvika has more housing and a railway station, so many teams choose to live there. We compare the journey with your shift times before you decide.',
        'Ok. 15 minut samochodem. Ludvika ma więcej mieszkań i stację kolejową, więc wiele ekip mieszka tam. Przed decyzją porównujemy czas dojazdu z godzinami zmian.',
      ),
    },
  ],
  sources: [
    { title: 'EcoDataCenter – EcoDataCenter etablerar sig i Smedjebackens kommun', url: 'https://www.mynewsdesk.com/se/ecodatacenter/pressreleases/ecodatacenter-etablerar-sig-i-smedjebackens-kommun-staerker-dalarnas-position-som-ledande-infrastrukturregion-i-sverige-3462221' },
    { title: 'Siljan News – Beskedet: Datacenter byggs i Smedjebacken', url: 'https://www.siljannews.se/naringsliv/beskedet-datacenter-byggs-i-smedjebacken-kan-ge-150-jobb/' },
    { title: 'Energinyheter – Ny våg av datacenterinvesteringar i Sverige', url: 'https://www.energinyheter.se/20261005/35417/ny-vag-av-datacenterinvesteringar-i-sverige' },
  ],
  nearby: ['ludvika', 'borlange', 'horndal'],
});
