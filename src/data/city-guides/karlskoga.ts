import { defineGuide, ls } from './common';

export const karlskogaGuide = defineGuide({
  name: 'Karlskoga',
  hero: ls(
    'Företagsboende i Karlskoga – för försvarsindustrin på Bofors och Björkborn',
    'Corporate housing in Karlskoga – for the defence industry at Bofors and Björkborn',
    'Zakwaterowanie firmowe w Karlskodze – dla przemysłu obronnego w Bofors i Björkborn',
  ),
  intro: ls(
    'Behöver ni möblerade företagsbostäder i Karlskoga för ett arbetslag? Saab Dynamics bygger ut på Björkborn, BAE Systems Bofors och Nammo har produktion i staden, och antalet jobb i kommunen har ökat kraftigt sedan 2022. För bygg-, installations- och serviceentreprenörer betyder det skiftarbete, passerrutiner och en bostadsmarknad där många söker samtidigt. StayOnSite hjälper er att jämföra hus och lägenheter i Karlskoga och Degerfors utifrån arbetsplatsens infart, separata sovrum, parkering och hur bemanningen förändras under uppdraget.',
    'Need furnished corporate housing in Karlskoga for a project team? Saab Dynamics is expanding at Björkborn, BAE Systems Bofors and Nammo have production in the town, and the number of jobs in the municipality has risen sharply since 2022. For construction, installation and service contractors, that means shift work, access procedures and a housing market where many are searching at the same time. StayOnSite helps you compare houses and apartments in Karlskoga and Degerfors by worksite entrance, private bedrooms, parking and how staffing changes during the assignment.',
    'Potrzebujesz umeblowanego zakwaterowania firmowego w Karlskodze dla ekipy? Saab Dynamics rozbudowuje się w Björkborn, BAE Systems Bofors i Nammo mają w mieście produkcję, a liczba miejsc pracy w gminie wyraźnie wzrosła od 2022 r. Dla firm budowlanych, instalacyjnych i serwisowych oznacza to pracę zmianową, procedury wejścia i rynek mieszkań, na którym wiele firm szuka jednocześnie. StayOnSite pomaga porównać domy i mieszkania w Karlskodze i Degerfors według wjazdu na teren pracy, własnych sypialni, parkingu i zmian obsady w trakcie zlecenia.',
  ),
  metadata: ls(
    'Företagsboende i Karlskoga för försvarsindustrin på Bofors och Björkborn. Jämför områden, se publicerade bostäder och planera sovrum, skift och resväg.',
    'Corporate housing in Karlskoga for the defence industry at Bofors and Björkborn. Compare areas, explore properties and plan bedrooms, shifts and travel.',
    'Zakwaterowanie firmowe w Karlskodze dla przemysłu obronnego w Bofors i Björkborn. Porównaj okolice i obiekty. Zaplanuj sypialnie, zmiany oraz dojazd.',
  ),
  projects: [
    {
      name: ls('Saab Dynamics på Björkborn', 'Saab Dynamics at Björkborn', 'Saab Dynamics w Björkborn'),
      description: ls(
        'Saabs affärsområde Dynamics har en stor verksamhet på Björkborn i Karlskoga. Affärsområdeschefen uppgav i februari 2026 att Björkborn har fler än 30 byggprojekt, samtidigt som affärsområdet fyrdubblar sin produktionstakt. För entreprenörer betyder det etapper som avlöser varandra på ett inhägnat område med egna passerregler. Stäm av behörighet, infart och samlingsplats med beställaren innan boendet bokas, eftersom det styr både restid och vilka dagar laget kan börja.',
        'Saab’s Dynamics business area has major operations at Björkborn in Karlskoga. In February 2026 the head of the business area said Björkborn had more than 30 construction projects under way, while the business area is quadrupling its production rate. For contractors that means successive phases on a fenced site with its own access rules. Confirm authorisation, entrance and assembly point with your client before booking housing, since this determines both travel time and the days the team can start.',
        'Segment Dynamics koncernu Saab prowadzi dużą działalność w Björkborn w Karlskodze. W lutym 2026 r. szef segmentu podał, że w Björkborn trwa ponad 30 projektów budowlanych, a segment czterokrotnie zwiększa tempo produkcji. Dla wykonawców oznacza to kolejne etapy na ogrodzonym terenie z własnymi zasadami wejścia. Przed rezerwacją noclegu uzgodnij ze zleceniodawcą uprawnienia, wjazd i miejsce zbiórki, bo od tego zależą dojazd i dzień rozpoczęcia pracy.',
      ),
    },
    {
      name: ls('BAE Systems Bofors och Nammo', 'BAE Systems Bofors and Nammo', 'BAE Systems Bofors i Nammo'),
      description: ls(
        'BAE Systems Bofors har verksamhet i Karlskoga, och Nammo arbetar på Björkborn med fyllning och slutmontering av ammunition i flera kalibrar. Underhåll, installation och ombyggnad i produktionen sker ofta i skift och kan kräva att personal byts ut under perioden. Ange skiftschema, antal personer per skift och om laget behöver vara på plats före övriga entreprenörer, så kan rumsfördelning och samåkning planeras efter det.',
        'BAE Systems Bofors has operations in Karlskoga, and Nammo works at Björkborn on filling and final assembly of ammunition in several calibres. Maintenance, installation and conversion work in production often runs in shifts and may require crew changes during the period. Include the shift schedule, headcount per shift and whether the team must be on site before other contractors, so room allocation and shared transport can be planned accordingly.',
        'BAE Systems Bofors prowadzi działalność w Karlskodze, a Nammo w Björkborn zajmuje się elaboracją i montażem końcowym amunicji kilku kalibrów. Konserwacja, instalacje i przebudowy w produkcji odbywają się często w systemie zmianowym i mogą wymagać wymiany pracowników w trakcie okresu. Podaj grafik zmian, liczbę osób na zmianę i czy ekipa musi być na miejscu przed innymi wykonawcami, aby zaplanować podział pokoi i wspólne dojazdy.',
      ),
    },
    {
      name: ls('Karlskoga lasarett', 'Karlskoga Hospital', 'Szpital w Karlskodze'),
      description: ls(
        'Region Örebro län har investerat 430 miljoner kronor i Karlskoga lasarett under de senaste tio åren och pekar ut en modernisering av slutenvården som det främsta behovet framåt. När konkreta projekt genomförs avgörs av regionen. Arbete på ett sjukhus i drift innebär ofta fasta arbetstider och angivna infarter, så ange entré, arbetstider och antal fordon när ni efterfrågar boende.',
        'Region Örebro County has invested SEK 430 million in Karlskoga Hospital over the past ten years and identifies modernising inpatient care as the main future need. The region decides when specific projects are carried out. Work at an operating hospital often means fixed working hours and designated entrances, so include the entrance, working hours and number of vehicles when you request housing.',
        'Region Örebro zainwestował w szpital w Karlskodze 430 mln koron w ciągu ostatnich dziesięciu lat i wskazuje modernizację opieki stacjonarnej jako główną przyszłą potrzebę. O terminach konkretnych projektów decyduje region. Praca w czynnym szpitalu oznacza często stałe godziny i wyznaczone wjazdy, więc w zapytaniu podaj wejście, godziny pracy i liczbę pojazdów.',
      ),
    },
  ],
  areas: [
    {
      name: 'Centrala Karlskoga',
      suitableFor: ls(
        'För personal som vill ha butiker, restauranger och service nära, eller när laget arbetar på flera adresser och samåker från en gemensam plats.',
        'For staff who want shops, restaurants and services close by, or when the team works at several addresses and shares transport from a common point.',
        'Dla osób, które chcą mieć blisko sklepy, restauracje i usługi, lub gdy ekipa pracuje pod kilkoma adresami i dojeżdża razem ze wspólnego miejsca.',
      ),
      check: ls(
        'Parkering för alla servicebilar och vägen till rätt grind vid industriområdet vid skiftstart. Ett centralt läge innebär inte automatiskt kort väg till er infart.',
        'Parking for every work van and the route to the correct gate at the industrial area at shift start. A central address does not automatically mean a short route to your entrance.',
        'Parking dla wszystkich aut służbowych i trasa do właściwej bramy terenu przemysłowego na początek zmiany. Centralny adres nie oznacza automatycznie krótkiej drogi do wjazdu.',
      ),
    },
    {
      name: 'Rosendal och östra Karlskoga',
      suitableFor: ls(
        'Området närmast Bofors industriområde, med äldre arbetarbostäder. Relevant för lag som vill hålla den dagliga resvägen till industrin kort.',
        'The area closest to the Bofors industrial area, with older workers’ housing. Relevant for teams wanting a short daily journey to the industrial site.',
        'Okolica najbliżej terenu przemysłowego Bofors, ze starszą zabudową robotniczą. Dla ekip, które chcą mieć krótki codzienny dojazd do zakładów.',
      ),
      check: ls(
        'Utbudet är begränsat och efterfrågan hög. Kontrollera antal separata sovrum och badrum, och att bostaden kan hyras under hela er period.',
        'Supply is limited and demand is high. Check the number of separate bedrooms and bathrooms, and that the property is available for your whole period.',
        'Oferta jest ograniczona, a popyt wysoki. Sprawdź liczbę oddzielnych sypialni i łazienek oraz dostępność obiektu przez cały okres.',
      ),
    },
    {
      name: 'Aggerud',
      suitableFor: ls(
        'Villaområde i södra Karlskoga, nära lasarettet vid Degerforsvägen. Kan passa ett lag som vill bo tillsammans i ett hus med egen tomt.',
        'A residential area of detached houses in southern Karlskoga, near the hospital on Degerforsvägen. Can suit a team wanting to share a house with its own plot.',
        'Dzielnica domów jednorodzinnych w południowej Karlskodze, blisko szpitala przy Degerforsvägen. Może pasować ekipie, która chce mieszkać razem w domu z działką.',
      ),
      check: ls(
        'Körväg till industriområdet på andra sidan staden, plats för tvätt och arbetskläder samt parkering för samtliga fordon.',
        'The drive to the industrial area on the other side of town, space for laundry and workwear, and parking for every vehicle.',
        'Dojazd do terenu przemysłowego po drugiej stronie miasta, miejsce na pranie i odzież roboczą oraz parking dla wszystkich pojazdów.',
      ),
    },
    {
      name: 'Degerfors',
      suitableFor: ls(
        'Grannort ungefär en mil söder om Karlskoga, med tågstation. Ett alternativ när utbudet i Karlskoga inte räcker för er period eller när personal reser hem med tåg.',
        'A neighbouring town about ten kilometres south of Karlskoga, with a railway station. An option when supply in Karlskoga is insufficient for your dates or when staff travel home by train.',
        'Sąsiednia miejscowość około dziesięciu kilometrów na południe od Karlskogi, ze stacją kolejową. Opcja, gdy w Karlskodze brakuje ofert w danym terminie lub gdy pracownicy wracają do domu pociągiem.',
      ),
      check: ls(
        'Jämför den dagliga körtiden för hela laget med kostnaden för ett boende i Karlskoga, och om alla har tillgång till bil vid skiftstart.',
        'Compare the daily drive for the whole team with the cost of housing in Karlskoga, and whether everyone has access to a car at shift start.',
        'Porównaj codzienny czas dojazdu całej ekipy z kosztem noclegu w Karlskodze oraz czy wszyscy mają dostęp do auta na początek zmiany.',
      ),
    },
  ],
  planning: [
    {
      title: ls('Klara passerrutiner innan boendet bokas', 'Clarify access procedures before booking', 'Wyjaśnij procedury wejścia przed rezerwacją'),
      paragraphs: [
        ls(
          'Arbetsplatser inom försvarsindustrin har egna regler för behörighet, passerkort och var personal får parkera och samlas. Hur lång tid det tar innan en ny person får tillträde kan påverka när rummen behöver vara tillgängliga. Stäm av rutinerna med beställaren och skicka oss bara det som behövs för boendet: datum, antal personer, sovrum, fordon och vilken infart eller vilket område ni ska till. Uppgifter om själva uppdraget behöver vi inte.',
          'Defence-industry worksites have their own rules for authorisation, access badges and where staff may park and assemble. How long it takes before a new person is granted access can affect when rooms need to be available. Confirm the procedures with your client and send us only what is needed for the housing: dates, headcount, bedrooms, vehicles and which entrance or area you will be using. We do not need details of the assignment itself.',
          'Zakłady przemysłu obronnego mają własne zasady dotyczące uprawnień, przepustek oraz miejsc parkowania i zbiórki. Czas potrzebny na przyznanie dostępu nowej osobie może wpłynąć na to, kiedy pokoje muszą być gotowe. Uzgodnij procedury ze zleceniodawcą i przekaż nam tylko to, co potrzebne do zakwaterowania: terminy, liczbę osób, sypialnie, pojazdy oraz wjazd lub teren, na który jedziecie. Szczegóły samego zlecenia nie są nam potrzebne.',
        ),
      ],
    },
    {
      title: ls('Börja tidigt när många söker samtidigt', 'Start early when many are searching at once', 'Zacznij wcześnie, gdy wielu szuka jednocześnie'),
      paragraphs: [
        ls(
          'När flera tillverkare bygger ut samtidigt konkurrerar entreprenörer, nyanställda och konsulter om samma bostäder. Skicka en förfrågan så fort ni vet ungefär när ni mobiliserar, även om datumen inte är spikade. Ange vad som är bekräftat och vilka personer som kan tillkomma, så kan vi jämföra alternativ i Karlskoga och Degerfors innan de bästa lägena är bokade.',
          'When several manufacturers expand at the same time, contractors, new hires and consultants compete for the same housing. Send an enquiry as soon as you roughly know when you mobilise, even if the dates are not fixed. State what is confirmed and which people may join later, so we can compare options in Karlskoga and Degerfors before the best locations are taken.',
          'Gdy kilku producentów rozbudowuje się jednocześnie, wykonawcy, nowi pracownicy i konsultanci konkurują o te same mieszkania. Wyślij zapytanie, gdy tylko wiesz mniej więcej, kiedy zaczynacie, nawet jeśli daty nie są ostateczne. Podaj, co jest potwierdzone i kto może dołączyć później, abyśmy mogli porównać opcje w Karlskodze i Degerfors, zanim najlepsze lokalizacje zostaną zajęte.',
        ),
      ],
    },
    {
      title: ls('Anpassa boendet efter skiftgången', 'Match the housing to the shift pattern', 'Dopasuj zakwaterowanie do systemu zmian'),
      paragraphs: [
        ls(
          'Skiftgång i produktionen kan innebära att dag- och nattpersonal kan behöva bo i samma bostad. Ange vilka skift som ska bo tillsammans och om någon behöver sova dagtid. Ett större hus kan förenkla samåkning, medan flera lägenheter kan ge bättre vila när arbetstiderna skiljer sig. Räkna samman hyra, service och antalet fordon för båda uppläggen.',
          'Shift-based production can mean that day and night staff may need to share a property. State which shifts will live together and whether anyone needs to sleep during the day. A larger house can simplify shared driving, while several apartments may give better rest when working hours differ. Add up rent, services and the number of vehicles for both arrangements.',
          'Praca zmianowa w produkcji może oznaczać, że pracownicy zmiany dziennej i nocnej mogą mieszkać w tym samym obiekcie. Podaj, które zmiany mają mieszkać razem i czy ktoś musi spać w dzień. Większy dom może ułatwić wspólne dojazdy, a kilka mieszkań zapewnić lepszy odpoczynek przy różnych godzinach pracy. Zsumuj czynsz, usługi i liczbę pojazdów dla obu wariantów.',
        ),
      ],
    },
  ],
  faq: [
    {
      question: ls('Kan ni ordna boende för arbete på Saab eller Bofors i Karlskoga?', 'Can you arrange housing for work at Saab or Bofors in Karlskoga?', 'Czy możecie zorganizować noclegi do pracy w Saab lub Bofors w Karlskodze?'),
      answer: ls(
        'Ja. Skicka datum, antal personer, hur många separata sovrum ni behöver, skifttider och vilken infart eller vilket område ni ska till. Vi söker i Karlskoga först och därefter i Degerfors om det behövs. Passerrutiner och samlingsplats stämmer ni av med beställaren.',
        'Yes. Send your dates, headcount, how many separate bedrooms you need, shift times and which entrance or area you will be using. We search Karlskoga first, then Degerfors if needed. Confirm access procedures and the assembly point with your client.',
        'Tak. Prześlij terminy, liczbę osób, liczbę potrzebnych oddzielnych sypialni, godziny zmian oraz wjazd lub teren, na który jedziecie. Najpierw szukamy w Karlskodze, a w razie potrzeby w Degerfors. Procedury wejścia i miejsce zbiórki uzgodnij ze zleceniodawcą.',
      ),
    },
    {
      question: ls('Vilka uppgifter om projektet behöver ni?', 'What project details do you need?', 'Jakich informacji o projekcie potrzebujecie?'),
      answer: ls(
        'Bara det som påverkar boendet: datum, antal personer, sovrum, fordon, skifttider och ungefär var arbetsplatsen ligger. Vi behöver inga uppgifter om vad som tillverkas eller byggs. Följ beställarens regler för vad som får delas med externa leverantörer.',
        'Only what affects the housing: dates, headcount, bedrooms, vehicles, shift times and roughly where the worksite is. We do not need details of what is being manufactured or built. Follow your client’s rules on what may be shared with external suppliers.',
        'Tylko to, co wpływa na zakwaterowanie: terminy, liczbę osób, sypialnie, pojazdy, godziny zmian i przybliżone położenie miejsca pracy. Nie potrzebujemy informacji o tym, co jest produkowane lub budowane. Przestrzegaj zasad zleceniodawcy dotyczących udostępniania informacji zewnętrznym dostawcom.',
      ),
    },
    {
      question: ls('Är Degerfors ett alternativ till Karlskoga?', 'Is Degerfors an alternative to Karlskoga?', 'Czy Degerfors to alternatywa dla Karlskogi?'),
      answer: ls(
        'Ja, Degerfors ligger ungefär en mil söder om Karlskoga och har tågstation. Jämför den dagliga körtiden till er infart med kostnaden för ett boende i Karlskoga. För lag utan egen bil behöver transporten lösas innan ni väljer Degerfors.',
        'Yes, Degerfors is about ten kilometres south of Karlskoga and has a railway station. Compare the daily drive to your entrance with the cost of housing in Karlskoga. For teams without their own cars, transport needs to be arranged before choosing Degerfors.',
        'Tak, Degerfors leży około dziesięciu kilometrów na południe od Karlskogi i ma stację kolejową. Porównaj codzienny dojazd do wjazdu z kosztem noclegu w Karlskodze. Dla ekip bez własnych aut transport trzeba zorganizować przed wyborem Degerfors.',
      ),
    },
    {
      question: ls('Kan dag- och nattskift bo i samma hus?', 'Can day and night shifts live in the same house?', 'Czy zmiana dzienna i nocna mogą mieszkać w jednym domu?'),
      answer: ls(
        'Det går, men ange vilka skift som ska bo tillsammans och hur många som behöver eget sovrum. Vi kontrollerar planlösning, antal badrum och hur sovrummen ligger i förhållande till kök och entré. Ibland ger två mindre bostäder bättre vila än ett stort hus.',
        'It is possible, but state which shifts will live together and how many people need a private bedroom. We check the layout, number of bathrooms and how bedrooms are positioned relative to the kitchen and entrance. Two smaller properties sometimes give better rest than one large house.',
        'To możliwe, ale podaj, które zmiany mają mieszkać razem i ile osób potrzebuje własnej sypialni. Sprawdzamy układ, liczbę łazienek oraz położenie sypialni względem kuchni i wejścia. Czasem dwa mniejsze obiekty zapewniają lepszy odpoczynek niż jeden duży dom.',
      ),
    },
  ],
  sources: [
    { title: 'EFN – Hotet mot Saabs guldägg: ”Pressen är monumental”', url: 'https://efn.se/hotet-mot-saabs-guldagg-pressen-ar-monumental' },
    { title: 'TV4 – Explosion av nya jobb i Karlskoga när Försvarsmakten rekordrustar', url: 'https://www.tv4.se/artikel/2lxx0Bk9e268q9c6kjyx23/explosion-av-nya-jobb-i-karlskoga-naer-foersvarsmakten-rekordrustar' },
    { title: 'Nammo – Karlskoga', url: 'https://www.nammo.com/location/karlskoga/' },
    { title: 'Region Örebro län – Uppdaterad fastighetsutvecklingsplan ska forma framtidens sjukhus i Örebro län', url: 'https://via.tt.se/pressmeddelande/4522088/uppdaterad-fastighetsutvecklingsplan-ska-forma-framtidens-sjukhus-i-orebro-lan?lang=sv' },
  ],
  nearby: ['orebro', 'karlstad', 'saffle'],
});
