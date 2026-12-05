import { defineGuide, ls } from './common';

export const norrtaljeGuide = defineGuide({
  name: 'Norrtälje',
  hero: ls(
    'Företagsboende i Norrtälje – för hamnbygget, Kapellskär och Hallsta bruk',
    'Corporate housing in Norrtälje – for the harbour district build, Kapellskär and Hallsta mill',
    'Zakwaterowanie firmowe w Norrtälje – przy budowie dzielnicy portowej, w Kapellskär i papierni Hallsta',
  ),
  intro: ls(
    'Behöver ni möblerade företagsbostäder i Norrtälje för ett arbetslag? Stadsdelen Norrtälje Hamn byggs ut med cirka 2 000 bostäder, Kapellskärs färjehamn ligger öster om staden och Holmens pappersbruk i Hallstavik är i drift dygnet runt. Arbetsplatserna ligger långt från varandra, så rätt bas avgörs av adressen. StayOnSite hjälper er att jämföra hus och lägenheter i Norrtälje, Rimbo, Hallstavik och orterna runt omkring utifrån separata sovrum, parkering och skift.',
    'Need furnished corporate housing in Norrtälje for a project team? The Norrtälje Hamn district is being built out with around 2,000 homes, the Kapellskär ferry port lies east of the town and Holmen’s paper mill in Hallstavik runs around the clock. The worksites are far apart, so the right base depends on the address. StayOnSite helps compare houses and apartments in Norrtälje, Rimbo, Hallstavik and surrounding towns by private bedrooms, parking and shifts.',
    'Potrzebujesz umeblowanego zakwaterowania firmowego w Norrtälje dla ekipy? Dzielnica Norrtälje Hamn jest rozbudowywana o ok. 2000 mieszkań, port promowy Kapellskär leży na wschód od miasta, a papiernia Holmen w Hallstavik pracuje całą dobę. Miejsca pracy są od siebie oddalone, więc właściwą bazę wyznacza adres. StayOnSite pomaga porównać domy i mieszkania w Norrtälje, Rimbo, Hallstavik i okolicy według własnych sypialni, parkingu i zmian.',
  ),
  metadata: ls(
    'Företagsboende i Norrtälje för Norrtälje Hamn, Kapellskär och Hallsta bruk. Jämför Norrtälje, Rimbo och Hallstavik och planera sovrum, skift och parkering.',
    'Corporate housing in Norrtälje for Norrtälje Hamn, Kapellskär and Hallsta mill. Compare Norrtälje, Rimbo and Hallstavik and plan bedrooms, shifts and parking.',
    'Zakwaterowanie firmowe w Norrtälje dla Norrtälje Hamn, Kapellskär i papierni Hallsta. Porównaj Norrtälje, Rimbo i Hallstavik. Zaplanuj sypialnie i zmiany.',
  ),
  projects: [
    {
      name: ls('Norrtälje Hamn', 'Norrtälje Hamn harbour district', 'Dzielnica Norrtälje Hamn'),
      description: ls(
        'Kommunen räknar med cirka 2 000 bostäder i den nya stadsdelen vid hamnen. Den sista etappen påbörjades 2022 och pågår preliminärt till 2032. Bostadskvarteren har olika byggherrar och kaj och promenad bekostas av kommunen, så flera entreprenader kan pågå samtidigt. Ange vilket kvarter eller vilken del av den allmänna platsen uppdraget gäller, var etableringen ligger och var laget får parkera.',
        'The municipality expects around 2,000 homes in the new district by the harbour. The final phase began in 2022 and is scheduled to continue until about 2032. The residential blocks have different developers and the quay and promenade are funded by the municipality, so several contracts may run at the same time. State which block or public area your assignment covers, where the site compound is and where the team may park.',
        'Gmina przewiduje ok. 2000 mieszkań w nowej dzielnicy przy porcie. Ostatni etap rozpoczął się w 2022 r. i potrwa wstępnie do 2032 r. Kwartały mieszkalne mają różnych inwestorów, a nabrzeże i promenadę finansuje gmina, więc kilka kontraktów może trwać równocześnie. Podaj, którego kwartału lub terenu publicznego dotyczy zlecenie, gdzie jest zaplecze budowy i gdzie ekipa może parkować.',
      ),
    },
    {
      name: ls('Kapellskärs hamn', 'Port of Kapellskär', 'Port Kapellskär'),
      description: ls(
        'Kapellskär är färjehamnen öster om Norrtälje, som nås via E18, med linjer bland annat till Naantali i Finland och Långnäs på Åland. För arbete med hamnanläggning, terminal, el eller service behöver boendet jämföras mot hamnens infart och hur arbetet samordnas med färjetrafiken. Ange om laget arbetar i Kapellskär hela perioden eller även på andra adresser, så kan vi bedöma om en bas i Norrtälje eller närmare hamnen passar bäst.',
        'Kapellskär is the ferry port east of Norrtälje, reached via the E18, with routes including Naantali in Finland and Långnäs in Åland. For work on port facilities, the terminal, electrical systems or servicing, compare housing with the port entrance and how the work is coordinated with ferry traffic. Tell us whether the team works in Kapellskär for the whole period or also at other addresses, so we can judge whether a base in Norrtälje or closer to the port suits you better.',
        'Kapellskär to port promowy na wschód od Norrtälje, dostępny trasą E18, z połączeniami m.in. do Naantali w Finlandii i Långnäs na Wyspach Alandzkich. Przy pracach przy infrastrukturze portu, terminalu, instalacjach elektrycznych lub serwisie porównaj nocleg z wjazdem do portu i sposobem koordynacji prac z ruchem promów. Podaj, czy ekipa pracuje w Kapellskär przez cały okres, czy także pod innymi adresami, a ocenimy, czy lepsza będzie baza w Norrtälje, czy bliżej portu.',
      ),
    },
    {
      name: ls('Holmen Hallsta pappersbruk', 'Holmen Hallsta paper mill', 'Papiernia Holmen Hallsta'),
      description: ls(
        'Holmens bruk i Hallstavik tillverkar tidskrifts- och bokpapper, har omkring 370 anställda och producerar dygnet runt året om. Underhålls-, installations- och serviceuppdrag behöver därför planeras efter brukets skift och eventuella stopp. Ange om ni arbetar skift, hur många som är på plats samtidigt och om laget behöver utrymme för att tvätta och torka arbetskläder.',
        'Holmen’s mill in Hallstavik makes magazine and book paper, employs around 370 people and runs around the clock all year. Maintenance, installation and service assignments therefore need to fit the mill’s shifts and any shutdowns. Tell us whether you work shifts, how many people are on site at once and whether the team needs space to wash and dry workwear.',
        'Papiernia Holmen w Hallstavik produkuje papier magazynowy i książkowy, zatrudnia ok. 370 osób i pracuje całą dobę przez cały rok. Zlecenia konserwacyjne, montażowe i serwisowe trzeba więc dopasować do zmian zakładu i ewentualnych postojów. Podaj, czy pracujecie na zmiany, ile osób jest jednocześnie na miejscu i czy ekipa potrzebuje miejsca na pranie i suszenie odzieży roboczej.',
      ),
    },
  ],
  areas: [
    {
      name: 'Centrala Norrtälje och Norrtälje Hamn',
      suitableFor: ls(
        'En stadsbas med butiker och service, nära hamnbygget och sjukhusområdet. Passar lag som arbetar i staden eller fördelar sig på flera adresser och samåker från en gemensam plats.',
        'A town base with shops and services, close to the harbour district build and the hospital area. Suits teams working in town or spread across several addresses who share transport from one place.',
        'Baza w mieście ze sklepami i usługami, blisko budowy dzielnicy portowej i terenu szpitala. Dla ekip pracujących w mieście lub pod kilkoma adresami, dojeżdżających razem z jednego miejsca.',
      ),
      check: ls(
        'Parkering för samtliga servicebilar, eftersom gatuparkering i centrum kan vara begränsad. Kontrollera körvägen till rätt etableringsområde och att boendet inte ligger vid en arbetsplats med störande byggtrafik för nattpersonal.',
        'Parking for every work van, as on-street parking in the centre may be limited. Check the route to the correct site compound and that the property is not next to a worksite with construction traffic that disturbs night staff.',
        'Parking dla wszystkich aut służbowych, bo miejsca na ulicach w centrum mogą być ograniczone. Sprawdź trasę do właściwego zaplecza budowy i czy obiekt nie sąsiaduje z budową, której ruch przeszkadza zmianie nocnej.',
      ),
    },
    {
      name: 'Rimbo',
      suitableFor: ls(
        'Tätort väster om Norrtälje. Ett alternativ när uppdraget ligger i västra kommundelen eller när personal reser i riktning mot Uppsala.',
        'A town west of Norrtälje. An option when the assignment is in the western part of the municipality or when staff travel towards Uppsala.',
        'Miejscowość na zachód od Norrtälje. Opcja, gdy zlecenie dotyczy zachodniej części gminy lub gdy pracownicy podróżują w stronę Uppsali.',
      ),
      check: ls(
        'Restiden till arbetsplatsen vid skiftstart, i synnerhet om laget ska vidare till Kapellskär eller Hallstavik. Fråga efter antal separata sovrum och badrum samt plats för alla fordon.',
        'Travel time to the worksite at shift start, especially if the team continues to Kapellskär or Hallstavik. Ask about separate bedrooms and bathrooms and space for every vehicle.',
        'Czas dojazdu na początek zmiany, zwłaszcza jeśli ekipa jedzie dalej do Kapellskär lub Hallstavik. Zapytaj o oddzielne sypialnie i łazienki oraz miejsce dla wszystkich pojazdów.',
      ),
    },
    {
      name: 'Hallstavik',
      suitableFor: ls(
        'Bruksorten i norra delen av kommunen, nära Hallsta pappersbruk. Passar lag med uppdrag på bruket som vill slippa längre bilresor före och efter skiften.',
        'The mill town in the north of the municipality, close to Hallsta paper mill. Suits teams working at the mill who want to avoid longer drives before and after shifts.',
        'Miejscowość przemysłowa na północy gminy, blisko papierni Hallsta. Dla ekip pracujących w zakładzie, które chcą uniknąć dłuższych dojazdów przed zmianą i po niej.',
      ),
      check: ls(
        'Utbudet av möblerade bostäder är mindre än i Norrtälje. Börja tidigt och jämför vid behov med Älmsta eller Rimbo. Kontrollera rumsfördelningen om dag- och nattpersonal delar bostad.',
        'The supply of furnished housing is smaller than in Norrtälje. Start early and compare with Älmsta or Rimbo if needed. Check room allocation when day and night staff share a property.',
        'Oferta umeblowanych lokali jest mniejsza niż w Norrtälje. Zacznij wcześnie i w razie potrzeby porównaj z Älmsta lub Rimbo. Sprawdź podział pokoi, jeśli pracownicy dzienni i nocni dzielą obiekt.',
      ),
    },
    {
      name: 'Gräddö och Rävsnäs',
      suitableFor: ls(
        'Orter nära Kapellskär. Kan passa ett lag som arbetar i hamnen under hela perioden och vill bo tillsammans i ett större hus.',
        'Villages near Kapellskär. May suit a team working at the port for the whole period that wants to share a larger house.',
        'Miejscowości blisko Kapellskär. Mogą pasować ekipie pracującej w porcie przez cały okres, która chce mieszkać razem w większym domu.',
      ),
      check: ls(
        'Bil krävs. Fråga om huset är vinterbonat, hur det värms upp och om det kan hyras även under sommarmånaderna, då ägare i Roslagen ofta använder husen själva.',
        'A car is essential. Ask whether the house is insulated for winter, how it is heated and whether it is available during the summer months, when owners in Roslagen often use their houses themselves.',
        'Samochód jest niezbędny. Zapytaj, czy dom jest przystosowany do zimy, jak jest ogrzewany i czy można go wynająć także latem, gdy właściciele w Roslagen często sami korzystają z domów.',
      ),
    },
  ],
  planning: [
    {
      title: ls('Utgå från adressen – kommunen är stor', 'Start from the address – the municipality is large', 'Zacznij od adresu – gmina jest rozległa'),
      paragraphs: [
        ls(
          'Hallstavik i norr, Rimbo i väster och Kapellskär i öster ligger alla i Norrtälje kommun men långt från varandra. Skriv arbetsplatsens adress, infart och samlingsplats i förfrågan i stället för bara ortnamnet. Om laget arbetar på flera platser kan två mindre boenden vara bättre än ett stort, eftersom dagliga gruppresor tar tid från skiften.',
          'Hallstavik in the north, Rimbo in the west and Kapellskär in the east are all in Norrtälje Municipality but far apart. Include the worksite address, entrance and assembly point in your enquiry rather than just the town name. If the team works at several locations, two smaller properties may be better than one large one, as daily group travel takes time from the shifts.',
          'Hallstavik na północy, Rimbo na zachodzie i Kapellskär na wschodzie leżą w gminie Norrtälje, ale daleko od siebie. W zapytaniu podaj adres pracy, wjazd i miejsce zbiórki, a nie tylko nazwę miejscowości. Jeśli ekipa pracuje w kilku miejscach, dwa mniejsze obiekty mogą sprawdzić się lepiej niż jeden duży, bo codzienne wspólne dojazdy zabierają czas zmianom.',
        ),
      ],
    },
    {
      title: ls('Stäm av sommarmånaderna i Roslagen', 'Check the summer months in Roslagen', 'Sprawdź miesiące letnie w Roslagen'),
      paragraphs: [
        ls(
          'Många hus i Roslagen används som fritidshus, och vissa ägare vill ha tillgång till sin bostad under sommaren. Om ert uppdrag sträcker sig över juni till augusti, ange det redan i förfrågan och be att boendeförslaget bekräftar att samma bostad kan hyras under hela perioden. Fråga också om uppvärmning och isolering om ni ska bo kvar under vintern.',
          'Many houses in Roslagen are used as holiday homes, and some owners want access to their property in summer. If your assignment runs through June to August, say so in your enquiry and ask the proposal to confirm that the same property is available for the full period. Also ask about heating and insulation if you will stay through the winter.',
          'Wiele domów w Roslagen to domy letniskowe, a część właścicieli chce z nich korzystać latem. Jeśli zlecenie obejmuje okres od czerwca do sierpnia, zaznacz to w zapytaniu i poproś, aby propozycja potwierdzała dostępność tego samego obiektu przez cały okres. Zapytaj też o ogrzewanie i izolację, jeśli zostajecie na zimę.',
        ),
      ],
    },
    {
      title: ls('Planera efter etapp och bemanning', 'Plan by phase and staffing', 'Planuj według etapu i obsady'),
      paragraphs: [
        ls(
          'I Norrtälje pågår flera projekt parallellt: hamnstadsdelens sista etapp, och en detaljplan som prövar en utbyggnad av Norrtälje sjukhus med nya byggnader och om- och påbyggnader. Olika entreprenader har olika bemanning och längd. Skicka en enkel bemanningsplan med bekräftade personer och möjliga tillskott, och be att boendeförslaget skiljer på bokade rum och utökningar som kräver ny bekräftelse.',
          'Several projects run in parallel in Norrtälje: the final phase of the harbour district, and a detailed development plan that examines expanding Norrtälje Hospital with new buildings, conversions and extensions. Different contracts have different crew sizes and durations. Send a simple staffing plan with confirmed people and possible additions, and ask the proposal to separate booked rooms from extensions that need fresh confirmation.',
          'W Norrtälje równolegle trwa kilka projektów: ostatni etap dzielnicy portowej oraz plan miejscowy, który bada rozbudowę szpitala w Norrtälje o nowe budynki, przebudowy i nadbudowy. Kontrakty różnią się obsadą i czasem trwania. Prześlij prosty plan obsady z potwierdzonymi osobami i możliwymi uzupełnieniami, a propozycja powinna oddzielać zarezerwowane pokoje od rozszerzeń wymagających ponownego potwierdzenia.',
        ),
      ],
    },
  ],
  faq: [
    {
      question: ls('Kan ni ordna personalboende för arbete i Norrtälje Hamn?', 'Can you arrange accommodation for work in Norrtälje Hamn?', 'Czy możecie zorganizować noclegi do pracy w Norrtälje Hamn?'),
      answer: ls(
        'Ja. Skicka datum, antal personer, separata sovrum, skifttider och hur många fordon laget har, samt vilket kvarter eller vilken del av kajen och parkerna uppdraget gäller. Vi jämför bostäder i centrala Norrtälje och närliggande områden utifrån parkering och väg till etableringen.',
        'Yes. Send your dates, headcount, separate bedrooms, shift times and number of vehicles, together with the block or part of the quay and parks your assignment covers. We compare properties in central Norrtälje and nearby areas by parking and the route to the site compound.',
        'Tak. Prześlij terminy, liczbę osób, oddzielnych sypialni, godziny zmian i liczbę pojazdów oraz kwartał lub część nabrzeża i parków, których dotyczy zlecenie. Porównamy obiekty w centrum Norrtälje i okolicy pod kątem parkingu i dojazdu do zaplecza budowy.',
      ),
    },
    {
      question: ls('Ska vi bo i Norrtälje eller närmare Kapellskär?', 'Should we stay in Norrtälje or closer to Kapellskär?', 'Czy lepiej mieszkać w Norrtälje, czy bliżej Kapellskär?'),
      answer: ls(
        'Det beror på om laget bara arbetar i hamnen eller även på andra adresser. Norrtälje har fler bostäder och mer service, medan hus kring Gräddö och Rävsnäs ger kortare resväg till hamnen men kräver bil. Vi jämför båda alternativen mot era skifttider och fordon.',
        'It depends on whether the team works only at the port or at other addresses too. Norrtälje has more housing and services, while houses around Gräddö and Rävsnäs mean a shorter trip to the port but require a car. We compare both options against your shift times and vehicles.',
        'To zależy, czy ekipa pracuje tylko w porcie, czy także pod innymi adresami. Norrtälje ma więcej mieszkań i usług, a domy w okolicy Gräddö i Rävsnäs oznaczają krótszy dojazd do portu, ale wymagają samochodu. Porównamy obie opcje z godzinami zmian i pojazdami.',
      ),
    },
    {
      question: ls('Hittar ni boende nära Hallsta pappersbruk?', 'Can you find housing near Hallsta paper mill?', 'Czy znajdziecie nocleg blisko papierni Hallsta?'),
      answer: ls(
        'Vi söker i Hallstavik först och jämför vid behov med Älmsta, Rimbo eller Norrtälje. Ange skiftschema, antal personer per skift och om arbetet är knutet till ett planerat stopp, så kan restid och rumsfördelning bedömas mot uppdraget.',
        'We search Hallstavik first and compare with Älmsta, Rimbo or Norrtälje if needed. Include your shift pattern, people per shift and whether the work is tied to a planned shutdown, so travel time and room allocation can be assessed against the assignment.',
        'Najpierw szukamy w Hallstavik, a w razie potrzeby porównujemy z Älmsta, Rimbo lub Norrtälje. Podaj grafik zmian, liczbę osób na zmianę i czy praca wiąże się z planowanym postojem, aby ocenić dojazd i podział pokoi.',
      ),
    },
    {
      question: ls('Påverkar sommaren tillgången på boende i Roslagen?', 'Does summer affect housing availability in Roslagen?', 'Czy lato wpływa na dostępność noclegów w Roslagen?'),
      answer: ls(
        'Det kan göra det, eftersom många hus i området används som fritidshus. Ange redan från början om er period omfattar sommarmånaderna. Då kan vi prioritera bostäder som kan hyras under hela perioden i stället för att behöva flytta laget mitt i uppdraget.',
        'It can, as many houses in the area are used as holiday homes. State from the start whether your period includes the summer months. We can then prioritise properties available for the whole period rather than moving the team mid-assignment.',
        'Może, ponieważ wiele domów w okolicy to domy letniskowe. Od początku zaznacz, czy okres najmu obejmuje miesiące letnie. Wtedy możemy wybrać obiekty dostępne przez cały okres, zamiast przenosić ekipę w trakcie zlecenia.',
      ),
    },
  ],
  sources: [
    { title: 'Norrtälje kommun – Norrtälje Hamn, frågor och svar', url: 'https://www.norrtalje.se/info/bygga-bo-miljo/norrtalje-vaxer/norrtalje-stad/norrtalje-hamn/sa-bygger-vi-norrtalje-hamn/fragor-och-svar/' },
    { title: 'Finnlines – Kapellskär', url: 'https://finnlines.com/kapellskar' },
    { title: 'Holmen – Hallsta pappersbruk', url: 'https://int.holmen.com/en/career/work-for-Holmen/here-is-holmen/hallstavik/hallsta-paper-mill' },
    { title: 'Norrtälje kommun – Detaljplan Lasarettet 1 med flera (Norrtälje sjukhus)', url: 'https://www.norrtalje.se/info/bygga-bo-miljo/norrtalje-vaxer/samhallsplanering/detaljplanering/pagaende-detaljplaner/lasarettet-1-med-flera/' },
  ],
  nearby: ['stockholm', 'uppsala'],
});
