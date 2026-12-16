// StayOnSite's standard wording from the two Swedish GetAccept previews, 2026-12-15.
// Keep the body on the authenticated CRM route. Only the current draft gets the
// resolved text. Never derive a template by copying a customer's signed document.
import { COMPANY_FACTS } from "@/data/constants";

const coordinator = [
  "Boendekoordinator",
  COMPANY_FACTS.legalName + ", " + COMPANY_FACTS.orgNr,
  "Fogdevreten 14, 171 65 Solna, Sverige",
  "kajsa@stayonsite.se · " + COMPANY_FACTS.phoneDisplay,
].join("\n");

const disputes = `Tvister
Tvister med anledning av detta avtal ska i första hand lösas genom förhandling mellan parterna. Om parterna inte kan enas, ska tvisten avgöras av behörig svensk domstol.`;

const landlord = `${coordinator}

Hyresvärd
{{name}}
{{identity}}
{{postal}}
{{email}} · {{phone}}

Parter och boendekoordinatorns (StayOnSite) roll
Boendekoordinatorn fungerar som mellanhand och upplåter hyresobjektet vidare till tredje part inom ramen för sin verksamhet. Boendekoordinatorn agerar inte som hyresvärd i förhållande till tredje man enligt hyreslagen (12 kap. jordabalken).

Hyresobjekt
{{address}}

Hyrestid
{{period}}

Hyra och betalningsvillkor
Månadshyra i SEK • {{rent}}
Hyra betalas av boendekoordinatorn månadsvis i förskott enligt detta avtal. Betalning ska vara hyresvärden tillhanda senast på överenskommet förfallodatum och till av hyresvärden anvisat konto eller betalningssätt.

Skickdokumentation före tillträde
Det åligger hyresvärden att, omedelbart före hyresgästens tillträde, genom daterade fotografier och/eller videoinspelning dokumentera fastighetens och inventariernas skick. Dokumentationen ska omfatta samtliga relevanta delar av objektet samt eventuella befintliga skador, brister eller tecken på slitage. Har sådan dokumentation inte upprättats före tillträdet, äger hyresvärden inte rätt att framställa krav mot hyresgästen efter hyrestidens utgång avseende skador, brister eller slitage, såvida hyresvärden inte på annat tydligt och tillförlitligt sätt kan styrka att dessa uppkommit under hyresförhållandet.

Deposition och slutkontroll
Deposition i SEK • {{deposit}}
Hyresvärden ska genomföra inspektion och slutkontroll av hyresobjektet senast inom två (2) dagar från det att hyresperioden har upphört och hyresobjektets tillhörande nycklar har återlämnats. Eventuella krav avseende skador eller brister ska framställas skriftligen till boendekoordinatorn senast i samband med, eller inom samma tvådagarsfrist som slutkontrollen ska ha genomförts. Kraven ska vara specificerade och, där så är tillämpligt, styrkas genom dokumentation. Om inga skriftliga krav framställs inom angiven tid ska hyresobjektet anses godkänt i sin helhet.
I de fall deposition har erlagts och hyresobjektet godkänts, eller inga giltiga krav framställts inom angiven tid, ska depositionen återbetalas i sin helhet senast fem (5) dagar efter genomförd slutkontroll. Depositionen får endast tas i anspråk för skador som kan styrkas och som uppkommit under hyresförhållandet genom hyresgästens uppsåt eller vårdslöshet. Normalt slitage, åldrande, tidigare befintliga brister eller hyresvärdens underlåtenhet att uppfylla sina skyldigheter enligt avsnittet om skickdokumentation före tillträde berättigar inte till avdrag från depositionen.
Hyresvärdens underlåtenhet att genomföra slutkontroll eller att framställa skriftliga krav inom angiven tid ska medföra att hyresobjektet anses godkänt och, i förekommande fall, att erlagd deposition ska återbetalas i sin helhet enligt ovan. Vid utebliven eller försenad återbetalning av deposition äger boendekoordinatorn rätt att, utan föregående betalningspåminnelse, vidta indrivningsåtgärder, innefattande men inte begränsat till inkassoförfarande och ansökan om betalningsföreläggande hos Kronofogdemyndigheten. Hyresvärden ska i sådant fall ersätta boendekoordinatorn för samtliga skäliga kostnader som uppkommer i samband därmed.

Slutstädning
Slutstädning av hyresobjektet bokas och ombesörjs av boendekoordinatorn, om inte annat skriftligen överenskommits. Hyresvärden ska bereda tillträde till hyresobjektet i den omfattning som krävs för att slutstädning och slutkontroll ska kunna genomföras inom två (2) dagar efter hyresperiodens upphörande och återlämnande av nycklar.

Driftkostnader och tilläggstjänster
Medlemsavgifter till bostadsrättsförening, samfällighet eller motsvarande, samt fastighetsrelaterade avgifter och skatter, bekostas av hyresvärden och ersätts inte av boendekoordinatorn.
{{utilities}}

Inventarier och möbler
{{furniture}}
{{linen}}

Betalningsuppgifter
Hyresvärden ska ange de betalningsuppgifter som ska användas för hyresbetalning.

Försäkring
Hyresvärden svarar för att bekosta tillämplig försäkring (bostadsrätts-/hem-/villaförsäkring) av objektet och dess tillhörande lösören. Hyresgästen bekostar eventuell försäkring av sina egna lösören.

Tillsyn och ansvar
Boendekoordinatorn ansvarar inte för löpande tillsyn, övervakning eller omvårdnad av hyresobjektet eller boende, annat än vad som uttryckligen följer av detta avtal. Hyresvärden ansvarar för fastighetens skick, funktion och säkerhet i enlighet med gällande lag och detta avtal.

Hyresvärdens ansvar
Hyresvärden förbinder sig att tillhandahålla hyresobjektet i avtalat skick och ansvarar för drift, underhåll samt tekniska fel som uppstår under hyresperioden. Hyresvärden ska utan dröjsmål vidta nödvändiga åtgärder och stå för kostnader hänförliga till sådana fel. Hyresvärden ansvarar för att erforderlig utrustning för brand- och personsäkerhet finns i hyresobjektet i enlighet med gällande regler. Vid behov av tillträde till hyresobjektet ska boendekoordinatorn underrättas i god tid och lämna sitt godkännande, såvida inte åtgärden är nödvändig för att avvärja akut skada eller säkerhetsrisk. I sådant fall ska boendekoordinatorn underrättas snarast möjligt.

Skick, funktion och väsentliga brister
Hyresvärden ansvarar för att hyresobjektet vid tillträdet och under hyresperioden är i gott, säkert, hygieniskt och fullt brukbart skick samt lämpligt för boende. Hyresobjektet ska uppfylla normal boendestandard och samtliga grundläggande funktioner, installationer, vitvaror och inventarier som ingår i uthyrningen ska fungera. Hyresvärden ska före tillträde fylla i och underteckna StayOnSites checklista för inflyttningskontroll. Checklistan utgör bilaga till detta avtal.
Om hyresobjektet har brister som påverkar hälsa, säkerhet, boendemiljö eller möjligheten att nyttja bostaden för avsett ändamål, ska hyresvärden utan dröjsmål avhjälpa bristerna. Om bristen är väsentlig, inte avhjälps skyndsamt, eller medför att boendekoordinatorns kund eller boende inte skäligen kan kvarbo i hyresobjektet, har boendekoordinatorn rätt att säga upp avtalet till omedelbart upphörande utan skyldighet att betala ytterligare hyra, uppsägningstidsersättning, skadestånd eller annan ersättning till hyresvärden. Boendekoordinatorn har även rätt till skälig hyresnedsättning och ersättning för skäliga kostnader som uppkommer till följd av bristen, i den mån bristen beror på hyresvärden eller på förhållanden som hyresvärden ansvarar för.

Hyresnedsättning
Om hyresvärden utför eller låter utföra underhåll, renovering eller annat arbete som påverkar hyresobjektets användbarhet, tillgänglighet eller boendemiljö, har boendekoordinatorn rätt till skälig nedsättning av hyran under den tid påverkan består. Sådana åtgärder ska, om de inte är nödvändiga för fastighetens drift eller säkerhet, i förväg godkännas av boendekoordinatorn.

Sekretess- och konkurrensklausul
Uppgifter om boendekoordinatorns verksamhet, kunder, hyresgäster, hyresvillkor och andra affärsförhållanden som hyresvärden får del av genom detta avtal ska behandlas konfidentiellt och får inte röjas till tredje part utan boendekoordinatorns skriftliga medgivande. Hyresvärden förbinder sig att inte, under avtalstiden och under tolv (12) månader efter avtalets upphörande, direkt eller indirekt ingå hyresavtal eller annat nyttjandeavtal avseende hyresobjektet med boendekoordinatorns kunder eller slutkunder utan boendekoordinatorns skriftliga godkännande. Vid överträdelse av denna bestämmelse ska hyresvärden utge vite motsvarande tre (3) månadshyror enligt detta avtal. Vitet utgår oberoende av om faktisk skada kan styrkas.

${disputes}

Avtalets ikraftträdande
Detta avtal gäller endast under förutsättning att boendekoordinatorns slutkund undertecknar separat avtal med boendekoordinatorn avseende hyresobjektet. Avtalet blir bindande först när sådan signering har skett. Fram till dess har boendekoordinatorn inget ansvar för hyra, tillträde eller annan fullgörelse enligt avtalet. Om sådan signering inte sker senast på startdatumet för uthyrning av hyresobjektet enligt detta avtal, upphör avtalet automatiskt att gälla utan rätt till ersättning, skadestånd eller annat anspråk för någondera parten. Boendekoordinatorn ska skriftligen meddela hyresvärden utfallet så snart besked föreligger. Från och med avtalets ikraftträdande ersätter detta avtal samtliga tidigare muntliga och skriftliga överenskommelser mellan parterna avseende hyresobjektet.

Personuppgifter
Boendekoordinatorn behandlar personuppgifter i den utsträckning som är nödvändig för att administrera hyresförhållandet och fullgöra sina skyldigheter enligt detta avtal, i enlighet med gällande dataskyddslagstiftning.`;

