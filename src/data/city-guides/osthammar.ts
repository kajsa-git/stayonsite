import { defineGuide, ls } from './common';

export const osthammarGuide = defineGuide({
  name: 'Östhammar',
  hero: ls(
    'Personalboende i Östhammar och Öregrund – för revisioner på Forsmark och bygget av slutförvaret',
    'Corporate housing in Östhammar and Öregrund – for Forsmark outages and the spent fuel repository build',
    'Zakwaterowanie pracownicze w Östhammar i Öregrund – na remonty w Forsmark i budowę składowiska paliwa',
  ),
  intro: ls(
    'Forsmarks kärnkraftverk har tre reaktorer, och varje år görs revisioner där många entreprenörer arbetar på anläggningen samtidigt under några intensiva veckor. Bredvid kraftverket bygger SKB Kärnbränsleförvaret, ett projekt som pågår i många år. StayOnSite hjälper företag att hitta möblerade hus och lägenheter i Östhammar, Öregrund, Gimo och orterna runt Forsmark, med egna sovrum, parkering och en hyrestid som följer ert uppdrag.',
    'Forsmark nuclear power plant has three reactors, and every year outages bring many contractors onto the site at the same time for a few intensive weeks. Next to the plant, SKB is building the spent fuel repository, a project that runs for many years. StayOnSite helps companies find furnished houses and apartments in Östhammar, Öregrund, Gimo and the villages around Forsmark, with private bedrooms, parking and a rental period that follows your assignment.',
    'Elektrownia jądrowa Forsmark ma trzy reaktory, a co roku podczas remontów na terenie pracuje jednocześnie wiele firm przez kilka intensywnych tygodni. Obok elektrowni SKB buduje składowisko wypalonego paliwa – projekt na wiele lat. StayOnSite pomaga firmom znaleźć umeblowane domy i mieszkania w Östhammar, Öregrund, Gimo i miejscowościach wokół Forsmark, z własnymi sypialniami, parkingiem i okresem najmu dopasowanym do zlecenia.',
  ),
  metadata: ls(
    'Personalboende nära Forsmark i Östhammar, Öregrund och Gimo. Möblerade hus för revisioner och SKB:s slutförvarsbygge. Från tre månader, svar oftast inom ett par timmar.',
    'Worker accommodation near Forsmark in Östhammar, Öregrund and Gimo. Furnished houses for outages and the SKB repository build. From three months, replies usually within a couple of hours.',
    'Zakwaterowanie pracownicze blisko Forsmark w Östhammar, Öregrund i Gimo. Umeblowane domy na remonty i budowę składowiska SKB. Od trzech miesięcy, odpowiedź zwykle w ciągu kilku godzin.',
  ),
  projects: [
    {
      name: ls('Revisioner på Forsmark', 'Outages at Forsmark', 'Remonty w Forsmark'),
      description: ls(
        'Under revisionerna byts bränsle och anläggningen underhålls, och då behövs många fler personer än den ordinarie personalen. Arbetet är koncentrerat till några veckor, men förberedelser, efterarbete och längre moderniseringar gör att många lag är på plats i flera månader. Alla som arbetar inne på anläggningen behöver säkerhetsprövning och tillträde i förväg, så boendet bör vara klart i god tid före första arbetsdagen.',
        'During outages fuel is replaced and the plant is maintained, which requires far more people than the regular staff. The work is concentrated into a few weeks, but preparation, follow-up work and longer modernisation projects keep many teams on site for months. Everyone working inside the plant needs security vetting and access approved in advance, so housing should be ready well before the first working day.',
        'Podczas remontów wymienia się paliwo i konserwuje instalację, co wymaga dużo więcej osób niż stały personel. Praca skupia się w kilku tygodniach, ale przygotowania, prace końcowe i dłuższe modernizacje sprawiają, że wiele ekip jest na miejscu przez miesiące. Każdy, kto pracuje na terenie elektrowni, musi wcześniej przejść kontrolę bezpieczeństwa i uzyskać dostęp, więc nocleg powinien być gotowy na długo przed pierwszym dniem pracy.',
      ),
    },
    {
      name: ls('SKB:s Kärnbränsleförvaret', 'SKB spent fuel repository', 'Składowisko paliwa SKB'),
      description: ls(
        'SKB började bygga Kärnbränsleförvaret i Forsmark i januari 2025. Bergarbeten, ovanjordsanläggningar och installationer avlöser varandra under många år, och bemanningen varierar mellan etapperna. Ange när ert lag börjar, hur länge uppdraget väntas pågå och om fler personer tillkommer, så planerar vi boendet efter det.',
        'SKB began building the spent fuel repository at Forsmark in January 2025. Rock works, surface facilities and installations follow one another over many years, and staffing varies between phases. Tell us when your team starts, how long the assignment is expected to last and whether more people will join, and we plan the housing around that.',
        'SKB rozpoczęło budowę składowiska wypalonego paliwa w Forsmark w styczniu 2025 r. Prace skalne, obiekty naziemne i instalacje następują po sobie przez wiele lat, a obsada zmienia się między etapami. Podaj, kiedy ekipa zaczyna, jak długo potrwa zlecenie i czy dołączą kolejne osoby, a zaplanujemy zakwaterowanie pod ten harmonogram.',
      ),
    },
    {
      name: ls('Underhåll och service mellan revisionerna', 'Maintenance and service between outages', 'Konserwacja i serwis między remontami'),
      description: ls(
        'Utöver revisionerna pågår underhåll, ombyggnader och projekt för längre drifttid året runt. De uppdragen är ofta mindre lag som stannar längre, och då passar en lägenhet eller ett mindre hus i Östhammar eller Öregrund bättre än ett större hus för hela laget.',
        'Besides outages, maintenance, refurbishments and projects for longer operating life continue all year. These assignments are often smaller teams who stay longer, and an apartment or smaller house in Östhammar or Öregrund then suits better than a large house for the whole crew.',
        'Poza remontami przez cały rok trwają prace konserwacyjne, przebudowy i projekty wydłużające eksploatację. To często mniejsze ekipy, które zostają dłużej – wtedy lepiej sprawdza się mieszkanie lub mniejszy dom w Östhammar lub Öregrund niż duży dom dla całej ekipy.',
      ),
    },
  ],
  areas: [
    {
      name: 'Östhammar',
      suitableFor: ls(
        'Centralort med butiker, restauranger och flest lägenheter i kommunen. Cirka 20 kilometer till Forsmark, så de flesta lag når grinden på en kvart till tjugo minuter.',
        'The main town with shops, restaurants and the most apartments in the municipality. Around 20 kilometres to Forsmark, so most teams reach the gate in fifteen to twenty minutes.',
        'Główna miejscowość ze sklepami, restauracjami i największą liczbą mieszkań w gminie. Ok. 20 km do Forsmark, więc większość ekip dojeżdża w 15–20 minut.',
      ),
      check: ls(
        'Utbudet tar slut snabbt inför revisionerna. Fråga tidigt och kontrollera att alla bilar får plats vid bostaden.',
        'Supply runs out quickly before outages. Ask early and check that every vehicle can park at the property.',
        'Przed remontami oferta szybko się kończy. Pytaj wcześnie i sprawdź, czy wszystkie auta zmieszczą się przy obiekcie.',
      ),
    },
    {
      name: 'Öregrund',
      suitableFor: ls(
        'Kuststad med villor och sommarhus som ofta går att hyra under resten av året. Passar lag som vill bo tillsammans i ett större hus.',
        'A coastal town with detached houses and summer homes that can often be rented for the rest of the year. Suits teams that want to live together in a larger house.',
        'Nadmorskie miasteczko z domami i domkami letniskowymi, które często można wynająć poza sezonem. Dla ekip, które chcą mieszkać razem w większym domu.',
      ),
      check: ls(
        'Sommarhus kan sakna vinterstandard. Fråga om uppvärmning, isolering, tvätt och wifi, och om huset är ledigt även under sommaren.',
        'Summer houses may not be built for winter. Ask about heating, insulation, laundry and wifi, and whether the house is also free in summer.',
        'Domki letniskowe mogą nie nadawać się na zimę. Zapytaj o ogrzewanie, izolację, pranie i wifi oraz czy dom jest wolny także latem.',
      ),
    },
    {
      name: 'Gimo och Alunda',
      suitableFor: ls(
        'Bruksorter längre in i landet med villor och lägenheter. Ett alternativ när Östhammar och Öregrund är fullbokade, eller för lag som också arbetar mot Uppsala.',
        'Industrial towns further inland with houses and apartments. An option when Östhammar and Öregrund are fully booked, or for teams that also work towards Uppsala.',
        'Miejscowości przemysłowe dalej w głąb lądu z domami i mieszkaniami. Opcja, gdy Östhammar i Öregrund są zajęte, lub dla ekip pracujących także w kierunku Uppsali.',
      ),
      check: ls(
        'Räkna med cirka 40 minuter till Forsmark från Gimo och längre från Alunda. Jämför körtiden mot skiftstarten.',
        'Allow around 40 minutes to Forsmark from Gimo and longer from Alunda. Compare the drive with shift start times.',
        'Z Gimo do Forsmark jest ok. 40 minut, z Alundy dłużej. Porównaj czas dojazdu z początkiem zmiany.',
      ),
    },
    {
      name: 'Hargshamn och Österbybruk',
      suitableFor: ls(
        'Mindre orter med hus på landsbygden, ofta med stora tomter och gott om parkering för servicebilar.',
        'Smaller villages with country houses, often with large plots and plenty of parking for work vans.',
        'Mniejsze miejscowości z domami na wsi, często z dużymi działkami i miejscem na auta służbowe.',
      ),
      check: ls(
        'Bil krävs och utbudet är litet. Fråga om antal separata sovrum och badrum innan ni bestämmer er.',
        'A car is essential and supply is small. Ask about separate bedrooms and bathrooms before you decide.',
        'Samochód jest niezbędny, a oferta niewielka. Przed decyzją zapytaj o liczbę oddzielnych sypialni i łazienek.',
      ),
    },
  ],
  planning: [
    {
      title: ls('Boka före revisionen, inte under den', 'Book before the outage, not during it', 'Rezerwuj przed remontem, nie w jego trakcie'),
      paragraphs: [
        ls(
          'När revisionen startar söker hundratals personer boende i samma kommun samtidigt. Skicka en förfrågan så snart ni vet ungefär när laget ska vara på plats, även om datumen inte är spikade. Då hinner vi leta bland privata hus som inte annonseras och stämma av villkoren med husägarna.',
          'When the outage starts, hundreds of people look for housing in the same municipality at once. Send an enquiry as soon as you roughly know when the team will be on site, even if the dates are not fixed. That gives us time to search among private houses that are not advertised and agree terms with the owners.',
          'Gdy zaczyna się remont, setki osób szukają noclegu w tej samej gminie jednocześnie. Wyślij zapytanie, gdy tylko wiesz mniej więcej, kiedy ekipa ma być na miejscu, nawet jeśli daty nie są ostateczne. Zyskamy czas na przeszukanie prywatnych domów, które nie są ogłaszane, i uzgodnienie warunków z właścicielami.',
        ),
      ],
    },
    {
      title: ls('Tänk på tillträdet till Forsmark', 'Plan for access to Forsmark', 'Pamiętaj o dostępie do Forsmark'),
      paragraphs: [
        ls(
          'Säkerhetsprövning och introduktion behöver vara klara innan personalen kan börja arbeta på anläggningen. Om någon i laget byts ut under perioden kan den nya personen behöva samma process. Ange om ni räknar med personalbyten, så kan vi planera rumsfördelningen och in- och utflyttningar därefter.',
          'Security vetting and induction need to be complete before staff can start working at the plant. If someone in the team is replaced during the period, the new person may need the same process. Tell us if you expect crew changes, and we can plan room allocation and move-ins and move-outs accordingly.',
          'Kontrola bezpieczeństwa i szkolenie wstępne muszą być zakończone, zanim personel zacznie pracę na terenie elektrowni. Jeśli ktoś z ekipy zostanie zastąpiony, nowa osoba może potrzebować tego samego procesu. Podaj, czy spodziewacie się zmian w składzie, a zaplanujemy przydział pokoi oraz wprowadzki i wyprowadzki.',
        ),
      ],
    },
    {
      title: ls('Äger du ett hus i Östhammars kommun?', 'Do you own a house in Östhammar municipality?', 'Masz dom w gminie Östhammar?'),
      paragraphs: [
        ls(
          'Vi söker fler möblerade hus och lägenheter i Östhammar, Öregrund och Gimo. Företaget som hyr betalar en fast månadshyra, och du betalar ingen avgift till oss. Anmäl din bostad på sidan för husägare, så hör vi av oss.',
          'We are looking for more furnished houses and apartments in Östhammar, Öregrund and Gimo. The company renting pays a fixed monthly rent, and you pay no fee to us. Register your home on the page for homeowners and we will be in touch.',
          'Szukamy kolejnych umeblowanych domów i mieszkań w Östhammar, Öregrund i Gimo. Firma najmująca płaci stały czynsz miesięczny, a Ty nie płacisz nam żadnej prowizji. Zgłoś swój dom na stronie dla właścicieli, a skontaktujemy się z Tobą.',
        ),
      ],
    },
  ],
  faq: [
    {
      question: ls('Kan ni ordna boende för en revision på Forsmark?', 'Can you arrange housing for an outage at Forsmark?', 'Czy możecie zorganizować noclegi na remont w Forsmark?'),
      answer: ls(
        'Ja. Skicka datum, antal personer, hur många separata sovrum ni behöver och hur många bilar laget har. Vi söker i Östhammar och Öregrund först och därefter i Gimo och orterna runt omkring, och återkommer med ett förslag där restid, kostnad och villkor framgår. Vi hyr ut från tre månader, så kortare revisionsuppdrag kombineras ofta med förberedelser eller efterarbete.',
        'Yes. Send your dates, headcount, how many separate bedrooms you need and how many vehicles the team has. We search Östhammar and Öregrund first, then Gimo and the surrounding villages, and come back with a proposal showing travel time, cost and terms. Our minimum rental is three months, so shorter outage assignments are often combined with preparation or follow-up work.',
        'Tak. Prześlij terminy, liczbę osób, liczbę oddzielnych sypialni i liczbę aut. Najpierw szukamy w Östhammar i Öregrund, potem w Gimo i okolicy, i wracamy z propozycją zawierającą czas dojazdu, koszt i warunki. Minimalny okres najmu to trzy miesiące, więc krótsze zlecenia remontowe często łączy się z przygotowaniami lub pracami końcowymi.',
      ),
    },
    {
      question: ls('Hur långt är det till Forsmark från Östhammar och Öregrund?', 'How far is Forsmark from Östhammar and Öregrund?', 'Jak daleko jest do Forsmark z Östhammar i Öregrund?'),
      answer: ls(
        'Från Östhammar är det cirka 20 kilometer och från Öregrund ungefär lika långt. Från Gimo är det cirka 40 minuter med bil. Vi jämför restiden mot era skifttider innan ni bestämmer er.',
        'From Östhammar it is around 20 kilometres, and roughly the same from Öregrund. From Gimo it is around 40 minutes by car. We compare the journey with your shift times before you decide.',
        'Z Östhammar to ok. 20 km, z Öregrund podobnie. Z Gimo ok. 40 minut samochodem. Przed decyzją porównujemy czas dojazdu z godzinami zmian.',
      ),
    },
    {
      question: ls('Har ni boende för arbete på SKB:s slutförvar?', 'Do you have housing for work on the SKB repository?', 'Czy macie noclegi do pracy przy składowisku SKB?'),
      answer: ls(
        'Ja. Bygget av Kärnbränsleförvaret pågår i många år, så det går ofta att hitta ett boende som laget kan ha under hela sin etapp. Ange hur länge uppdraget väntas pågå och om bemanningen förändras, så föreslår vi hus som kan förlängas.',
        'Yes. The repository build runs for many years, so it is often possible to find housing the team can keep for its whole phase. Tell us how long the assignment is expected to last and whether staffing changes, and we will propose houses that can be extended.',
        'Tak. Budowa składowiska potrwa wiele lat, więc często można znaleźć nocleg na cały etap prac ekipy. Podaj, jak długo potrwa zlecenie i czy obsada się zmieni, a zaproponujemy domy z możliwością przedłużenia.',
      ),
    },
    {
      question: ls('Har ni lediga boenden nära Forsmark just nu?', 'Do you have available housing near Forsmark right now?', 'Czy macie teraz wolne noclegi blisko Forsmark?'),
      answer: ls(
        'Publicerade boenden i området visas längre ned på sidan. Många hus i Östhammars kommun hyrs ut utan att annonseras, så skicka en förfrågan även om listan är kort. Vi letar då bland privata husägare utifrån era datum och krav.',
        'Published properties in the area are shown further down this page. Many houses in Östhammar municipality are let without being advertised, so send an enquiry even if the list is short. We then search among private owners based on your dates and requirements.',
        'Opublikowane oferty z okolicy są widoczne niżej na tej stronie. Wiele domów w gminie Östhammar jest wynajmowanych bez ogłoszeń, więc wyślij zapytanie, nawet jeśli lista jest krótka. Poszukamy wtedy wśród prywatnych właścicieli według Twoich terminów i wymagań.',
      ),
    },
  ],
  sources: [
    { title: 'Vattenfall – Säkerhetsprövning för arbete på Forsmark och Ringhals', url: 'https://karnkraft.vattenfall.se/ringhals/faq-english-ringhals/if-a-person-has-been-to-forsmark-do-they-still-require-a-check-for-ringhals/' },
    { title: 'SKB – Byggstart för det svenska Kärnbränsleförvaret', url: 'https://via.tt.se/pressmeddelande/3749900/byggstart-for-det-svenska-karnbransleforvaret?publisherId=3236034' },
    { title: 'Strålsäkerhetsmyndigheten – Samlad strålsäkerhetsvärdering 2025 för Forsmarks Kraftgrupp', url: 'https://www.stralsakerhetsmyndigheten.se/contentassets/7c65427fddd5430cb1f7d8cc09b7df17/rapport-om-samlad-stralsakerhetsvardering-2025-for-forsmarks-kraftgrupp-ab.pdf' },
  ],
  nearby: ['uppsala', 'gavle', 'norrtalje'],
});
