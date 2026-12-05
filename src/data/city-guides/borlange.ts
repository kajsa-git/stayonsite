import { defineGuide, ls } from './common';

export const borlangeGuide = defineGuide({
  name: 'Borlänge',
  hero: ls(
    'Företagsboende i Borlänge – för stålindustri, datacenter och järnväg',
    'Corporate housing in Borlänge – for steel, datacenter and rail projects',
    'Zakwaterowanie firmowe w Borlänge – dla przemysłu stalowego, centrów danych i kolei',
  ),
  intro: ls(
    'Behöver ni möblerade företagsbostäder i Borlänge för ett arbetslag? SSAB:s valsverk i Domnarvet, datacenterbygget på det tidigare pappersbruket i Kvarnsveden och arbeten på järnvägen ger olika krav på läge, skift och transport. StayOnSite hjälper er att jämföra hus och lägenheter utifrån rätt infart, separata sovrum, parkering och hur bemanningen förändras under uppdraget.',
    'Need furnished corporate housing in Borlänge for a project team? SSAB’s rolling mills in Domnarvet, the datacenter build on the former Kvarnsveden paper mill and railway work each call for different locations, shifts and transport. StayOnSite helps compare houses and apartments by the correct site entrance, private bedrooms, parking and how staffing changes during the assignment.',
    'Potrzebujesz umeblowanego zakwaterowania firmowego w Borlänge dla ekipy? Walcownie SSAB w Domnarvet, budowa centrum danych na terenie dawnej papierni Kvarnsveden i prace kolejowe wymagają różnych lokalizacji, zmian i transportu. StayOnSite pomaga porównać domy i mieszkania według właściwego wjazdu, własnych sypialni, parkingu i zmian obsady w trakcie zlecenia.',
  ),
  metadata: ls(
    'Företagsboende i Borlänge för SSAB, datacenterbygget i Kvarnsveden och järnväg. Jämför områden och planera sovrum, skift och parkering för laget.',
    'Corporate housing in Borlänge for SSAB, the Kvarnsveden datacenter build and rail projects. Compare areas and plan bedrooms, shifts and parking.',
    'Zakwaterowanie firmowe w Borlänge dla SSAB, budowy centrum danych w Kvarnsveden i kolei. Porównaj okolice, zaplanuj sypialnie, zmiany i parking.',
  ),
  projects: [
    {
      name: ls('SSAB Borlänge', 'SSAB Borlänge', 'SSAB Borlänge'),
      description: ls(
        'SSAB:s anläggning i Borlänge, med rötter i Domnarvets Jernverk från 1878, varm- och kallvalsar höghållfast stål och har omkring 1 700 anställda enligt SSAB. Underhåll, stopp och installationsuppdrag på ett så stort område kräver att ni anger vilken del av verket arbetet gäller och vilken grind laget ska använda. Beskriv också skiftschema och om personalen behöver vara på plats före ett planerat stopp.',
        'SSAB’s Borlänge site, rooted in the Domnarvet ironworks founded in 1878, hot- and cold-rolls high-strength steel and has around 1,700 employees according to SSAB. Maintenance, shutdown and installation work on a site this size requires you to state which part of the works is involved and which gate the team will use. Also describe the shift pattern and whether staff need to arrive before a planned shutdown.',
        'Zakład SSAB w Borlänge, wywodzący się z huty Domnarvet założonej w 1878 r., walcuje na gorąco i na zimno stal o wysokiej wytrzymałości i według SSAB zatrudnia ok. 1700 osób. Przy konserwacji, postojach i montażu na tak dużym terenie podaj, której części zakładu dotyczy praca i z której bramy korzysta ekipa. Opisz też system zmianowy i czy pracownicy muszą przyjechać przed planowanym postojem.',
      ),
    },
    {
      name: ls('Datacenterbygget i Kvarnsveden', 'Datacenter build in Kvarnsveden', 'Budowa centrum danych w Kvarnsveden'),
      description: ls(
        'EcoDataCenter köpte delar av det tidigare pappersbruket i Kvarnsveden 2024 och påbörjade bygget av ett datacentercampus i september 2025. Bolaget anger att det första datacentret ska stå klart i början av 2027. Mark, stomme, el, kyla och driftsättning avlöser varandra, så ange vilken entreprenad ni har, när laget mobiliserar och om fler personer tillkommer i senare etapper.',
        'EcoDataCenter acquired part of the former Kvarnsveden paper mill in 2024 and started building a datacenter campus in September 2025. The company states that the first datacenter is due for completion in early 2027. Groundworks, structure, electrical, cooling and commissioning follow one another, so state your contract, when the team mobilises and whether more people join in later phases.',
        'EcoDataCenter kupił w 2024 r. część dawnej papierni Kvarnsveden i we wrześniu 2025 r. rozpoczął budowę kampusu centrów danych. Według firmy pierwsze centrum danych ma być gotowe na początku 2027 r. Roboty ziemne, konstrukcja, elektryka, chłodzenie i rozruch następują po sobie, więc podaj zakres kontraktu, datę rozpoczęcia i czy w kolejnych etapach dołączą kolejne osoby.',
      ),
    },
    {
      name: ls('Trafikverket och järnvägen', 'Trafikverket and the railway', 'Trafikverket i kolej'),
      description: ls(
        'Trafikverkets ledning och centrala funktioner finns i Borlänge. På sträckan Falun–Borlänge har Trafikverket byggt bland annat planskilda passager och ett förlängt mötesspår vid Ornäs. För banarbeten som flyttar längs en sträcka är det arbetsplatsens start- och slutpunkt, nattarbete och var fordonen ställs som styr valet av boende.',
        'Trafikverket’s executive and central functions are based in Borlänge. On the Falun–Borlänge line, Trafikverket has built pedestrian underpasses and an extended passing track at Ornäs, among other measures. For track work that moves along a line, the start and end points, night work and where vehicles are kept determine the choice of housing.',
        'Kierownictwo i funkcje centralne Trafikverket mieszczą się w Borlänge. Na odcinku Falun–Borlänge Trafikverket zbudował m.in. przejścia pod torami i wydłużony tor mijankowy w Ornäs. Przy pracach torowych, które przesuwają się wzdłuż linii, o wyborze noclegu decydują początek i koniec odcinka, praca nocna oraz miejsce postoju pojazdów.',
      ),
    },
  ],
  areas: [
    {
      name: 'Centrala Borlänge och Hagalund',
      suitableFor: ls(
        'För personal som vill ha butiker och service nära eller reser hem med tåg via Borlänge C mellan arbetsperioderna. Centrum ligger nära SSAB:s område i Domnarvet.',
        'For staff who want shops and services nearby or travel home by train via Borlänge C between work periods. The centre is close to SSAB’s site in Domnarvet.',
        'Dla osób, które chcą mieć sklepy i usługi w pobliżu lub wracają do domu pociągiem przez Borlänge C między okresami pracy. Centrum leży blisko terenu SSAB w Domnarvet.',
      ),
      check: ls(
        'Parkering för samtliga servicebilar och arbetsfordon, inte bara personbilar. Kontrollera vägen till rätt grind och om lägenheten passar nattpersonal som behöver sova dagtid.',
        'Parking for every work van and vehicle, not only cars. Check the route to the correct gate and whether the apartment suits night staff who need to sleep during the day.',
        'Parking dla wszystkich aut służbowych i pojazdów roboczych, nie tylko osobowych. Sprawdź trasę do właściwej bramy i czy mieszkanie nadaje się dla nocnej zmiany śpiącej w dzień.',
      ),
    },
    {
      name: 'Kvarnsveden och Nordanbäck',
      suitableFor: ls(
        'Norr om centrum och nära det tidigare bruksområdet där datacentret byggs. Relevant för lag som vill korta den dagliga resan till Kvarnsveden.',
        'North of the centre and close to the former mill area where the datacenter is being built. Relevant for teams who want a shorter daily journey to Kvarnsveden.',
        'Na północ od centrum, blisko dawnego terenu papierni, gdzie powstaje centrum danych. Dla ekip, które chcą skrócić codzienny dojazd do Kvarnsveden.',
      ),
      check: ls(
        'Vilken infart och samlingsplats byggarbetsplatsen använder, och om bostaden har plats för arbetskläder och verktyg. Flera entreprenörer kan söka boende i samma område under samma period.',
        'Which entrance and assembly point the construction site uses, and whether the property has room for workwear and tools. Several contractors may look for housing in the same area at the same time.',
        'Z którego wjazdu i miejsca zbiórki korzysta budowa oraz czy w obiekcie jest miejsce na odzież roboczą i narzędzia. W tym samym czasie noclegów w okolicy może szukać kilku wykonawców.',
      ),
    },
    {
      name: 'Tjärna Ängar och Jakobsgårdarna',
      suitableFor: ls(
        'Stadsdelar väster om centrum. Jakobsgårdarna är där Trafikverkets huvudkontor ligger. Ett alternativ att jämföra när laget arbetar på flera adresser i staden.',
        'Districts west of the centre. Jakobsgårdarna is home to Trafikverket’s head office. An option to compare when the team works at several addresses in town.',
        'Dzielnice na zachód od centrum. W Jakobsgårdarna mieści się siedziba główna Trafikverket. Opcja do porównania, gdy ekipa pracuje pod kilkoma adresami w mieście.',
      ),
      check: ls(
        'Restid till varje arbetsplats vid skiftbyte och om det finns parkering vid bostaden för hela laget. Jämför med ett mer centralt läge mot samma krav på sovrum och badrum.',
        'Travel time to each worksite at shift change and whether there is parking at the property for the whole team. Compare with a more central location against the same bedroom and bathroom requirements.',
        'Czas dojazdu do każdego miejsca pracy przy zmianie zmian oraz parking przy obiekcie dla całej ekipy. Porównaj z bardziej centralną lokalizacją przy tych samych wymaganiach co do sypialni i łazienek.',
      ),
    },
    {
      name: 'Ornäs och Torsång',
      suitableFor: ls(
        'Mindre orter öster om Borlänge med villor och gårdar. Kan passa ett lag som vill bo tillsammans i ett större hus, eller som arbetar mot Falun.',
        'Smaller villages east of Borlänge with detached houses and farms. May suit a team that wants to live together in a larger house, or that works towards Falun.',
        'Mniejsze miejscowości na wschód od Borlänge z domami jednorodzinnymi i gospodarstwami. Mogą pasować ekipie, która chce mieszkać razem w większym domu lub pracuje w kierunku Falun.',
      ),
      check: ls(
        'Bil krävs. Fråga om separata sovrum, antal badrum, uppvärmning, tvätt och wifi, och jämför körtiden till arbetsplatsen med kostnaden för ett boende i staden.',
        'A car is essential. Ask about separate bedrooms, bathrooms, heating, laundry and wifi, and compare the drive to the worksite with the cost of housing in town.',
        'Samochód jest niezbędny. Zapytaj o oddzielne sypialnie, łazienki, ogrzewanie, pranie i wifi oraz porównaj czas dojazdu z kosztem noclegu w mieście.',
      ),
    },
  ],
  planning: [
    {
      title: ls('Utgå från grinden, inte från adressen', 'Start from the gate, not the address', 'Liczy się brama, a nie adres'),
      paragraphs: [
        ls(
          'Både SSAB:s område i Domnarvet och bruksområdet i Kvarnsveden är stora, och en postadress säger lite om var arbetspasset börjar. Be beställaren om infart, samlingsplats och var servicebilar får parkera, och skicka det med förfrågan. Då kan bostäderna jämföras efter den faktiska körvägen vid skiftstart, inte efter avståndet till områdets mitt.',
          'Both SSAB’s site in Domnarvet and the mill area in Kvarnsveden are large, and a postal address says little about where the shift starts. Ask your client for the entrance, assembly point and where work vans may park, and include it in your enquiry. Properties can then be compared by the actual route at shift start rather than distance to the middle of the site.',
          'Zarówno teren SSAB w Domnarvet, jak i dawna papiernia w Kvarnsveden są rozległe, a adres pocztowy niewiele mówi o tym, gdzie zaczyna się zmiana. Poproś zleceniodawcę o wjazd, miejsce zbiórki i parking dla aut służbowych i dołącz te informacje do zapytania. Obiekty można wtedy porównać według rzeczywistej trasy na początek zmiany, a nie odległości od środka terenu.',
        ),
      ],
    },
    {
      title: ls('Planera efter er etapp i datacenterbygget', 'Plan for your phase of the datacenter build', 'Planuj pod swój etap budowy centrum danych'),
      paragraphs: [
        ls(
          'Ett datacenterbygge har flera entreprenader som kommer och går, och bemanningen kan växa snabbt inför driftsättning. Skicka en enkel bemanningsplan med bekräftat minimibehov och möjliga tillskott. Be att boendeförslaget skiljer på bokade rum och utökningar som kräver ny bekräftelse, så att ni varken betalar för tomma rum eller räknar med bostäder som inte är reserverade.',
          'A datacenter build involves several contracts that come and go, and staffing can grow quickly ahead of commissioning. Send a simple staffing plan with the confirmed minimum and possible additions. Ask for the proposal to separate booked rooms from extensions that need fresh confirmation, so you neither pay for empty rooms nor rely on properties that are not reserved.',
          'Budowa centrum danych obejmuje kilka kontraktów, które się zmieniają, a obsada może szybko rosnąć przed rozruchem. Prześlij prosty plan obsady z potwierdzonym minimum i możliwymi uzupełnieniami. Poproś, aby propozycja oddzielała zarezerwowane pokoje od rozszerzeń wymagających ponownego potwierdzenia, by nie płacić za puste pokoje ani nie liczyć na niezarezerwowane obiekty.',
        ),
      ],
    },
    {
      title: ls('Anpassa boendet efter skift och stopp', 'Match housing to shifts and shutdowns', 'Dopasuj nocleg do zmian i postojów'),
      paragraphs: [
        ls(
          'Industriunderhåll innebär ofta skiftarbete, och vid planerade stopp kan många personer behöva boende samtidigt. Ange vilka skift som ska bo tillsammans och om nattpersonal behöver egna sovrum. Kontrollera badrum, kökskapacitet och tvätt utifrån det totala antalet personer, och jämför ett större hus med flera mindre lägenheter när lagen har olika arbetstider.',
          'Industrial maintenance often means shift work, and planned shutdowns can bring many people who need housing at once. State which shifts will live together and whether night staff need private bedrooms. Check bathrooms, cooking capacity and laundry against total headcount, and compare one larger house with several smaller apartments when teams work different hours.',
          'Konserwacja przemysłowa to często praca zmianowa, a przy planowanych postojach wiele osób potrzebuje noclegu jednocześnie. Podaj, które zmiany będą mieszkać razem i czy nocna zmiana potrzebuje własnych sypialni. Sprawdź łazienki, kuchnię i pranie według całkowitej liczby osób oraz porównaj większy dom z kilkoma mniejszymi mieszkaniami, gdy ekipy pracują w różnych godzinach.',
        ),
      ],
    },
  ],
  faq: [
    {
      question: ls('Kan ni ordna boende för arbete hos SSAB i Borlänge?', 'Can you arrange housing for work at SSAB in Borlänge?', 'Czy możecie zorganizować nocleg do pracy w SSAB w Borlänge?'),
      answer: ls(
        'Ja. Skicka vilken del av verket och vilken grind ni ska använda, skiftschema, datum och antal personer. Vi jämför bostäder i centrala Borlänge och närliggande områden efter körvägen till infarten, separata sovrum och parkering för arbetsfordon.',
        'Yes. Send the part of the works and the gate you will use, shift pattern, dates and headcount. We compare properties in central Borlänge and nearby areas by the route to the entrance, private bedrooms and parking for work vehicles.',
        'Tak. Podaj część zakładu i bramę, z której będziecie korzystać, system zmian, terminy i liczbę osób. Porównamy obiekty w centrum Borlänge i okolicy według trasy do wjazdu, oddzielnych sypialni i parkingu dla pojazdów roboczych.',
      ),
    },
    {
      question: ls('Kan vi söka personalboende för datacenterbygget i Kvarnsveden?', 'Can we request worker accommodation for the Kvarnsveden datacenter build?', 'Czy można zapytać o noclegi przy budowie centrum danych w Kvarnsveden?'),
      answer: ls(
        'Ja. Ange er entreprenad, mobiliseringsdatum och hur bemanningen förändras per etapp. Vi undersöker boenden i Kvarnsveden, centrala Borlänge och vid behov orterna runt omkring. Om delar av laget arbetar på andra adresser ska det framgå, så att transport och områdesval blir rätt.',
        'Yes. State your contract, mobilisation date and how staffing changes by phase. We look at housing in Kvarnsveden, central Borlänge and, if needed, the surrounding villages. If part of the team works at other addresses, include that so transport and location can be assessed correctly.',
        'Tak. Podaj zakres kontraktu, datę rozpoczęcia i zmiany obsady na poszczególnych etapach. Sprawdzimy noclegi w Kvarnsveden, w centrum Borlänge i w razie potrzeby w okolicznych miejscowościach. Jeśli część ekipy pracuje pod innymi adresami, zaznacz to, aby właściwie ocenić transport i lokalizację.',
      ),
    },
    {
      question: ls('Är det bättre att bo i Borlänge eller Falun?', 'Is it better to stay in Borlänge or Falun?', 'Lepiej mieszkać w Borlänge czy w Falun?'),
      answer: ls(
        'Det avgörs av var arbetet sker och hur skiften ser ut. Ett lag som arbetar på flera platser mellan städerna kan jämföra boende i båda. Väg den dagliga restiden för hela laget mot hyran, och kontrollera att personalen har fordon nog för att klara vardagen.',
        'It depends on where the work takes place and the shift pattern. A team working at several sites between the two towns can compare housing in both. Weigh the daily travel for the whole team against the rent, and check that staff have enough vehicles for everyday needs.',
        'Zależy to od miejsca pracy i systemu zmian. Ekipa pracująca w kilku miejscach między miastami może porównać noclegi w obu. Zestaw codzienny dojazd całej ekipy z czynszem i sprawdź, czy pracownicy mają wystarczająco pojazdów na codzienne potrzeby.',
      ),
    },
    {
      question: ls('Kan nattpersonal och dagpersonal bo i samma hus?', 'Can night and day staff share a house?', 'Czy zmiana nocna i dzienna mogą mieszkać w jednym domu?'),
      answer: ls(
        'Det går, men kräver separata sovrum och en planlösning där de som sover dagtid får vila. Ange hur många som arbetar respektive skift. Vi kontrollerar bostädernas planlösning och kan jämföra med att dela upp laget på två mindre boenden.',
        'It is possible, but it requires separate bedrooms and a layout that lets those sleeping during the day rest. State how many people work each shift. We check the layouts and can compare this with splitting the team across two smaller properties.',
        'Jest to możliwe, ale wymaga oddzielnych sypialni i układu, który pozwala odpocząć osobom śpiącym w dzień. Podaj, ile osób pracuje na każdej zmianie. Sprawdzimy układy obiektów i możemy porównać to z podziałem ekipy na dwa mniejsze obiekty.',
      ),
    },
  ],
  sources: [
    { title: 'SSAB – Borlänge (anläggningar)', url: 'https://www.ssab.com/company/about-ssab/our-business/sites-all-over-the-world' },
    { title: 'EcoDataCenter – byggstart för campus i Kvarnsveden, Borlänge', url: 'https://ecodatacenter.tech/press/ecodatacenter-breaks-ground-on-mega-campus-in-borlnge-3406556' },
    { title: 'Trafikverket – om Trafikverket', url: 'https://bransch.trafikverket.se/en/startpage/about-us/Trafikverket/' },
    { title: 'Trafikverket – Falun–Borlänge, kapacitets- och säkerhetshöjande åtgärder', url: 'https://www.trafikverket.se/vara-projekt/projekt-i-dalarnas-lan/falun-borlange-kapacitets--och-sakerhetshojande-atgarder-pa-jarnvagen/' },
  ],
  nearby: ['falun', 'ludvika', 'horndal'],
});