const tenant = `${coordinator}

Hyresgäst
{{name}}
{{identity}}
{{postal}}
{{email}} · {{phone}}

Parter och boendekoordinatorns (StayOnSite) roll
Boendekoordinatorn fungerar som mellanhand och vidareförmedlar boendet från hyresvärd eller fastighetsägare och agerar inte som part i hyresförhållandet. Boendekoordinatorn är inte juridisk hyresvärd enligt hyreslagen (JB 12 kap). Boendekoordinatorn ansvarar inte för skador eller olägenheter som uppstår på grund av omständigheter utanför dennes kontroll, såsom vattenskador, elavbrott, byggnation eller återkallande av uthyrningstillstånd. Vid akuta problem ska boendekoordinatorn skyndsamt söka lösning eller ersättningsboende.

Hyresobjekt
{{address}}

Hyrestid
{{period}}

Hyra och betalningsvillkor
Månadshyra i SEK • {{rent}}
Hyra och övriga avtalade avgifter ska betalas månadsvis i förskott mot faktura och vara boendekoordinatorn tillhanda senast på fakturans förfallodag. Hyresgästens betalningsskyldighet är ovillkorlig och gäller oavsett om hyresgästen i sin tur har erhållit betalning från kund, uppdragsgivare, arbetsgivare, entreprenör, koncernbolag eller annan tredje part. Vid försenad betalning har boendekoordinatorn rätt att debitera dröjsmålsränta enligt räntelagen samt, i den utsträckning som följer av lag, påminnelseavgifter, inkassokostnader och skäliga administrativa kostnader. Om hyra eller annat förfallet belopp förblir obetalt mer än sju (7) kalenderdagar efter förfallodagen utgör detta ett väsentligt avtalsbrott. Boendekoordinatorn har då rätt, men inte skyldighet, att säga upp avtalet till omedelbart upphörande genom skriftligt meddelande till hyresgästen. Uppsägning på grund av betalningsdröjsmål befriar inte hyresgästen från ansvar för förfallna belopp, ränta, avgifter, kostnader eller ersättning för skada som uppkommit till följd av betalningsdröjsmålet eller annat avtalsbrott.

Deposition
Deposition i SEK • {{deposit}}
Depositionen utgör säkerhet för hyresgästens fullgörande av samtliga förpliktelser enligt detta avtal. Depositionen återbetalas inom sju (7) dagar efter slutkontroll av boendet, med avdrag för obetalda belopp, skador utöver normalt slitage, städkostnader eller andra belopp som hyresgästen ansvarar för enligt avtalet. Om depositionen inte täcker sådana belopp kvarstår hyresgästens betalningsansvar för mellanskillnaden, vilken faktureras separat eller tas upp på slutfaktura och ska betalas enligt avtalets betalningsvillkor.

Sängkläder och handdukar
{{linen}}

Driftkostnader och tilläggstjänster
{{utilities}}

Inventarier och möbler
{{furniture}}

Kontaktperson
{{contact}}
Hyresgästen ombeds att ange en kontaktperson som kan kontaktas vid praktiska frågor rörande boendet, exempelvis vid behov av tillträde samt för mottagande av praktiska instruktioner avseende värme, vatten och liknande. Kontaktpersonen behöver inte vara avtalspart och har inget juridiskt ansvar enligt detta avtal.

Fakturering
Fakturamejl • {{invoice}}
Ändring av fakturamejl ska meddelas skriftligen senast 10 dagar före nästa fakturering.

Slutstädning
Slutstädning bokas alltid av boendekoordinatorn, om inte annat skriftligen överenskommits. Kostnaden för slutstädning debiteras hyresgästen på slutfakturan eller avräknas mot eventuell deposition. Vid utflyttning ska hyresobjektet vara utrymt och lämnas i ordnat skick. Samtliga sopor ska avlägsnas och kyl, frys, skafferi och skåp ska tömmas. Inga personliga tillhörigheter får lämnas kvar i hyresobjektet. Om hyresobjektet inte lämnas utrymt och i ordnat skick enligt ovan, har boendekoordinatorn rätt att vidta nödvändiga åtgärder och debitera hyresgästen för samtliga kostnader som uppkommer, inklusive men inte begränsat till extra städning, bortforsling av sopor och hantering av kvarlämnade tillhörigheter.

Försäkring
Hyresgästen ansvarar för att teckna och bekosta giltig hemförsäkring som omfattar egen egendom, ansvarsskydd och eventuellt rättsskydd. Hyresgästen är medveten om att utebliven försäkring kan medföra fullt personligt betalningsansvar för samtliga kostnader som annars hade kunnat ersättas genom försäkringsbolag.

Omvårdnad och tillsyn
Hyresgästen förbinder sig att vårda hyresobjektet väl och att använda det på ett fackmässigt och aktsamt sätt. Hyresgästen ska utan dröjsmål underrätta boendekoordinatorn om skador, brister eller andra förhållanden i hyresobjektet som kan medföra skada eller olägenhet. Hyresgästen ansvarar för skador som uppkommer genom vårdslöshet eller försummelse av hyresgästen eller dennes personal, uppdragstagare, gäster eller annan som vistas i hyresobjektet med hyresgästens samtycke. Kommunikation rörande drift och underhåll ska ske skriftligt mellan hyresgäst och boendekoordinator, såvida inte annat skriftligen överenskommits med hyresvärden.

Ordningsregler och andrahandsuthyrning
Hyresgästen ansvarar för att hyresobjektet nyttjas i enlighet med fastighetens ordningsregler samt gällande lagar och föreskrifter, även av hyresgästens gäster. Hyresgästen får inte utan boendekoordinatorns skriftliga medgivande hyra ut hyresobjektet i andra hand eller på annat sätt upplåta nyttjanderätten till tredje part. Överträdelse utgör ett väsentligt avtalsbrott och ger boendekoordinatorn rätt att säga upp avtalet till omedelbart upphörande samt att debitera ett avtalsvite motsvarande en (1) månadshyra.

Utflyttning och nycklar
Hyresgästen ska vid utflyttning lämna hyresobjektet i väl rengjort skick, se avsnittet om slutstädning. Samtliga nycklar ska återlämnas enligt boendekoordinatorns instruktion senast vid dagen för utflyttning, oavsett om nycklarna tillhandahållits av hyresvärden eller anskaffats av hyresgästen. Vid förlust av nyckel, eller om nyckel inte återlämnas, ansvarar hyresgästen för samtliga kostnader som uppkommer till följd av låsbyte och framtagande av nya nycklar. Boendekoordinatorn avgör om låsbyte är nödvändigt av säkerhetsskäl.

Särskilda bestämmelser
Rökning är förbjuden i fastigheten.
Husdjur får inte vistas i fastigheten.
Ytterskor ska tas av vid entrén och får inte användas inomhus.
Hyresgästen ska följa gällande ordningsregler och särskilda bestämmelser för det aktuella boendet och fastigheten.
Vid överträdelse som medför skada, olägenhet, extra städning, sanering eller annat åtgärdsbehov har boendekoordinatorn rätt att debitera hyresgästen för samtliga uppkomna kostnader, inklusive men inte begränsat till sanering, rengöring, reparationer och eventuella följdkostnader.

Sekretess- och konkurrensklausul
Hyresavtalet samt uppgifter rörande hyresförhållandet är konfidentiella gentemot tredje part. Hyresgästen åtar sig att inte, under hyresförhållandet och under tolv (12) månader efter dess upphörande, direkt eller indirekt kringgå boendekoordinatorn genom att ingå avtal avseende hyresobjektet eller motsvarande boende med hyresvärd, fastighetsägare eller annan part som boendekoordinatorn anvisat, utan boendekoordinatorns skriftliga medgivande. Vid överträdelse utgår vite motsvarande tre (3) månadshyror. Vite ska erläggas oberoende av om hyresförhållande faktiskt kommer till stånd med tredje part.

${disputes}

Avtalets giltighet
Avtalet träder i kraft först efter att hyresgästen godkänts av hyresvärden. Om sådant godkännande inte erhålls ska avtalet anses ogiltigt och upphöra utan vidare åtgärd mellan parterna. Från och med avtalets ikraftträdande ersätter detta avtal samtliga tidigare muntliga och skriftliga överenskommelser mellan parterna avseende hyresobjektet. Hyresgästen samtycker till att boendekoordinatorn behandlar personuppgifter som är nödvändiga för att administrera hyresförhållandet, i enlighet med gällande dataskyddslagstiftning.`;

export const leases = { landlord, tenant };
