import { defineGuide, ls } from './common';

export const sandvikenGuide = defineGuide({
  name: 'Sandviken',
  hero: ls(
    'Företagsboende i Sandviken – för stålindustri, datacenter och elnät',
    'Corporate housing in Sandviken – for steel, datacenter and power grid projects',
    'Zakwaterowanie firmowe w Sandviken – dla przemysłu stalowego, centrów danych i sieci energetycznej',
  ),
  intro: ls(
    'Behöver ni möblerade företagsbostäder i Sandviken för ett arbetslag? Industriparken där Alleima har sin huvudanläggning, Microsofts datacenter i Tuna och elnätsutbyggnaden mellan Gävle och Sandviken ger olika krav på läge, skift och transport. StayOnSite hjälper er att jämföra hus och lägenheter utifrån rätt infart, separata sovrum, parkering och bemanningen i uppdragets olika etapper.',
    'Need furnished corporate housing in Sandviken for a project team? The industrial park where Alleima has its main site, Microsoft’s datacenter in Tuna and the power grid expansion between Gävle and Sandviken each call for different locations, shifts and transport. StayOnSite helps compare houses and apartments by the correct entrance, private bedrooms, parking and staffing across project phases.',
    'Potrzebujesz umeblowanego zakwaterowania firmowego w Sandviken dla ekipy? Park przemysłowy z głównym zakładem Alleima, centrum danych Microsoft w Tuna oraz rozbudowa sieci energetycznej między Gävle a Sandviken wymagają różnych lokalizacji, zmian i transportu. StayOnSite pomaga porównać domy i mieszkania według właściwego wjazdu, własnych sypialni, parkingu i obsady na kolejnych etapach.',
  ),
  metadata: ls(
    'Företagsboende i Sandviken för Alleima, industriparken och Microsofts datacenter. Jämför områden och planera sovrum, skift och parkering för laget.',
    'Corporate housing in Sandviken for Alleima, the industrial park and Microsoft’s datacenter. Compare areas and plan bedrooms, shifts and parking.',
    'Zakwaterowanie firmowe w Sandviken dla Alleima, parku przemysłowego i centrum danych Microsoft. Porównaj okolice, zaplanuj sypialnie i parking.',
  ),
  projects: [
    {
      name: ls('Alleima och Sandvikens industripark', 'Alleima and Sandviken Industrial Park', 'Alleima i park przemysłowy Sandviken'),
      description: ls(
        'Alleima har sitt huvudkontor i Sandviken, och i juni 2026 invigdes den återöppnade rörtillverkningen Tube Mill 2026 för ånggeneratorrör till kärnkraft. Industriparken är ett stort område med flera infarter. Ange vilken anläggning och vilken grind uppdraget gäller, skiftschema och om laget ska vara på plats inför ett planerat stopp, så kan boendet jämföras mot rätt körväg.',
        'Alleima has its head office in Sandviken, and in June 2026 the reopened Tube Mill 2026 facility for nuclear steam generator tubes was inaugurated. The industrial park is a large area with several entrances. State the facility and gate involved, the shift pattern and whether the team must arrive before a planned shutdown, so housing can be compared against the correct route.',
        'Alleima ma siedzibę główną w Sandviken, a w czerwcu 2026 r. otwarto ponownie zakład Tube Mill 2026 produkujący rury do wytwornic pary w elektrowniach jądrowych. Park przemysłowy to rozległy teren z kilkoma wjazdami. Podaj zakład i bramę, system zmian oraz czy ekipa musi być na miejscu przed planowanym postojem, aby porównać noclegi według właściwej trasy.',
      ),
    },
    {
      name: ls('Microsofts datacenter i Tuna', 'Microsoft datacenter in Tuna', 'Centrum danych Microsoft w Tuna'),
      description: ls(
        'Microsoft driver datacenter i Sandviken och Gävle, och anläggningen i Sandviken ligger i Tuna nordväst om centrum. Microsoft har planerat tre datacenteranläggningar i Sandviken. För entreprenörer inom el, kyla och installation är det den egna entreprenadens etapp som styr boendebehovet. Ange arbetsplatsadress, mobiliseringsdatum och planerad personalökning.',
        'Microsoft operates datacenters in Sandviken and Gävle, and the Sandviken site is in Tuna, northwest of the centre. Microsoft has planned three datacenter facilities in Sandviken. For electrical, cooling and installation contractors, your own contract phase determines accommodation needs. Include the worksite address, mobilisation date and expected staffing increases.',
        'Microsoft prowadzi centra danych w Sandviken i Gävle, a obiekt w Sandviken leży w Tuna, na północny zachód od centrum. Microsoft zaplanował w Sandviken trzy obiekty. Dla wykonawców instalacji elektrycznych, chłodzenia i montażu o potrzebach noclegowych decyduje etap własnego kontraktu. Podaj adres pracy, datę rozpoczęcia i planowane zwiększenie obsady.',
      ),
    },
    {
      name: ls('Elnätsutbyggnaden Gävle–Sandviken', 'Gävle–Sandviken grid expansion', 'Rozbudowa sieci Gävle–Sandviken'),
      description: ls(
        'Vattenfall Eldistribution tog i juni 2026 stora delar av elnätsprojektet mellan Gävle och Sandviken i drift, med nya 130 kV- och 400 kV-ledningar och stationsarbeten. En avslutande etapp återstår enligt Vattenfall. Ledningsarbete flyttar längs en sträcka, så ange var arbetet börjar och slutar och om laget behöver en bas i Sandviken, Gävle eller däremellan.',
        'In June 2026 Vattenfall Eldistribution put large parts of the grid project between Gävle and Sandviken into operation, with new 130 kV and 400 kV lines and substation work. According to Vattenfall, a final stage remains. Line work moves along a route, so state where the work starts and ends and whether the team needs a base in Sandviken, Gävle or in between.',
        'W czerwcu 2026 r. Vattenfall Eldistribution uruchomił dużą część projektu sieciowego między Gävle a Sandviken, z nowymi liniami 130 kV i 400 kV oraz pracami w stacjach. Według Vattenfall pozostaje jeszcze etap końcowy. Prace liniowe przesuwają się wzdłuż trasy, więc podaj początek i koniec odcinka oraz czy ekipa potrzebuje bazy w Sandviken, Gävle czy pomiędzy nimi.',
      ),
    },
  ],
  areas: [
    {
      name: 'Centrala Sandviken',
      suitableFor: ls(
        'För personal som vill ha butiker och service nära. Centrum ligger intill industriparken, vilket kan ge korta resor för uppdrag hos Alleima och andra företag i området.',
        'For staff who want shops and services nearby. The centre is next to the industrial park, which can mean short journeys for assignments at Alleima and other companies in the area.',
        'Dla osób, które chcą mieć sklepy i usługi w pobliżu. Centrum przylega do parku przemysłowego, co może oznaczać krótkie dojazdy przy zleceniach w Alleima i innych firmach.',
      ),
      check: ls(
        'Parkering för samtliga servicebilar och vägen till rätt grind vid skiftstart. Kontrollera om lägenheten passar nattpersonal som behöver sova dagtid.',
        'Parking for every work van and the route to the correct gate at shift start. Check whether the apartment suits night staff who need to sleep during the day.',
        'Parking dla wszystkich aut służbowych i trasa do właściwej bramy na początek zmiany. Sprawdź, czy mieszkanie nadaje się dla nocnej zmiany śpiącej w dzień.',
      ),
    },
    {
      name: 'Tuna',
      suitableFor: ls(
        'Området nordväst om centrum där Microsofts datacenter ligger. Relevant för lag inom el, kyla och installation som vill korta den dagliga resan.',
        'The area northwest of the centre where Microsoft’s datacenter is located. Relevant for electrical, cooling and installation teams who want a shorter daily journey.',
        'Okolica na północny zachód od centrum, gdzie znajduje się centrum danych Microsoft. Dla ekip elektrycznych, chłodniczych i montażowych, które chcą skrócić codzienny dojazd.',
      ),
      check: ls(
        'Vilken infart och samlingsplats arbetsplatsen använder och om bostaden har plats för arbetskläder och verktyg. Flera entreprenörer kan söka boende i området samtidigt.',
        'Which entrance and assembly point the worksite uses, and whether the property has room for workwear and tools. Several contractors may look for housing in the area at the same time.',
        'Z którego wjazdu i miejsca zbiórki korzysta budowa oraz czy w obiekcie jest miejsce na odzież roboczą i narzędzia. Noclegów w okolicy może jednocześnie szukać kilku wykonawców.',
      ),
    },
    {
      name: 'Storvik och Kungsgården',
      suitableFor: ls(
        'Orter väster om Sandviken med villor och mindre hus. Kan passa ett lag som vill bo tillsammans i ett större hus och har egna bilar.',
        'Villages west of Sandviken with detached and smaller houses. May suit a team that wants to live together in a larger house and has its own vehicles.',
        'Miejscowości na zachód od Sandviken z domami jednorodzinnymi i mniejszymi domami. Mogą pasować ekipie, która chce mieszkać razem w większym domu i ma własne auta.',
      ),
      check: ls(
        'Körtid till arbetsplatsen vid skiftstart och antal separata sovrum och badrum. Jämför den dagliga resan för hela laget med kostnaden för ett boende i Sandviken.',
        'Drive to the worksite at shift start and the number of separate bedrooms and bathrooms. Compare the daily journey for the whole team with the cost of housing in Sandviken.',
        'Czas dojazdu na początek zmiany oraz liczba oddzielnych sypialni i łazienek. Porównaj codzienny dojazd całej ekipy z kosztem noclegu w Sandviken.',
      ),
    },
    {
      name: 'Årsunda och Järbo',
      suitableFor: ls(
        'Mindre orter söder respektive norr om Sandviken. Ett alternativ när utbudet i tätorten inte räcker eller när laget vill bo på landsbygden.',
        'Smaller villages south and north of Sandviken respectively. An option when supply in town is not enough or when the team prefers the countryside.',
        'Mniejsze miejscowości odpowiednio na południe i północ od Sandviken. Opcja, gdy oferta w mieście nie wystarcza lub ekipa woli mieszkać na wsi.',
      ),
      check: ls(
        'Bil krävs. Fråga om uppvärmning, tvätt och wifi och om huset kan hyras under hela er period, inklusive möjliga förlängningar.',
        'A car is essential. Ask about heating, laundry and wifi, and whether the house is available for your whole period, including possible extensions.',
        'Samochód jest niezbędny. Zapytaj o ogrzewanie, pranie i wifi oraz czy dom jest dostępny przez cały okres, łącznie z możliwymi przedłużeniami.',
      ),
    },
  ],
  planning: [
    {
      title: ls('Ange rätt grind i industriparken', 'Identify the correct gate in the industrial park', 'Wskaż właściwą bramę w parku przemysłowym'),
      paragraphs: [
        ls(
          'Sandvikens industripark rymmer flera företag och anläggningar, och en postadress säger lite om var arbetspasset börjar. Be beställaren om infart, samlingsplats och var servicebilar får parkera, och skicka det med förfrågan. Då kan bostäderna jämföras efter den faktiska körvägen vid skiftstart, inte bara efter avståndet till centrum.',
          'Sandviken Industrial Park houses several companies and facilities, and a postal address says little about where the shift starts. Ask your client for the entrance, assembly point and where work vans may park, and include it in your enquiry. Properties can then be compared by the actual route at shift start, not only by distance to the centre.',
          'Park przemysłowy w Sandviken obejmuje kilka firm i zakładów, a adres pocztowy niewiele mówi o tym, gdzie zaczyna się zmiana. Poproś zleceniodawcę o wjazd, miejsce zbiórki i parking dla aut służbowych i dołącz te informacje do zapytania. Obiekty można wtedy porównać według rzeczywistej trasy na początek zmiany, a nie tylko odległości od centrum.',
        ),
      ],
    },
    {
      title: ls('Välj bas när uppdraget spänner över Gävle och Sandviken', 'Choose a base when work spans Gävle and Sandviken', 'Wybierz bazę, gdy praca obejmuje Gävle i Sandviken'),
      paragraphs: [
        ls(
          'Datacenter- och elnätsuppdrag kan ha arbetsplatser i båda kommunerna. Skicka alla adresser och hur ofta laget rör sig mellan dem. Ibland är en bas i Sandviken rimligast, ibland ett boende i Gävle eller två mindre boenden. Räkna samman hyra, fordon och daglig restid för de alternativ ni jämför.',
          'Datacenter and grid assignments may have worksites in both municipalities. Send all addresses and how often the team moves between them. Sometimes a base in Sandviken makes most sense, sometimes housing in Gävle or two smaller properties. Add up rent, vehicles and daily travel for the options you compare.',
          'Zlecenia przy centrach danych i sieci mogą mieć miejsca pracy w obu gminach. Prześlij wszystkie adresy i informację, jak często ekipa się między nimi przemieszcza. Czasem najlepsza jest baza w Sandviken, czasem nocleg w Gävle lub dwa mniejsze obiekty. Zsumuj czynsz, pojazdy i codzienne dojazdy dla porównywanych wariantów.',
        ),
      ],
    },
    {
      title: ls('Dela upp boendebehovet efter etapper och skift', 'Split accommodation needs by phase and shift', 'Podziel potrzeby noclegowe według etapów i zmian'),
      paragraphs: [
        ls(
          'Installation, driftsättning och industriunderhåll kan innebära att olika personer kommer vid olika tidpunkter och arbetar olika skift. Skicka en bemanningsplan med bekräftat minimibehov och möjliga tillskott. Be att boendeförslaget skiljer på bokade rum och utökningar som kräver ny bekräftelse, och kontrollera att nattpersonal får egna sovrum.',
          'Installation, commissioning and industrial maintenance may bring different people at different times on different shifts. Send a staffing plan with the confirmed minimum and possible additions. Ask for the proposal to separate booked rooms from extensions that need fresh confirmation, and check that night staff get private bedrooms.',
          'Montaż, rozruch i konserwacja przemysłowa mogą oznaczać różnych pracowników w różnych terminach i na różnych zmianach. Prześlij plan obsady z potwierdzonym minimum i możliwymi uzupełnieniami. Poproś, aby propozycja oddzielała zarezerwowane pokoje od rozszerzeń wymagających ponownego potwierdzenia, i sprawdź, czy nocna zmiana ma własne sypialnie.',
        ),
      ],
    },
  ],
  faq: [
    {
      question: ls('Kan ni ordna boende för arbete i Sandvikens industripark?', 'Can you arrange housing for work in Sandviken Industrial Park?', 'Czy możecie zorganizować nocleg do pracy w parku przemysłowym Sandviken?'),
      answer: ls(
        'Ja. Skicka vilken anläggning och grind ni ska använda, skiftschema, datum och antal personer. Vi jämför bostäder i centrala Sandviken och närliggande orter efter körvägen till infarten, separata sovrum och parkering för arbetsfordon.',
        'Yes. Send the facility and gate you will use, shift pattern, dates and headcount. We compare properties in central Sandviken and nearby villages by the route to the entrance, private bedrooms and parking for work vehicles.',
        'Tak. Podaj zakład i bramę, z której będziecie korzystać, system zmian, terminy i liczbę osób. Porównamy obiekty w centrum Sandviken i okolicznych miejscowościach według trasy do wjazdu, oddzielnych sypialni i parkingu dla pojazdów roboczych.',
      ),
    },
    {
      question: ls('Kan vi söka personalboende för datacenteruppdrag i Sandviken?', 'Can we request worker accommodation for datacenter work in Sandviken?', 'Czy można zapytać o noclegi przy pracy w centrum danych w Sandviken?'),
      answer: ls(
        'Ja. Skicka arbetsplatsadress, entreprenadens period och bemanning per etapp. Vi undersöker boenden i Tuna, centrala Sandviken och orterna runt omkring. Om delar av arbetet utförs i Gävle ska det framgå, så att transport och områdesval blir rätt.',
        'Yes. Send the worksite address, contract dates and staffing by phase. We look at housing in Tuna, central Sandviken and the surrounding villages. If part of the work is in Gävle, include that so transport and location can be assessed correctly.',
        'Tak. Podaj adres pracy, terminy kontraktu i obsadę na poszczególnych etapach. Sprawdzimy noclegi w Tuna, w centrum Sandviken i okolicznych miejscowościach. Jeśli część pracy odbywa się w Gävle, zaznacz to, aby właściwie ocenić transport i lokalizację.',
      ),
    },
    {
      question: ls('Är det bättre att bo i Sandviken eller Gävle?', 'Is it better to stay in Sandviken or Gävle?', 'Lepiej mieszkać w Sandviken czy w Gävle?'),
      answer: ls(
        'Det avgörs av var arbetet sker, skifttider och vilka fordon laget har. Jämför båda städerna mot samma krav på sovrum och service. En lägre hyra bör vägas mot daglig restid och om personalen behöver fler fordon för att få vardagen att fungera.',
        'It depends on where the work takes place, shift times and the team’s vehicles. Compare both towns against the same bedroom and service requirements. Weigh lower rent against daily travel and whether staff need extra vehicles for everyday needs.',
        'Zależy to od miejsca pracy, godzin zmian i pojazdów ekipy. Porównaj oba miasta według tych samych wymagań co do sypialni i usług. Niższy czynsz zestaw z codziennym dojazdem i ewentualną potrzebą dodatkowych aut.',
      ),
    },
    {
      question: ls('Kan laget bo i ett hus utanför Sandviken?', 'Can the team live in a house outside Sandviken?', 'Czy ekipa może mieszkać w domu poza Sandviken?'),
      answer: ls(
        'Ja, i Storvik, Kungsgården, Årsunda och Järbo finns villor som kan passa ett lag. Ange om alla behöver eget sovrum, hur många badrum som krävs och hur många bilar laget har, eftersom bil krävs för att ta sig till arbetet från de orterna.',
        'Yes, Storvik, Kungsgården, Årsunda and Järbo have detached houses that may suit a team. State whether everyone needs a private bedroom, how many bathrooms you need and how many vehicles the team has, as a car is needed to get to work from these villages.',
        'Tak, w Storvik, Kungsgården, Årsunda i Järbo są domy jednorodzinne, które mogą pasować ekipie. Podaj, czy każdy potrzebuje własnej sypialni, ile łazienek jest potrzebnych i ile aut ma ekipa, ponieważ z tych miejscowości do pracy trzeba dojeżdżać samochodem.',
      ),
    },
  ],
  sources: [
    { title: 'Alleima – om Alleima (huvudkontor i Sandviken)', url: 'https://www.alleima.com/en/about-us' },
    { title: 'World Nuclear News – Alleima expands capacity as nuclear demand grows', url: 'https://wnn.world-nuclear.org/articles/alleima-expands-capacity-as-nuclear-demand-grows' },
    { title: 'Microsoft – datacenter i Sandviken och Gävle', url: 'https://local.microsoft.com/blog/how-microsofts-datacenters-are-empowering-communities-in-sandviken-and-gavle/' },
    { title: 'Vattenfall Eldistribution – Stora elnätsförstärkningar i Gävle tas i drift', url: 'https://mb.cision.com/Main/16805/4357135/4131716.pdf' },
  ],
  nearby: ['gavle', 'falun'],
});
