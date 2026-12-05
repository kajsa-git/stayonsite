import { defineGuide, ls } from './common';

export const kalmarGuide = defineGuide({
  name: 'Kalmar',
  hero: ls(
    'Företagsboende i Kalmar – för hamn, sjukhus och industrin längs E22',
    'Corporate housing in Kalmar – for port, hospital and industrial projects along the E22',
    'Zakwaterowanie firmowe w Kalmarze – dla portu, szpitala i przemysłu wzdłuż E22',
  ),
  intro: ls(
    'Behöver ni möblerade företagsbostäder i Kalmar för ett arbetslag? Hamnen på Tjärhovet, Länssjukhuset och industrin norrut längs E22 mot Mönsterås och Oskarshamn ställer olika krav på läge och resväg. StayOnSite hjälper er att jämföra hus och lägenheter i Kalmar och orterna runt omkring utifrån arbetsplatsens infart, separata sovrum, parkering och hur bemanningen förändras under uppdraget.',
    'Need furnished corporate housing in Kalmar for a project team? The port at Tjärhovet, Kalmar County Hospital and the industry north along the E22 towards Mönsterås and Oskarshamn call for different locations and travel arrangements. StayOnSite helps you compare houses and apartments in Kalmar and the surrounding towns by worksite entrance, private bedrooms, parking and how staffing changes during the assignment.',
    'Potrzebujesz umeblowanego zakwaterowania firmowego w Kalmarze dla ekipy? Port na Tjärhovet, szpital wojewódzki i przemysł na północ wzdłuż E22 w stronę Mönsterås i Oskarshamn wymagają różnych lokalizacji i dojazdów. StayOnSite pomaga porównać domy i mieszkania w Kalmarze i okolicy według wjazdu na teren pracy, własnych sypialni, parkingu i zmian obsady w trakcie zlecenia.',
  ),
  metadata: ls(
    'Företagsboende i Kalmar för hamn, sjukhus och industri längs E22. Jämför områden, se publicerade bostäder och planera sovrum, skift och resväg för laget.',
    'Corporate housing in Kalmar for port, hospital and industrial projects along the E22. Compare areas, explore properties and plan bedrooms, shifts and travel.',
    'Zakwaterowanie firmowe w Kalmarze dla portu, szpitala i przemysłu wzdłuż E22. Porównaj okolice i obiekty. Zaplanuj sypialnie, zmiany oraz dojazd.',
  ),
  projects: [
    {
      name: ls('Kalmar hamn och Tjärhovet', 'Port of Kalmar and Tjärhovet', 'Port Kalmar i Tjärhovet'),
      description: ls(
        'Kalmar hamn hanterar bland annat petroleum, skogs-, jordbruks- och bulkprodukter, och godset går vidare med lastbil. Kommunens detaljplan för norra Tjärhovet ska ge plats för en ny kaj och upplagsyta, och hamnen har tillstånd att muddra till 10,5 meters djup vid den nya kajen. För mark-, kaj- eller servicearbete i hamnen behöver ni ange vilken del av området uppdraget gäller och var laget ska samlas.',
        'The Port of Kalmar handles petroleum, forestry, agricultural and bulk products, among other cargo, which travels on by lorry. The municipal zoning plan for northern Tjärhovet provides for a new quay and storage area, and the port holds a permit to deepen the berth at the new quay to 10.5 metres. For groundwork, quay or service work in the port, specify which part of the area the assignment concerns and where the team will assemble.',
        'Port w Kalmarze obsługuje m.in. paliwa, produkty leśne, rolne i masowe, które dalej jadą ciężarówkami. Gminny plan zagospodarowania północnej części Tjärhovet przewiduje nowe nabrzeże i plac składowy, a port ma pozwolenie na pogłębienie do 10,5 m przy nowym nabrzeżu. Przy robotach ziemnych, nabrzeżowych lub serwisowych podaj, której części portu dotyczy zlecenie i gdzie ekipa ma się zbierać.',
      ),
    },
    {
      name: ls('Länssjukhuset i Kalmar', 'Kalmar County Hospital', 'Szpital wojewódzki w Kalmarze'),
      description: ls(
        'Region Kalmar län har byggt en ny byggnad i sex våningar för onkologi och PET-CT vid Länssjukhuset, med två nya strålbehandlingsbunkrar, och har byggt om och till en angränsande byggnad. Arbete på ett sjukhus i drift innebär ofta fasta arbetstider, angivna infarter och samordning med vården. Ange arbetsplatsens entré, arbetstider och hur många som behöver parkering, så kan boendet jämföras mot de förutsättningarna.',
        'Region Kalmar County has built a new six-storey oncology and PET-CT building at the county hospital, with two new radiotherapy bunkers, and rebuilt and extended an adjoining building. Work at an operating hospital often means fixed working hours, designated entrances and coordination with clinical staff. Include the site entrance, working hours and how many vehicles need parking, so housing can be compared against those conditions.',
        'Region Kalmar wybudował przy szpitalu wojewódzkim nowy sześciokondygnacyjny budynek onkologii i PET-CT z dwoma nowymi bunkrami do radioterapii oraz przebudował i rozbudował sąsiedni budynek. Praca w czynnym szpitalu oznacza często stałe godziny, wyznaczone wjazdy i koordynację z personelem medycznym. Podaj wejście na teren budowy, godziny pracy i liczbę aut do zaparkowania, aby porównać noclegi z tymi warunkami.',
      ),
    },
    {
      name: ls('Industri och energi norr om Kalmar', 'Industry and energy north of Kalmar', 'Przemysł i energetyka na północ od Kalmaru'),
      description: ls(
        'Södras massabruk och sågverk i Mönsterås och OKG:s kärnkraftverk i Simpevarp norr om Oskarshamn ligger längs E22 norr om Kalmar. Södra bygger en ny anläggning för sulfatlignin i Mönsterås som enligt bolaget ska tas i drift 2027. För lag som arbetar där kan Kalmar vara ett alternativ tack vare utbudet av bostäder och service. Jämför då den dagliga körtiden med ett boende närmare arbetsplatsen, och stäm av passerrutiner och samlingsplats med beställaren.',
        'Södra’s pulp mill and sawmill in Mönsterås and OKG’s nuclear power plant at Simpevarp north of Oskarshamn lie along the E22 north of Kalmar. Södra is building a new sulphate lignin plant in Mönsterås, which the company plans to bring into operation in 2027. For teams working there, Kalmar can be an option thanks to its supply of housing and services. In that case, compare the daily drive with housing closer to the site, and confirm access procedures and the assembly point with the client.',
        'Celuloza i tartak Södra w Mönsterås oraz elektrownia jądrowa OKG w Simpevarp na północ od Oskarshamn leżą przy E22 na północ od Kalmaru. Södra buduje w Mönsterås nową instalację ligniny siarczanowej, którą według firmy uruchomi w 2027 r. Dla ekip pracujących tam Kalmar może być opcją ze względu na ofertę mieszkań i usług. Porównaj wtedy codzienny dojazd z noclegiem bliżej zakładu, a procedury wejścia i miejsce zbiórki uzgodnij ze zleceniodawcą.',
      ),
    },
  ],
  areas: [
    {
      name: 'Kvarnholmen och centrala Kalmar',
      suitableFor: ls(
        'För personal som vill ha butiker, restauranger och tågstationen nära, eller som roterar hem med tåg eller flyg. Kvarnholmen ligger intill hamnområdet på Tjärhovet.',
        'For staff who want shops, restaurants and the railway station close by, or who rotate home by train or plane. Kvarnholmen lies next to the port area at Tjärhovet.',
        'Dla osób, które chcą mieć blisko sklepy, restauracje i dworzec lub wracają do domu pociągiem albo samolotem. Kvarnholmen sąsiaduje z terenem portu na Tjärhovet.',
      ),
      check: ls(
        'Parkering för alla servicebilar och boendeparkering i stadskärnan. Ett centralt läge innebär inte automatiskt kort väg till sjukhusets eller hamnens infart.',
        'Parking for every work van and residents’ parking rules in the town centre. A central address does not automatically mean a short route to the hospital or port entrance.',
        'Parking dla wszystkich aut służbowych i zasady parkowania dla mieszkańców w centrum. Centralny adres nie oznacza automatycznie krótkiej drogi do wjazdu do szpitala lub portu.',
      ),
    },
    {
      name: 'Lindsdal',
      suitableFor: ls(
        'Tätort norr om Kalmar med villor och radhus. Relevant att jämföra för lag som ska arbeta norrut längs E22 eller vill bo tillsammans i ett större hus.',
        'A suburb north of Kalmar with detached and terraced houses. Worth comparing for teams working north along the E22 or wanting to share a larger house.',
        'Miejscowość na północ od Kalmaru z domami jednorodzinnymi i szeregowymi. Warto ją porównać dla ekip pracujących na północ wzdłuż E22 lub chcących mieszkać razem w większym domu.',
      ),
      check: ls(
        'Bil eller samåkning till arbetsplatsen, antal separata sovrum och badrum samt plats för tvätt och arbetskläder.',
        'A car or shared transport to the worksite, the number of separate bedrooms and bathrooms, and space for laundry and workwear.',
        'Samochód lub wspólny dojazd do pracy, liczba oddzielnych sypialni i łazienek oraz miejsce na pranie i odzież roboczą.',
      ),
    },
    {
      name: 'Smedby och Ljungbyholm',
      suitableFor: ls(
        'Orter väster och sydväst om Kalmar. Ett alternativ när utbudet i staden är begränsat för er period eller när laget vill ha villa med egen tomt.',
        'Towns west and south-west of Kalmar. An option when supply in the town is limited for your dates or when the team wants a house with its own plot.',
        'Miejscowości na zachód i południowy zachód od Kalmaru. Opcja, gdy oferta w mieście jest ograniczona w danym terminie lub ekipa chce domu z własną działką.',
      ),
      check: ls(
        'Restid till den konkreta arbetsplatsen vid skiftstart och om alla i laget har tillgång till bil. Kontrollera att samma hus kan hyras under hela den avtalade perioden.',
        'Travel time to the actual worksite at shift start and whether everyone has access to a car. Check that the same house is available for the whole agreed period.',
        'Czas dojazdu do konkretnego miejsca pracy na początek zmiany i czy wszyscy mają dostęp do auta. Sprawdź, czy ten sam dom jest dostępny przez cały uzgodniony okres.',
      ),
    },
    {
      name: 'Färjestaden',
      suitableFor: ls(
        'Ort på Öland i Mörbylånga kommun, vid Ölandsbrons fäste. Kan tas med i jämförelsen för arbete i östra Kalmar eller när utbudet på fastlandet inte räcker.',
        'A town on Öland in Mörbylånga Municipality, at the end of the Öland Bridge. Can be included for work in eastern Kalmar or when supply on the mainland is insufficient.',
        'Miejscowość na Olandii w gminie Mörbylånga, przy przyczółku mostu olandzkiego. Można ją uwzględnić przy pracy we wschodnim Kalmarze lub gdy brakuje ofert na lądzie.',
      ),
      check: ls(
        'Hela resvägen går över Ölandsbron. Räkna med körtiden i rusningstrafik och jämför med ett boende på fastlandet om arbetet ligger norr eller väster om Kalmar.',
        'Every journey crosses the Öland Bridge. Allow for peak-hour driving times and compare with housing on the mainland if the work is north or west of Kalmar.',
        'Każdy dojazd prowadzi przez most olandzki. Uwzględnij czas jazdy w godzinach szczytu i porównaj z noclegiem na lądzie, jeśli praca jest na północ lub zachód od Kalmaru.',
      ),
    },
  ],
  planning: [
    {
      title: ls('Ange rätt arbetsplats, inte bara staden', 'Specify the worksite, not just the town', 'Podaj miejsce pracy, a nie tylko miasto'),
      paragraphs: [
        ls(
          'Ett uppdrag med Kalmar i förfrågan kan gälla hamnen, Länssjukhuset eller en industri flera mil norrut. Skriv arbetsplatsens adress, infart och samlingsplats, och ange om laget ska arbeta på mer än en plats under perioden. Då kan vi jämföra bostäder efter den faktiska körvägen och avgöra om en bas i Kalmar eller ett boende närmare arbetsplatsen ger kortast och mest förutsägbar resväg.',
          'An enquiry that says Kalmar may concern the port, the county hospital or an industrial site several tens of kilometres to the north. Include the worksite address, entrance and assembly point, and state whether the team will work at more than one location during the period. We can then compare properties by the actual route and judge whether a base in Kalmar or housing closer to the site gives the shortest and most predictable journey.',
          'Zapytanie z hasłem Kalmar może dotyczyć portu, szpitala lub zakładu położonego kilkadziesiąt kilometrów na północ. Podaj adres, wjazd i miejsce zbiórki oraz czy ekipa będzie pracować w kilku miejscach. Porównamy wtedy obiekty według rzeczywistej trasy i ocenimy, czy baza w Kalmarze, czy nocleg bliżej zakładu da najkrótszy i najbardziej przewidywalny dojazd.',
        ),
      ],
    },
    {
      title: ls('Planera för personalbyten och resor hem', 'Plan for crew changes and travel home', 'Zaplanuj zmiany składu i powroty do domu'),
      paragraphs: [
        ls(
          'Kalmar har tågstation och Kalmar Öland Airport väster om centrum, vilket påverkar var det är praktiskt att bo om personalen roterar hem mellan arbetsperioderna. Ange hur ofta laget byts ut, om personer ska lämnas av vid station eller flygplats och om rummen behöver vara tillgängliga för nya personer samma dag. Be att boendeförslaget skiljer på fasta rum och rum som bara behövs under vissa veckor.',
          'Kalmar has a railway station and Kalmar Öland Airport west of the centre, which affects where it is practical to live if staff rotate home between work periods. State how often the team changes, whether people need dropping off at the station or airport, and whether rooms must be ready for new staff on the same day. Ask for a proposal that separates permanent rooms from rooms needed only in certain weeks.',
          'Kalmar ma dworzec kolejowy i lotnisko Kalmar Öland Airport na zachód od centrum, co wpływa na wybór miejsca zamieszkania przy rotacjach pracowników. Podaj, jak często zmienia się skład ekipy, czy trzeba kogoś odwozić na dworzec lub lotnisko i czy pokoje muszą być gotowe dla nowych osób tego samego dnia. Poproś o propozycję, która oddziela stałe pokoje od pokoi potrzebnych tylko w niektórych tygodniach.',
        ),
      ],
    },
    {
      title: ls('Jämför ett samlat hus med flera lägenheter', 'Compare one shared house with several apartments', 'Porównaj wspólny dom z kilkoma mieszkaniami'),
      paragraphs: [
        ls(
          'Ett större hus i Lindsdal eller Ljungbyholm kan förenkla samåkning, medan lägenheter i centrala Kalmar kan passa personal med olika arbetstider eller arbetsplatser. Räkna samman hyra, service och antalet fordon för båda uppläggen. Kontrollera sovrum, badrum, kökskapacitet och möjlighet till vila för den som arbetar natt innan ni bestämmer er.',
          'A larger house in Lindsdal or Ljungbyholm can simplify shared driving, while apartments in central Kalmar may suit staff with different hours or worksites. Add up rent, services and the number of vehicles for both arrangements. Check bedrooms, bathrooms, cooking capacity and rest conditions for night workers before deciding.',
          'Większy dom w Lindsdal lub Ljungbyholm może ułatwić wspólne dojazdy, a mieszkania w centrum Kalmaru mogą pasować osobom o różnych godzinach lub miejscach pracy. Zsumuj czynsz, usługi i liczbę pojazdów dla obu wariantów. Przed decyzją sprawdź sypialnie, łazienki, kuchnię i warunki odpoczynku dla pracujących w nocy.',
        ),
      ],
    },
  ],
  faq: [
    {
      question: ls('Kan ni ordna boende för arbete i Kalmar hamn?', 'Can you arrange housing for work at the Port of Kalmar?', 'Czy możecie zorganizować noclegi do pracy w porcie Kalmar?'),
      answer: ls(
        'Ja. Ange om uppdraget gäller Tjärhovet eller någon annan del av hamnen, tillsammans med infart, skift och antal fordon. Vi jämför bostäder i centrala Kalmar och orterna runt omkring efter den faktiska körvägen. Stäm av passerrutiner och samlingsplats med beställaren.',
        'Yes. State whether the assignment concerns Tjärhovet or another part of the port, along with the entrance, shifts and number of vehicles. We compare properties in central Kalmar and the surrounding towns by the actual route. Confirm access procedures and the assembly point with your client.',
        'Tak. Podaj, czy zlecenie dotyczy Tjärhovet, czy innej części portu, a także wjazd, zmiany i liczbę pojazdów. Porównamy obiekty w centrum Kalmaru i okolicy według rzeczywistej trasy. Procedury wejścia i miejsce zbiórki uzgodnij ze zleceniodawcą.',
      ),
    },
    {
      question: ls('Är det rimligt att bo i Kalmar och arbeta i Mönsterås eller Oskarshamn?', 'Is it reasonable to live in Kalmar and work in Mönsterås or Oskarshamn?', 'Czy warto mieszkać w Kalmarze i pracować w Mönsterås lub Oskarshamn?'),
      answer: ls(
        'Det beror på skifttider, antal bilar och hur länge uppdraget pågår. Kalmar har ett större utbud av bostäder och service, men resvägen längs E22 tillkommer varje dag. Vi kan ta fram förslag både i Kalmar och närmare arbetsplatsen så att ni kan jämföra kostnad och restid.',
        'It depends on shift times, the number of vehicles and how long the assignment lasts. Kalmar has a larger supply of housing and services, but the drive along the E22 is added every day. We can propose options both in Kalmar and closer to the worksite so you can compare cost and travel time.',
        'Zależy to od godzin zmian, liczby aut i długości zlecenia. Kalmar ma większą ofertę mieszkań i usług, ale codziennie dochodzi dojazd wzdłuż E22. Możemy przygotować propozycje zarówno w Kalmarze, jak i bliżej zakładu, aby porównać koszt i czas dojazdu.',
      ),
    },
    {
      question: ls('Kan vi bo på Öland och arbeta i Kalmar?', 'Can we live on Öland and work in Kalmar?', 'Czy możemy mieszkać na Olandii i pracować w Kalmarze?'),
      answer: ls(
        'Färjestaden ligger vid Ölandsbron och kan vara ett alternativ, särskilt för arbete i östra Kalmar. Jämför körtiden över bron vid era skiftbyten med ett boende på fastlandet, och kontrollera att det finns parkering för alla fordon vid bostaden.',
        'Färjestaden lies at the Öland Bridge and can be an option, especially for work in eastern Kalmar. Compare the drive across the bridge at your shift changes with housing on the mainland, and check there is parking for every vehicle at the property.',
        'Färjestaden leży przy moście olandzkim i może być opcją, zwłaszcza przy pracy we wschodnim Kalmarze. Porównaj czas przejazdu przez most w godzinach zmian z noclegiem na lądzie i sprawdź, czy przy obiekcie jest parking dla wszystkich aut.',
      ),
    },
    {
      question: ls('Kan flera yrkesgrupper dela boende utan att dela sovrum?', 'Can different trades share housing without sharing bedrooms?', 'Czy różne ekipy mogą dzielić obiekt bez dzielenia sypialni?'),
      answer: ls(
        'Ange antal separata sovrum och vilka arbetstider som ska bo tillsammans. Vi kontrollerar planlösningen i aktuella bostäder och kan jämföra ett större hus med flera mindre lägenheter. Badrum, kök och parkering behöver bedömas efter det totala antalet personer.',
        'State the number of separate bedrooms and which working hours will share a property. We check the layout of available properties and can compare a larger house with several smaller apartments. Bathrooms, kitchen and parking need assessing against the total headcount.',
        'Podaj liczbę oddzielnych sypialni i godziny pracy osób, które mają mieszkać razem. Sprawdzimy układ dostępnych obiektów i możemy porównać większy dom z kilkoma mniejszymi mieszkaniami. Łazienki, kuchnię i parking trzeba ocenić według całkowitej liczby osób.',
      ),
    },
  ],
  sources: [
    { title: 'Kalmar kommun – planbeskrivning, detaljplan för norra Tjärhovet (Kvarnholmen 2:26 och 2:11)', url: 'https://www.kalmar.se/download/18.e5760c18e5fb2223a2ada9/1712151413024/Planbeskrivning-granskning-del-av-kvarnholmen-2-26-och-2-11.pdf' },
    { title: 'FOJAB – Opening of the oncology care and PET-CT facility in Kalmar', url: 'https://fojab.se/en/topical/opening-of-the-oncology-care-center-and-pet-ct-facility-in-kalmar/' },
    { title: 'Södra – anläggningarna i Mönsterås', url: 'https://www.sodra.com/sv/se/omoss/organisation/anlaggningar/monsteras/' },
    { title: 'OKG – kontakt och läge i Simpevarp', url: 'https://okg.se/vi-ar-okg/kontakt/' },
  ],
  nearby: ['oskarshamn', 'monsteras', 'vastervik'],
});
