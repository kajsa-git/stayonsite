export type Party = "landlord" | "tenant";
type Term = { title: string; check: string; party?: Party; sv: string; en: string };

// Optional drafting aids, never appended automatically. Keep real cases,
// counterparties, internal pricing and previous tenants out of this module.
export const terms: Term[] = [
  {
    title: "Avtalspart och behörighet",
    party: "landlord",
    check: "Kontrollera ägare, fullmakt och rätt att hyra ut. Om det krävs tillstånd, kontrollera även om det omfattar företagsboende, byte av boende och hela perioden.",
    sv: "Uthyrningsrätt\nUthyrare är [[namn eller bolag och organisationsnummer]]. [[Namn]] undertecknar i egenskap av [[roll och behörighet]]. Rätten att upplåta bostaden för [[användning och boendegrupp]] grundas på [[underlag, giltighetstid och eventuella begränsningar]]. Uthyraren meddelar StayOnSite om förutsättningarna ändras.",
    en: "Authority to let\nThe landlord is [[name or entity and registration number]]. [[Name]] signs as [[role and authority]]. The right to let the property for [[use and occupants]] is based on [[supporting documents, validity and restrictions]]. The landlord will inform StayOnSite of any changes.",
  },
  {
    title: "Avtalspart och beställare",
    party: "tenant",
    check: "Kontrollera juridisk person, firmatecknare eller fullmakt, fakturamottagare och inköpsorder. Skilj på den som bor, den som beställer och den som får godkänna kostnader.",
    sv: "Avtalspart och fakturering\nHyresgäst är [[namn eller bolag, registreringsnummer och land]]. [[Namn och roll]] företräder hyresgästen. Praktisk kontakt är [[namn och kontaktväg]]. Tillägg får beställas av [[behörig person eller funktion]]. Fakturor skickas till [[adress]] med [[referens och krav på inköpsorder]].",
    en: "Contracting party and billing\nThe tenant is [[name or company, registration number and country]]. [[Name and role]] represents the tenant. The site contact is [[name and contact details]]. Extras may be ordered by [[authorised person or role]]. Invoices go to [[address]] with [[reference and purchase order requirements]].",
  },
  {
    title: "Tillträde och leverans",
    party: "landlord",
    check: "Är bostaden faktiskt ledig och klar? Ange vad som gäller om tidigare boende inte har flyttat ut. Skilj mellan tidig nyckelöverlämning, tillträde och hyresstart.",
    sv: "Tillträde\nUthyraren lämnar [[adress och enhet]] utrymd, städad och utrustad enligt [[inventarielista och datum]] den [[datum och klockslag]]. Parterna dokumenterar skick, mätarställning och överlämnade nycklar vid tillträdet. Hyra börjar löpa [[tidpunkt och villkor]]. Vid försenat eller uteblivet tillträde gäller [[kontakt, åtgärd, ny tid och hantering av förskott]].",
    en: "Handover\nThe landlord hands over [[address and unit]] vacant, clean and equipped in accordance with [[dated inventory]] on [[date and time]]. The parties record the condition, meter readings and keys at handover. Rent starts [[date and conditions]]. If access is delayed or unavailable, the parties agree on [[contact, remedy, revised date and advance payments]].",
  },
  {
    title: "Projektstart och avbokning",
    party: "tenant",
    check: "Skilj en preliminär reservation från en bindande bokning. Stäm av projektförsening, återuthyrning och eventuell kreditering för varje adress.",
    sv: "Projektperiod\nBokningen för [[adress och enhet]] blir bindande [[när och på vilka villkor]]. Tillträde sker [[datum och tid]]. Vid uppskjuten projektstart, avbokning eller tidigare avflytt gäller [[besked, tidsfrister och ekonomisk hantering]]. Vid återuthyrning under samma period gäller [[hur eventuell kreditering beräknas och redovisas]].",
    en: "Project period\nThe booking for [[address and unit]] becomes binding [[when and on what conditions]]. Access starts [[date and time]]. If the project is postponed, cancelled or vacated early, [[notice, deadlines and financial terms]] apply. If the property is re-let during the same period, [[how any credit is calculated and reported]] applies.",
  },
  {
    title: "Hyrestid och uppsägning",
    check: "Välj en beräkningsregel per adress. Skilj kalenderdagar från hela månader. Kontrollera mot övrig text, bilagor, tvingande regler och det andra avtalet i affären.",
    sv: "Hyrestid och uppsägning\nFör [[adress]] gäller [[avtalstid och eventuell förlängning]]. Uppsägning lämnas [[sätt och mottagare]]. Fristen är [[antal och tidsenhet]] från [[startpunkt]]. Vid uppsägning den [[exempeldatum]] blir sista hyresdag [[datum]]. Nycklar återlämnas [[tid och plats]]. Sista betalningsgrundande dag är [[datum eller beräkningsregel]].",
    en: "Term and notice\nFor [[address]] the term is [[period and renewal conditions]]. Notice is given via [[method and recipient]]. The notice period is [[number and unit]] from [[starting point]]. For example, notice on [[date]] means the last rental day is [[date]]. Keys are returned [[time and place]]. Rent is payable through [[date or calculation rule]].",
  },
  {
    title: "Hyra, tillägg och betalning",
    check: "Gäller priset hela huset, reserverade platser eller faktiska nätter? Ange eventuell minimitid, fördelning av påbörjad månad, moms och vem som får beställa extra tjänster. Kontrollera att mottagaren bara ser sitt avtalade pris.",
    sv: "Hyra och betalning\nFör [[adress och enhet]] är hyran [[belopp, valuta, momshantering och prisgrund]]. För del av period, tomma platser och överlappande personalbyten gäller [[beräkningsregel]]. Betalning sker [[tidpunkt, sätt och referens]]. Följande tjänster ingår [[lista]]. För tilläggsbeställningar dokumenterar parterna omfattning, pris och godkännande före beställningen.",
    en: "Rent and payment\nRent for [[address and unit]] is [[amount, currency, VAT treatment and pricing basis]]. Partial periods, unused beds and overlapping shifts are charged according to [[calculation rule]]. Payment is due [[when, method and reference]]. Included services are [[list]]. The parties record the scope, cost and approval of extra services before placing an order.",
  },
  {
    title: "Antal boende och parkering",
    check: "Ange högsta samtidiga antal per bostad. Skilj dagsbesök från övernattning och personalrotation. Kontrollera särskilt husvagn, släp, laddning och större arbetsfordon.",
    sv: "Boende och parkering\nPå [[adress]] får högst [[antal]] personer övernatta samtidigt. För personalbyten och gäster gäller [[rutiner]]. Parkeringen omfattar [[antal platser och tillåtna fordon]]. För husvagn, övernattning i fordon och laddning gäller [[villkor]]. Ändringar av antal eller användning och eventuella kostnader ska avtalas skriftligen i förväg.",
    en: "Occupancy and parking\nAt [[address]], no more than [[number]] people may stay overnight at the same time. Staff rotations and guests are subject to [[arrangements]]. Parking includes [[spaces and permitted vehicles]]. Caravans, overnight stays in vehicles and charging are subject to [[terms]]. Changes in use, occupancy or related charges must be agreed in writing in advance.",
  },
  {
    title: "Rum, sängar och utrustning",
    check: "Specificera riktiga sängar, bäddsoffor, låsta rum, wifi, kök, tvätt, sänglinne och möbler. Beskriv det som måste vara klart före inflyttning.",
    sv: "Bostad och utrustning\nTillgängliga rum är [[rum och sovrum]]. Undantagna utrymmen är [[utrymmen]]. Sovplatserna består av [[sängar per rum, typ och mått]]. I övrigt ingår [[utrustning och tjänster]]. [[Ansvarig]] ordnar [[komplettering]] senast [[datum]]. Möbler som tillförts separat hämtas av [[ansvarig och tid]].",
    en: "Rooms and equipment\nAvailable rooms are [[rooms and bedrooms]]. Excluded areas are [[areas]]. Sleeping arrangements are [[bed types, dimensions and placement]]. Included equipment and services are [[list]]. [[Responsible party]] provides [[additions]] by [[date]]. Separately supplied furniture will be collected by [[party and time]].",
  },
  {
    title: "El och driftskostnader",
    check: "Är el inkluderad, begränsad i kWh eller begränsad i kronor? Kontrollera tillämpliga regler innan rörlig debitering. Ange bara en modell och stryk motstridiga standardvillkor.",
    sv: "El och drift\nI hyran ingår [[driftsposter]]. För el gäller [[omfattning, enhet och period]]. Eventuell separat kostnad beräknas enligt [[mätare, avläsningsdatum, pris, avgifter, skatt och del av månad]]. Underlag lämnas [[hur och när]].",
    en: "Utilities\nRent includes [[utilities]]. Electricity is covered as follows for each billing period: [[scope, unit and period]]. Any separate charge is calculated using [[meter, reading dates, rate, fees, tax and partial months]]. Supporting records are provided [[how and when]].",
  },
  {
    title: "Städning och utflyttning",
    check: "Välj egen slutstädning eller bokad tjänst. Skilj den löpande städningen från flyttstädning, tvätt och extra åtgärder. Ange vem som får godkänna städningen.",
    sv: "Städning och nycklar\nFöre avflyttning ska [[moment för städning, sopor och tvätt]] vara utförda. [[Ansvarig]] ordnar slutstädning enligt [[omfattning, pris och betalningsansvar]]. [[Ansvarig]] kontrollerar resultatet [[tidpunkt]]. Brister dokumenteras och hanteras enligt [[möjlighet att rätta och underlag för merkostnad]]. [[Antal]] nycklar och taggar lämnas [[plats, mottagare och tid]].",
    en: "Cleaning and keys\nBefore departure, [[cleaning, waste and laundry tasks]] must be completed. [[Party]] arranges final cleaning under [[scope, price and payment responsibility]]. [[Party]] checks the result [[when]]. Issues are documented and handled under [[opportunity to remedy and evidence for additional costs]]. [[Number]] keys and fobs are returned [[where, to whom and when]].",
  },
  {
    title: "Deposition och avräkning",
    check: "Ange om depositionen är ny eller överförd. Specificera vad som får dras av, avtalad hantering av sista hyran och när ostridigt belopp betalas tillbaka.",
    sv: "Deposition och slutavräkning\nDepositionen för [[adress]] är [[belopp och valuta]]. [[Betalare]] betalar till [[mottagare]] enligt [[datum, referens och eventuell tidigare betalning]]. Depositionen avser [[säkerhetens omfattning]]. För sista hyran gäller [[betalningssätt]]. Avdrag specificeras per post med datum, belopp, grund och underlag. Ostridigt belopp återbetalas till [[mottagare]] senast [[frist och startpunkt]]. Tvistiga poster hanteras enligt [[rutin och tidsplan]].",
    en: "Deposit and settlement\nThe deposit for [[address]] is [[amount and currency]]. [[Payer]] pays [[recipient]] under [[date, reference and any prior payment]]. It secures [[scope]]. Final rent is paid [[method]]. Each deduction must state its date, amount and basis with supporting evidence. The undisputed balance is returned to [[recipient]] by [[deadline and starting point]]. Disputed items are handled under [[procedure and timing]].",
  },
  {
    title: "Skador, inventarier och besiktning",
    check: "Planera före- och efterbilder, slutkontroll med fungerande tillträde och tidsfrist för synliga brister. Skilj skador från normalt slitage. Kontrollera försäkringsskyddet.",
    sv: "Skick och slutkontroll\nSkick, antal inventarier och befintliga brister dokumenteras vid tillträde och avflyttning i daterade protokoll med bilder. [[Ansvarig]] ordnar tillträde för slutkontroll [[tid]]. Avvikelser rapporteras till [[kontakt och tidsfrist]]. Ett ersättningskrav ska skilja skada från normalt slitage och ange berörd post, händelse, fotounderlag och specificerad kostnad.",
    en: "Condition and inspection\nThe parties record condition, inventory counts and existing defects in dated reports with photos at handover and departure. [[Party]] arranges access for the final inspection [[when]]. Issues are reported to [[contact and deadline]]. Claims must distinguish damage from ordinary wear and include the affected item, incident, photographs and an itemised cost.",
  },
  {
    title: "Fel, snöröjning och underhåll",
    party: "landlord",
    check: "Ange vem som tar emot akuta fel, reservkontakt vid låsproblem och hur bostaden kan användas under åtgärd. Fördela snöröjning, sandning, trädgård och sopor.",
    sv: "Fel och underhåll\nFel anmäls till [[kontakt]] och akuta fel till [[jour och reservkontakt]]. Uthyraren återkopplar [[tidsfrist]] och ansvarar för [[åtgärder och tillfällig lösning]]. Utförd åtgärd bekräftas [[hur]]. För avfall, trädgård, snöröjning, sandning och redskap gäller [[ansvarsfördelning]].",
    en: "Maintenance and repairs\nReport issues to [[contact]] and urgent issues to [[emergency and backup contacts]]. The landlord responds within [[time]] and is responsible for [[repairs and interim arrangements]]. Completion is confirmed [[how]]. Responsibility for waste, grounds, snow removal, gritting and equipment is divided as follows: [[responsibilities]].",
  },
  {
    title: "Fel och information till personal",
    party: "tenant",
    check: "Säkerställ att även ny personal får husregler och besked om avstängda ytor. Ange vem som får beställa åtgärder och vart fel anmäls.",
    sv: "Information och felanmälan\nHyresgästen ger varje ny boende [[husregler, avfallsrutiner och kontaktuppgifter]]. [[Avstängd yta eller utrustning]] får användas först efter klartecken från [[ansvarig]]. Fel rapporteras till [[kontakt och jour]] med adress, tidpunkt och beskrivning. För beställning av åtgärder gäller [[behörighet och rutin vid akuta fel]].",
    en: "Occupant information and reporting\nThe tenant gives every new occupant [[house rules, waste procedures and contact details]]. [[Restricted area or equipment]] may only be used after clearance by [[responsible party]]. Report issues to [[contact and emergency number]] with address, time and a description. Repairs are ordered under [[authority and emergency process]].",
  },
  {
    title: "Förlängning eller ändring",
    check: "Identifiera exakt grundavtal, bostad, tidigare tillägg och ändrade punkter. Kontrollera vilka uppsägningstider och kostnader som gäller efter ändringen.",
    sv: "Ändring av befintligt avtal\nDetta tillägg gäller [[avtals-ID, datum, parter och adress]]. Från [[datum]] ersätts [[punkt och tidigare tillägg]] med följande lydelse.\n[[Ny lydelse och eventuell ny slutdag]]\nI övrigt gäller [[identifierade villkor och tillägg]] oförändrade.",
    en: "Amendment\nThis amendment concerns [[agreement ID, date, parties and address]]. From [[date]], the following wording replaces [[clause and previous amendments]].\n[[New wording and any revised end date]]\nAll other provisions of [[identified terms and amendments]] remain unchanged.",
  },
];
