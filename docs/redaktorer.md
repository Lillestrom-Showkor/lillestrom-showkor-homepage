# Veiledning for redaktører

Denne veiledningen er for dere som skriver innlegg og endrer innhold på hjemmesiden i publiseringsverktøyet (CMS-et) på [lillestromshowkor.no/admin](https://lillestromshowkor.no/admin). Hjelpeteksten under hvert felt sier kort hva som skal stå der. Her står reglene og unntakene som ikke får plass der.

## Kom i gang

Du logger inn med «Sign In Using Access Token» og en egen GitHub-token. Du må ha skrivetilgang til repoet. Slik lager du tokenen:

1. Åpne [denne lenken](https://github.com/settings/personal-access-tokens/new?name=Lillestr%C3%B8m%20Showkor%20CMS&description=Innlogging%20i%20CMS-et%20p%C3%A5%20%2Fadmin&target_name=Lillestrom-Showkor&expires_in=366&contents=write&pull_requests=write). Den fyller ut navn, organisasjonen `Lillestrom-Showkor`, ett års varighet og tilgangene CMS-et trenger. Ikke bruk lenken i CMS-et: den velger din egen konto, og tilgangene forsvinner hvis du bytter.
2. Under «Repository access», velg «Only select repositories» og repoet `Lillestrom-Showkor/lillestrom-showkor-homepage`.
3. Trykk «Generate token», kopier tokenen og lim den inn i CMS-et.

CMS-et følger språket i nettleseren. Er det ikke på norsk, velg Norsk bokmål under Settings i kontomenyen (bildet ditt øverst til høyre).

## Fra utkast til publisert

Hver endring du lagrer, blir et utkast (en egen gren og pull request på GitHub). Noen må godkjenne det før det publiseres. Når det er publisert, bygges siden på nytt, og endringen vises etter noen minutter.

Før et utkast kan publiseres, sjekker GitHub at alt er i orden. Se [Hva sjekkene stopper](#hva-sjekkene-stopper) for det vanligste som stopper publiseringen.

## Innlegg

- **Dato:** Bruk dagens dato. Innlegget vises med en gang det er publisert, så en dato frem i tid stopper publiseringen.
- **Fremhevet bilde** vises øverst i innlegget, i oversikten på Aktuelt og forsiden, og når innlegget deles. Uten fremhevet bilde brukes det første bildet i teksten, men da vises ikke noe bilde øverst i innlegget. Har innlegget ingen bilder i det hele tatt, brukes bildet under «Aktuelt» → «Bilde for innlegg uten bilder» (nå logoen).
- **Bildebeskrivelse** forteller hva bildet viser, for dem som ikke ser det. Google bruker den også. Uten beskrivelse brukes tittelen.
- **Arrangementer:** Velg konsertene eller de åpne øvelsene innlegget forteller om. Da kan Google vise dem med dato og sted i søkeresultatene. Finnes ikke arrangementet ennå, kan du lage det fra innlegget, og det lagres sammen med innlegget.
- Det første avsnittet i teksten blir utdraget som vises i lister og når innlegget deles.
- **YouTube-videoer** settes inn med «YouTube-video» i Sett inn-menyen. Lim inn lenken til videoen.
- **Bildegallerier** settes inn med «Bildegalleri» i Sett inn-menyen. Under «Velg flere bilder» kan du velge eller laste opp mange bilder på én gang. De legges til under «Bilder» uten beskrivelse, så husk å skrive en for hvert bilde: et bilde uten beskrivelse stopper publiseringen.

### Innlegget på forsiden

Forsiden viser det nyeste innlegget som ikke har gått ut. Et innlegg vises på forsiden til og med:

1. datoen i «Vises på forsiden til og med», hvis den er fylt ut
2. ellers dagen for det siste arrangementet innlegget er koblet til, som er etter innleggets dato
3. ellers 90 dager etter innleggets dato

Arrangementer samme dag som innlegget eller tidligere teller ikke. Et innlegg skrevet etter en konsert, også samme kveld, vises derfor i 90 dager, eller til et nyere innlegg tar over. Som regel kan feltet stå tomt.

Forsiden lages på nytt én gang i døgnet, så et innlegg kan bli stående opptil et døgn etter at det har gått ut.

## Arrangementer

Konserter, åpne øvelser og andre arrangementer ligger under «Arrangementer». Navn, sted, beskrivelse, bilde, priser og billetter skrives én gang for hele arrangementet.

### Forestillinger

Et arrangement har én eller flere forestillinger, for eksempel kl. 15 og kl. 19 samme dag. Legg dem inn i tidsrekkefølge.

- Sted, billetter og priser gjelder alle forestillingene, med mindre en forestilling har sitt eget.
- **Annet sted:** Er en forestilling et annet sted, fyll ut hele stedet på forestillingen. Ingen av feltene hentes fra arrangementets sted.
- **Egen billettlenke** og **Eget billettsalg:** Bare hvis denne forestillingen selges et annet sted, eller er utsolgt når de andre ikke er det. Tomt betyr det samme som arrangementet.
- Har forestillingene ulikt program, ulike priser eller ulik plakat, lag heller et nytt arrangement for hver.
- To forestillinger med samme starttid og sted stopper publiseringen, fordi den trolig er lagt inn to ganger.

Fyll gjerne ut «Slutter» når du vet sluttiden: den vises på arrangementets side, og Google ber om den.

En forestilling er over når sluttiden er passert, eller ved midnatt etter startdagen hvis den ikke har sluttid. Når den siste er over, flyttes arrangementet til «Tidligere arrangementer». Det kan ta opptil et døgn.

### Klokkeslett ikke bestemt ennå

Er datoen klar, men ikke klokkeslettet, kryss av for «Klokkeslett ikke bestemt ennå» og velg datoen med et hvilket som helst klokkeslett. Siden viser da «klokkeslett kommer», og Google får bare datoen. Er «Slutter» fylt ut, teller bare datoen der også, så du kan la sluttiden stå. Fjern krysset og rett klokkeslettet når det er klart.

### Billettsalg

«Billettsalg» sier mer om billettene enn billettlenken:

| Billettsalg             | Billettlenke   | Priser         | Siden viser                                                 |
| ----------------------- | -------------- | -------------- | ----------------------------------------------------------- |
| (tomt)                  | valgfri        | valgfrie       | Knappen «Kjøp billetter» hvis det er en lenke               |
| Kjøpes på stedet        | valgfri        | valgfrie       | «Kjøpes på stedet», eller «på nett eller på stedet»         |
| Ingen billett nødvendig | **må stå tom** | **må stå tom** | «Ingen billett nødvendig»                                   |
| Utsolgt                 | valgfri        | valgfrie       | «Utsolgt». Knappen og prisene skjules.                      |
| Ingen billettsalg       | **må stå tom** | **må stå tom** | Ingenting i listen, og «Selges ikke» på arrangementets side |

- «Ingen billettsalg» er for arrangementer det ikke selges billetter til, for eksempel lukkede arrangementer.
- En billettlenke eller priser sammen med «Ingen billett nødvendig» eller «Ingen billettsalg» stopper publiseringen.
- Når arrangementet er over, vises ikke noe om billetter eller priser.

### Priser

Én rad for hver pris, for eksempel «Voksne» 250 og «Barn under 16» 100. En pris uten gruppe gjelder alle, og 0 vises som «gratis». Prisene vises ikke når arrangementet er utsolgt eller over.

### Støttet av

Den som har gitt tilskudd eller sponset arrangementet, for eksempel Norges Korforbund. De vises under «Med støtte fra» på arrangementets side, også etter at det er over. Logoen bør helst være SVG eller PNG med gjennomsiktig bakgrunn, slik den lastes ned fra støttespilleren. Uten logo vises navnet som tekst, og navnet brukes som bildebeskrivelse for logoen.

## Bilder

- Bilder må lastes opp i CMS-et. Bilder fra andre nettsider kan ikke brukes: de kan forsvinne eller endres uten at noen her merker det.
- Bilder som lastes opp, skaleres ned til høyst 2560 piksler brede og 1440 piksler høye, og lagres som WebP. GIF og SVG lastes opp som de er.
- Alle bilder trenger en beskrivelse av hva de viser, for dem som ikke ser dem, for eksempel «Lillestrøm Showkor synger på julekonsert i en kirke».

### Toppbilder

Aktuelt, Arrangementer, Kontakt og Opptak har en bred stripe øverst, «Toppbilde».

- Beskjær bildet til omtrent 4:1 (fire ganger så bredt som høyt) rundt ansiktene.
- Bruk et bilde som er minst 1400 piksler bredt, helst 2000–2400. Ellers blir det uskarpt.
- På mobil kuttes litt av sidene, og på store skjermer litt over og under, så hold ansiktene i midten.

### Bildene på forsiden

- **Forsidebilde:** Det store bildet øverst. Bruk et bredt bilde, helst 2048 piksler bredt. På mobil vises bare midten.
- Bildene ved «Hvem er vi?», «Konserter og opptredener» og «Bli med i koret?» klippes til formen av blomsten i logoen, og bare midten vises. Sørg for at koret er midt i bildet.
- Bildet ved «Hvem er vi?» forteller også Google hvordan koret ser ut.

## Sidene

### Forside

Under «Forside» endres bildene og tekstene ved «Konserter og opptredener» og «Bli med i koret?». Teksten ved «Hvem er vi?» endres under «Om koret», og avsnittet om dirigenten under «Dirigent». Øvingstiden (fra «Om koret»), oppfordringen om å melde seg på og knappene står i koden. Lenker til andre nettsider i tekstene på forsiden åpnes i en ny fane.

### Om koret

- **Navnet på koret** vises i fanen i nettleseren, i Google, når siden deles og nederst på alle sider. Endre det bare hvis koret bytter navn.
- **Logo** er logoen Google viser sammen med koret. Logoen øverst på siden er en del av koden og endres ikke her.
- **Beskrivelse av koret** forteller Google hva koret er, og vises på sider som ikke har sin egen beskrivelse. Ord som «blandakor», «Lillestrøm» og «Romerike» hjelper folk å finne oss.
- **Hjemsted:** Byen brukes også for arrangementer som har postnummer, men ingen by.
- **Øvelser** vises på forsiden og på opptakssiden, så de trenger bare å endres her.
- **Sosiale medier:** Instagram og Facebook vises også på Arrangementer, så behold de navnene.

### Dirigent

Navnet vises på opptakssiden, og avsnittet «Om dirigenten» nederst i «Hvem er vi?» på forsiden. Står feltene tomme, vises ingenting om dirigenten. Avtal med dirigenten hva som skal stå før du publiserer.

Et «Les mer»-innlegg kan lenkes til i flere år, så skriv det så det ikke blir utdatert.

### Opptak

Teksten under «Opptak» kommer etter «Når og hvor øver vi?». Introduksjonen og øvingstiden over den står i koden.

Skriv `{dirigent}` der det skal stå «dirigenten vår» og navnet fra «Dirigent», for eksempel «Du synger for {dirigent}». Andre ord i krøllparenteser, som en skrivefeil som `{dirgent}`, stopper publiseringen, så de aldri når siden.

### Kontakt

Teksten står ved siden av skjemaet, og det første avsnittet vises litt større. Bruk «Overskrift 2» for hvert emne folk kan skrive om, med en kort tekst under.

### Beskrivelse i Google

Hver side har en «Beskrivelse i Google», som vises under navnet på siden i Google og når siden deles. Hold den under 160 tegn, ellers kutter Google den. CMS-et lar deg ikke skrive mer.

## Hva sjekkene stopper

Noen feil stopper publiseringen, så de aldri når siden. Utkastet står da med en rød sjekk på GitHub, og feilmeldingen sier hva og hvor. Rett feilen i CMS-et og lagre på nytt. Det vanligste er:

- **Bilder fra andre nettsider.** Last opp bildet i CMS-et i stedet.
- **Innlegg med en dato frem i tid.** Bruk dagens dato.
- **Bilder i et galleri uten beskrivelse.**
- **Billettlenke eller priser** sammen med «Ingen billett nødvendig» eller «Ingen billettsalg».
- **To like forestillinger** i samme arrangement.
- **Ukjente ord i krøllparenteser** på opptakssiden. Bare `{dirigent}` er lov.

Noe stopper ikke publiseringen, men rettes av seg selv:

- **Overskrift 1:** Sidens tittel er den eneste hovedoverskriften, så CMS-et viser ikke «Overskrift 1». En `#` i teksten vises som «Overskrift 2».
- **Beskrivelser over 160 tegn:** CMS-et lar deg ikke skrive mer enn 160 tegn i «Beskrivelse i Google» og «Beskrivelse av koret».
