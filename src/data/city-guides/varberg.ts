import { defineGuide, ls } from './common';

export const varbergGuide = defineGuide({
  name: 'Varberg',
  hero: ls(
    'Personalboende i Varberg och Väröbacka – för revisioner och avveckling på Ringhals',
    'Corporate housing in Varberg and Väröbacka – for outages and decommissioning at Ringhals',
    'Zakwaterowanie pracownicze w Varbergu i Väröbacka – na remonty i likwidację w Ringhals',
  ),
  intro: ls(
    'Ringhals på Väröhalvön norr om Varberg har två reaktorer i drift, Ringhals 3 och 4, medan Ringhals 1 och 2 monteras ned. Revisioner, moderniseringar och rivningsarbeten ger ett återkommande behov av boende för entreprenörer, och Vattenfall planerar ny kärnkraft på halvön. StayOnSite hjälper företag att hitta möblerade hus och lägenheter i Varberg, Väröbacka, Bua och Kungsbacka, med egna sovrum, parkering och en hyrestid som följer ert uppdrag.',
    'Ringhals on the Värö peninsula north of Varberg has two reactors in operation, Ringhals 3 and 4, while Ringhals 1 and 2 are being dismantled. Outages, modernisation and decommissioning create a recurring need for contractor housing, and Vattenfall is planning new nuclear power on the peninsula. StayOnSite helps companies find furnished houses and apartments in Varberg, Väröbacka, Bua and Kungsbacka, with private bedrooms, parking and a rental period that follows your assignment.',
    'Ringhals na półwyspie Värö na północ od Varbergu ma dwa czynne reaktory, Ringhals 3 i 4, a Ringhals 1 i 2 są demontowane. Remonty, modernizacje i prace rozbiórkowe stale wymagają noclegów dla wykonawców, a Vattenfall planuje nową elektrownię jądrową na półwyspie. StayOnSite pomaga firmom znaleźć umeblowane domy i mieszkania w Varbergu, Väröbacka, Bua i Kungsbacka, z własnymi sypialniami, parkingiem i okresem najmu dopasowanym do zlecenia.',
  ),
  metadata: ls(
    'Personalboende nära Ringhals i Varberg, Väröbacka och Kungsbacka. Möblerade hus för revisioner, modernisering och avveckling. Från tre månader, svar oftast inom ett par timmar.',
    'Worker accommodation near Ringhals in Varberg, Väröbacka and Kungsbacka. Furnished houses for outages, modernisation and decommissioning. From three months, replies usually within a couple of hours.',
    'Zakwaterowanie pracownicze blisko Ringhals w Varbergu, Väröbacka i Kungsbacka. Umeblowane domy na remonty, modernizację i likwidację. Od trzech miesięcy, odpowiedź zwykle w ciągu kilku godzin.',
  ),
  projects: [
    {
      name: ls('Revisioner på Ringhals 3 och 4', 'Outages at Ringhals 3 and 4', 'Remonty w Ringhals 3 i 4'),
      description: ls(
        'Under revisionerna byts bränsle och anläggningen underhålls, och då arbetar betydligt fler personer på Ringhals än under resten av året. Vattenfall har dessutom beställt moderniseringar för att reaktorerna ska kunna drivas längre, vilket ger längre uppdrag för el, automation och mekanik. Alla som arbetar på anläggningen behöver säkerhetsprövning i förväg, så boendet bör vara klart före första arbetsdagen.',
        'During outages fuel is replaced and the plant is maintained, and far more people work at Ringhals than during the rest of the year. Vattenfall has also ordered modernisation so the reactors can operate longer, which brings longer assignments in electrical, automation and mechanical work. Everyone working at the plant needs security vetting in advance, so housing should be ready before the first working day.',
        'Podczas remontów wymienia się paliwo i konserwuje instalację, a w Ringhals pracuje wtedy znacznie więcej osób niż przez resztę roku. Vattenfall zamówił też modernizacje, aby reaktory mogły pracować dłużej, co oznacza dłuższe zlecenia w branży elektrycznej, automatyce i mechanice. Każdy pracujący na terenie elektrowni musi wcześniej przejść kontrolę bezpieczeństwa, więc nocleg powinien być gotowy przed pierwszym dniem pracy.',
      ),
    },
    {
      name: ls('Nedmontering av Ringhals 1 och 2', 'Dismantling of Ringhals 1 and 2', 'Demontaż Ringhals 1 i 2'),
      description: ls(
        'Ringhals 1 och 2 är permanent avställda och monteras ned och rivs under flera år. Arbetet sker i etapper med specialiserade lag för segmentering, sanering och avfallshantering. Den typen av uppdrag pågår ofta i månader, och då passar ett hus där laget kan bo tillsammans under hela etappen.',
        'Ringhals 1 and 2 are permanently shut down and are being dismantled and demolished over several years. The work is done in phases with specialist teams for segmentation, decontamination and waste handling. Such assignments often last for months, and a house where the team can live together for the whole phase then suits best.',
        'Ringhals 1 i 2 zostały trwale wyłączone i przez kilka lat są demontowane i rozbierane. Prace prowadzone są etapami przez wyspecjalizowane ekipy zajmujące się cięciem, dekontaminacją i gospodarką odpadami. Takie zlecenia trwają często miesiącami – wtedy najlepiej sprawdza się dom, w którym ekipa mieszka razem przez cały etap.',
      ),
    },
    {
      name: ls('Planerad ny kärnkraft på Väröhalvön', 'Planned new nuclear power on the Värö peninsula', 'Planowana nowa elektrownia na półwyspie Värö'),
      description: ls(
        'Vattenfall, genom bolaget Videberg kraft, förbereder ny kärnkraft på Väröhalvön. Tillståndsprocessen pågår och Vattenfalls tidsplan har pekat på byggstart runt 2029–2030. Redan nu behövs boende för utredningar, markundersökningar och förberedande arbeten.',
        'Vattenfall, through the company Videberg kraft, is preparing new nuclear power on the Värö peninsula. The permit process is under way, and Vattenfall’s schedule has pointed to construction starting around 2029–2030. Housing is already needed for studies, ground surveys and preparatory work.',
        'Vattenfall, poprzez spółkę Videberg kraft, przygotowuje nową elektrownię jądrową na półwyspie Värö. Trwa proces uzyskiwania pozwoleń, a harmonogram Vattenfalla wskazywał rozpoczęcie budowy około 2029–2030 r. Już teraz potrzebne są noclegi dla ekip prowadzących badania, pomiary terenu i prace przygotowawcze.',
      ),
    },
  ],
  areas: [
    {
      name: 'Väröbacka och Värö',
      suitableFor: ls(
        'Närmast Ringhals, med villor och mindre hus några minuter från anläggningen. Passar lag som vill ha kort väg till skiftet.',
        'Closest to Ringhals, with detached and smaller houses a few minutes from the plant. Suits teams that want a short commute to their shift.',
        'Najbliżej Ringhals, z domami kilka minut od elektrowni. Dla ekip, które chcą mieć krótki dojazd na zmianę.',
      ),
      check: ls(
        'Litet utbud som går åt snabbt inför revisionerna. Fråga tidigt och kontrollera parkering för alla bilar.',
        'Small supply that goes quickly before outages. Ask early and check parking for every vehicle.',
        'Mała oferta, która szybko znika przed remontami. Pytaj wcześnie i sprawdź parking dla wszystkich aut.',
      ),
    },
    {
      name: 'Varberg',
      suitableFor: ls(
        'Störst utbud av lägenheter och hus, med butiker, restauranger och tågstation på Västkustbanan. Cirka 20 kilometer till Ringhals, och passar personal som pendlar hem med tåg mellan arbetsperioderna.',
        'The largest supply of apartments and houses, with shops, restaurants and a station on the West Coast Line. Around 20 kilometres to Ringhals, and suits staff who travel home by train between work periods.',
        'Największa oferta mieszkań i domów, ze sklepami, restauracjami i stacją na linii Västkustbanan. Ok. 20 km do Ringhals, dla osób wracających do domu pociągiem między okresami pracy.',
      ),
      check: ls(
        'Sommarmånaderna är högsäsong för turism i Varberg. Om ert uppdrag sträcker sig över sommaren, säkra boendet tidigt.',
        'The summer months are peak tourist season in Varberg. If your assignment runs over the summer, secure housing early.',
        'Miesiące letnie to szczyt sezonu turystycznego w Varbergu. Jeśli zlecenie obejmuje lato, zarezerwuj nocleg wcześnie.',
      ),
    },
    {
      name: 'Bua och Tångaberg',
      suitableFor: ls(
        'Kustsamhällen nära Ringhals med villor och fritidshus som ofta går att hyra utanför sommaren. Passar lag som vill bo tillsammans.',
        'Coastal villages near Ringhals with houses and holiday homes that can often be rented outside the summer. Suits teams that want to live together.',
        'Nadmorskie miejscowości blisko Ringhals z domami i domkami letniskowymi, które często można wynająć poza latem. Dla ekip, które chcą mieszkać razem.',
      ),
      check: ls(
        'Fritidshus kan sakna vinterstandard. Fråga om uppvärmning, tvätt och wifi, och om huset är ledigt hela perioden.',
        'Holiday homes may not be built for winter. Ask about heating, laundry and wifi, and whether the house is free for the whole period.',
        'Domki letniskowe mogą nie nadawać się na zimę. Zapytaj o ogrzewanie, pranie i wifi oraz czy dom jest wolny przez cały okres.',
      ),
    },
    {
      name: 'Kungsbacka och Frillesås',
      suitableFor: ls(
        'Ett alternativ norrifrån när Varberg är fullbokat, eller för lag som också arbetar i Göteborgsområdet.',
        'An option from the north when Varberg is fully booked, or for teams that also work in the Gothenburg area.',
        'Opcja od północy, gdy Varberg jest zajęty, lub dla ekip pracujących także w rejonie Göteborga.',
      ),
      check: ls(
        'Längre resväg till Ringhals från Kungsbacka. Jämför den dagliga körtiden för hela laget med kostnaden för ett boende närmare.',
        'A longer drive to Ringhals from Kungsbacka. Compare the daily drive for the whole team with the cost of housing closer by.',
        'Z Kungsbacka do Ringhals jest dalej. Porównaj codzienny czas jazdy całej ekipy z kosztem noclegu bliżej.',
      ),
    },
  ],
  planning: [
    {
      title: ls('Boka före revisionen, inte under den', 'Book before the outage, not during it', 'Rezerwuj przed remontem, nie w jego trakcie'),
      paragraphs: [
        ls(
          'När revisionen startar söker många entreprenörer boende runt Varberg samtidigt, och sommaren är dessutom högsäsong för turism. Skicka en förfrågan så snart ni vet ungefär när laget ska vara på plats, även om datumen inte är spikade. Då hinner vi leta bland privata hus som inte annonseras.',
          'When the outage starts, many contractors look for housing around Varberg at the same time, and summer is also peak tourist season. Send an enquiry as soon as you roughly know when the team will be on site, even if the dates are not fixed. That gives us time to search among private houses that are not advertised.',
          'Gdy zaczyna się remont, wielu wykonawców szuka noclegów wokół Varbergu jednocześnie, a lato to także szczyt sezonu turystycznego. Wyślij zapytanie, gdy tylko wiesz mniej więcej, kiedy ekipa ma być na miejscu, nawet jeśli daty nie są ostateczne. Zyskamy czas na przeszukanie prywatnych domów, które nie są ogłaszane.',
        ),
      ],
    },
    {
      title: ls('Planera för säkerhetsprövningen', 'Plan for security vetting', 'Zaplanuj kontrolę bezpieczeństwa'),
      paragraphs: [
        ls(
          'Personal som ska arbeta på Ringhals behöver säkerhetsprövning och introduktion innan arbetet börjar. Ange om laget byts ut under perioden, så planerar vi rumsfördelning och in- och utflyttningar därefter.',
          'Staff who will work at Ringhals need security vetting and induction before work begins. Tell us if the team changes during the period, and we plan room allocation and move-ins and move-outs accordingly.',
          'Osoby, które będą pracować w Ringhals, muszą przejść kontrolę bezpieczeństwa i szkolenie wstępne przed rozpoczęciem pracy. Podaj, czy skład ekipy zmieni się w trakcie, a zaplanujemy przydział pokoi oraz wprowadzki i wyprowadzki.',
        ),
      ],
    },
    {
      title: ls('Äger du ett hus i Varbergs kommun?', 'Do you own a house in Varberg municipality?', 'Masz dom w gminie Varberg?'),
      paragraphs: [
        ls(
          'Vi söker fler möblerade hus och lägenheter i Varberg, Väröbacka och Bua. Företaget som hyr betalar en fast månadshyra, och du betalar ingen avgift till oss. Anmäl din bostad på sidan för husägare, så hör vi av oss.',
          'We are looking for more furnished houses and apartments in Varberg, Väröbacka and Bua. The company renting pays a fixed monthly rent, and you pay no fee to us. Register your home on the page for homeowners and we will be in touch.',
          'Szukamy kolejnych umeblowanych domów i mieszkań w Varbergu, Väröbacka i Bua. Firma najmująca płaci stały czynsz miesięczny, a Ty nie płacisz nam żadnej prowizji. Zgłoś swój dom na stronie dla właścicieli, a skontaktujemy się z Tobą.',
        ),
      ],
    },
  ],
  faq: [
    {
      question: ls('Kan ni ordna boende för arbete på Ringhals?', 'Can you arrange housing for work at Ringhals?', 'Czy możecie zorganizować noclegi do pracy w Ringhals?'),
      answer: ls(
        'Ja. Skicka datum, antal personer, hur många separata sovrum ni behöver och hur många bilar laget har. Vi söker i Väröbacka och Varberg först och därefter i Bua och Kungsbacka, och återkommer med ett förslag där restid, kostnad och villkor framgår. Vi hyr ut från tre månader.',
        'Yes. Send your dates, headcount, how many separate bedrooms you need and how many vehicles the team has. We search Väröbacka and Varberg first, then Bua and Kungsbacka, and come back with a proposal showing travel time, cost and terms. Our minimum rental is three months.',
        'Tak. Prześlij terminy, liczbę osób, liczbę oddzielnych sypialni i liczbę aut. Najpierw szukamy w Väröbacka i Varbergu, potem w Bua i Kungsbacka, i wracamy z propozycją zawierającą czas dojazdu, koszt i warunki. Minimalny okres najmu to trzy miesiące.',
      ),
    },
    {
      question: ls('Hur långt är det från Varberg till Ringhals?', 'How far is Ringhals from Varberg?', 'Jak daleko jest z Varbergu do Ringhals?'),
      answer: ls(
        'Cirka 20 kilometer, ungefär en kvart till tjugo minuter med bil. Från Väröbacka är det bara några minuter. Vi jämför restiden mot era skifttider innan ni bestämmer er.',
        'Around 20 kilometres, roughly fifteen to twenty minutes by car. From Väröbacka it is only a few minutes. We compare the journey with your shift times before you decide.',
        'Ok. 20 km, czyli 15–20 minut samochodem. Z Väröbacka to tylko kilka minut. Przed decyzją porównujemy czas dojazdu z godzinami zmian.',
      ),
    },
    {
      question: ls('Har ni boende för rivningen av Ringhals 1 och 2?', 'Do you have housing for the dismantling of Ringhals 1 and 2?', 'Czy macie noclegi przy demontażu Ringhals 1 i 2?'),
      answer: ls(
        'Ja. Nedmonteringen pågår i etapper under flera år, så många lag behöver boende i flera månader. Ange hur länge er etapp väntas pågå och om bemanningen förändras, så föreslår vi hus som kan förlängas.',
        'Yes. Dismantling runs in phases over several years, so many teams need housing for several months. Tell us how long your phase is expected to last and whether staffing changes, and we will propose houses that can be extended.',
        'Tak. Demontaż trwa etapami przez kilka lat, więc wiele ekip potrzebuje noclegu na kilka miesięcy. Podaj, jak długo potrwa Wasz etap i czy obsada się zmieni, a zaproponujemy domy z możliwością przedłużenia.',
      ),
    },
    {
      question: ls('Har ni lediga boenden nära Ringhals just nu?', 'Do you have available housing near Ringhals right now?', 'Czy macie teraz wolne noclegi blisko Ringhals?'),
      answer: ls(
        'Publicerade boenden i området visas längre ned på sidan. Många hus runt Varberg hyrs ut utan att annonseras, så skicka en förfrågan även om listan är kort. Vi letar då bland privata husägare utifrån era datum och krav.',
        'Published properties in the area are shown further down this page. Many houses around Varberg are let without being advertised, so send an enquiry even if the list is short. We then search among private owners based on your dates and requirements.',
        'Opublikowane oferty z okolicy są widoczne niżej na tej stronie. Wiele domów wokół Varbergu jest wynajmowanych bez ogłoszeń, więc wyślij zapytanie, nawet jeśli lista jest krótka. Poszukamy wtedy wśród prywatnych właścicieli według Twoich terminów i wymagań.',
      ),
    },
  ],
  sources: [
    { title: 'Vattenfall – Ringhals nuclear power plant', url: 'https://karnkraft.vattenfall.se/ringhals/information-in-english/ringhals-nuclear-power-plant/' },
    { title: 'World Nuclear News – Framatome awarded Ringhals modernisation contracts', url: 'https://world-nuclear-news.org/articles/framatome-awarded-ringhals-modernisation-contracts' },
    { title: 'Vattenfall – Avvecklingsavtal för radioaktiva komponenter i Ringhals 1 och 2', url: 'https://group.vattenfall.com/press-and-media/pressreleases/2021/vattenfall-signs-decommissioning-agreement-for-radioactive-components-at-ringhals-1-and-ringhals-2' },
    { title: 'Naturvårdsverket – Ny kärnkraft på Väröhalvön', url: 'https://www.naturvardsverket.se/innehall/pagaende/karnkraft-provningsarenden/ny-karnkraft-pa-varohalvon/' },
    { title: 'Realtid – Ny kärnkraft dröjer enligt Vattenfall', url: 'https://www.realtid.se/samhalle/regeringens-mal-moter-verkligheten-ny-karnkraft-drojer-enligt-vattenfall/' },
  ],
  nearby: ['halmstad', 'goteborg'],
});
