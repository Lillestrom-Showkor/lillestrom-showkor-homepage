# Hjemmesiden til Lillestrøm Showkor

Her er koden til hjemmesiden til Lillestrøm Showkor. Siden er laget i Next.js, med Typescript og Sass.

## Innlegg og bilder

Innlegg ligger som markdown-filer i `data/posts/`, med navn på formen `ÅÅÅÅ-MM-DD-slug.md`. Filnavnet blir adressen til innlegget (`/aktuelt/<filnavn>`), så bruk bare små bokstaver a–z, tall og bindestrek: `lillestrom`, ikke `lillestrøm`. CMS-et lager slike navn av seg selv, og en test stopper et filnavn med andre tegn.

Bilder til et innlegg legges i en egen mappe med samme navn som innlegget: `public/images/posts/<slug>/`.
I markdown kan du da bruke bare filnavnet, og bildene vises i den rekkefølgen de står i teksten:

```md
---
title: 'Julekonsert 2026'
date: '2026-12-01'
image: 'forside.jpg' # valgfritt
imageAlt: 'Koret på scenen' # valgfritt, beskriver det fremhevede bildet
---

Teksten i innlegget ...

![Koret på scenen](scenen.jpg 'Koret på scenen')

Mer tekst ...

![Publikum](publikum.jpg)
```

- `title` og `date` må være med, og `date` skrives `ÅÅÅÅ-MM-DD`. Mangler en av dem, eller har datoen feil form, stopper bygget med en feilmelding som sier hvilket innlegg og felt det gjelder.
- Teksten i det første avsnittet blir utdraget som vises i lister og når innlegget deles. Et avsnitt med bare et bilde hoppes over.
- `image` i frontmatter (i CMS-et «Fremhevet bilde») er bildet øverst i innlegget, og bildet i lister og når innlegget deles i sosiale medier.
- `imageAlt` beskriver det fremhevede bildet for dem som ikke ser det (skjermlesere og Google). Uten den brukes tittelen.
- Uten `image` brukes det første bildet i teksten som fremhevet bilde, og ingen bilde vises øverst i innlegget. Har innlegget ingen bilder i det hele tatt, brukes standardbildet som er satt i CMS-et under «Aktuelt» (`defaultPostImage` i `data/aktuelt.json`, nå logoen). Det fremhevede bildet får bildeteksten (`alt`) til bildet det kommer fra: `imageAlt`, teksten til bildet i innlegget, eller `alt` i `defaultPostImage`.
- Bilder som brukes flere steder (i flere innlegg eller andre steder på siden) legges i `public/images/` og hentes med hele stien, som starter med `/`. Da trenger de bare å lastes opp én gang:

  ```md
  ![Koret](/images/koret.jpg)
  ```

  Det samme gjelder `image` i frontmatter, for eksempel `image: '/images/koret.jpg'`.

- Bildene optimaliseres med `next/image`. Et bilde som ikke finnes, stopper bygget med en feilmelding.

### Bildegalleri

Mange bilder, for eksempel fra en konsert, kan samles i et galleri i stedet for å stå under hverandre. Galleriet viser bildene som små bilder i rader, og et klikk åpner dem i stor visning, der man kan bla med piltastene, knappene eller ved å sveipe. De store bildene lastes ikke før de åpnes.

```md
:::galleri
![Koret på scenen](scenen.jpg)
![Publikum synger med](publikum.jpg 'Allsang til slutt')
:::
```

- Galleriet kan bare inneholde bilder, ett per linje.
- Alle bildene må ha en beskrivelse (alt-tekst) mellom `[` og `]`. Et bilde uten, stopper bygget.
- Teksten i anførselstegn er valgfri, og vises under bildet i stor visning.
- Et innlegg kan ha flere gallerier.
- I CMS-et settes det inn med «Bildegalleri» i Sett inn-menyen. Under «Velg flere bilder» kan mange bilder velges eller lastes opp på én gang. De legges til i galleriet uten beskrivelse, så husk å skrive en for hvert bilde under «Bilder».

### Konserter og arrangementer

Konserter, åpne øvelser og andre arrangementer ligger som egne filer i `data/events/`. Nye arrangementer fra CMS-et får navn på formen `ÅÅÅÅ-MM-DD-slug.yml`, med datoen arrangementet først ble lagret. Eldre arrangementer er oppkalt etter starttiden, som `ÅÅÅÅ-MM-DD-TTMM-slug.yml` eller `ÅÅÅÅ-MM-DD-slug.yml`. Som for innlegg blir filnavnet adressen (`/arrangementer/<filnavn>`), så bruk bare a–z, tall og bindestrek. I CMS-et ligger de under «Arrangementer». `address`, `postalCode` og `city` er valgfrie (uten `city` brukes Lillestrøm). `address` er bare gate og nummer, siden postnummer og by har egne felt.

Et arrangement har én eller flere forestillinger under `shows` (i CMS-et «Forestillinger»), hver med `start` og valgfri `end` i norsk tid. Navn, sted, beskrivelse, bilde, priser og billetter skrives én gang for arrangementet. En forestilling kan ha sin egen `ticketUrl` og `ticketSale` (for eksempel `soldOut` når bare den er utsolgt), og sitt eget sted under `place` (i CMS-et «Annet sted»). Stedet tas da i sin helhet, så ingen felt hentes fra arrangementets sted. Har konsertene ulikt program, ulike priser eller ulik plakat, lag heller to arrangementer.

Er datoen klar, men ikke klokkeslettet, settes `timeUnknown: true` på forestillingen (i CMS-et «Klokkeslett ikke bestemt ennå»). Da teller bare datoene i `start` og `end`: siden viser «klokkeslett kommer», og Google får bare datoene. `end` kan stå tom, eller beholde en sluttid som brukes igjen når krysset fjernes:

```yaml
name: 'Julekonsert'
shows:
  - start: '2027-12-04T15:00'
    end: '2027-12-04T16:30'
  - start: '2027-12-04T19:00'
    ticketSale: 'soldOut'
  - start: '2027-12-11T18:00'
    place:
      location: 'Kulturhuset'
      address: 'Eksempelgata 2'
location: 'Konsertsalen'
address: 'Eksempelgata 1'
postalCode: '2000'
city: 'Lillestrøm'
ticketUrl: 'https://example.com/billetter'
```

Et innlegg kobles til arrangementene det forteller om med en liste over filnavnene (uten `.yml`) under `events` i frontmatter. Da får Google vite dato og sted, og kan vise arrangementet i søkeresultatene:

```yaml
events:
  - '2026-12-01-julekonsert'
```

- Koblingen lagres bare i innlegget. Hvilke innlegg som hører til et arrangement, regnes ut når siden bygges (`getAllEventsWithPosts` i `src/lib/api.ts`).
- Et arrangement kan høre til flere innlegg, og et innlegg kan ha flere arrangementer.
- I CMS-et velger du arrangementer i feltet «Arrangementer» i innlegget. Finnes ikke arrangementet ennå, kan du lage det der uten å forlate innlegget, og arrangementer kan også redigeres derfra. Det lagres sammen med innlegget, i samme pull request.
- Bygget stopper med en feilmelding hvis et innlegg peker på et arrangement som ikke finnes, hvis et arrangement ikke har noen forestillinger, eller hvis to forestillinger har samme starttid og sted (da er det trolig lagt inn to ganger).

Alle arrangementer vises på `/arrangementer`. Kommende arrangementer står først, med tid, sted og billetter. Har et arrangement flere forestillinger igjen, oppsummeres de på én linje («3 forestillinger fra 5. til 12. desember 2026»), og er de på ulike steder, står bare stedsnavnene (eller «Flere steder» når det er flere enn tre). «Utsolgt» står bare når alle forestillingene er utsolgt. En forestilling er over når `end` er passert, eller ved midnatt etter startdagen hvis den ikke har `end`, og arrangementet flyttes til «Tidligere arrangementer» når den siste er over. Siden lages på nytt på serveren én gang i døgnet, så det trengs ingen ny deploy, men flyttingen kan komme opptil et døgn etter. Bare de 10 nyeste tidligere arrangementene vises, i kort form med dato og navn. Kommende arrangementer vises med blomsten fra logoen, i oransje, rosa, blå og grønn etter tur (`src/components/EventArt.tsx`).

Siden til hvert arrangement viser alle forestillingene, hver i sin egen boks. Sted og billetter står én gang når forestillingene har det samme, og ellers ved hver forestilling. Selges billettene til forestillingene ulike steder, får hver sin lenke i stedet for én stor «Kjøp billetter»-knapp. Forestillinger som er over, merkes «Er over», og siden slutter å vise billetter når alle er over (`src/lib/eventPage.ts`).

Kommende arrangementer har også data for Google på `/arrangementer`, også de som ikke har noe innlegg, med ett `Event` for hver forestilling, med sin egen tid, sitt sted og sine billetter. Beskrivelse og bilde hentes fra det nyeste innlegget om arrangementet. Uten innlegg brukes delingsbildet og ingen beskrivelse, og arrangementet lenkes til sin plass på siden (`/arrangementer#<filnavn>`).

### Innlegget på forsiden

Forsiden viser det nyeste innlegget som ikke har gått ut. Har alle gått ut, vises ingen innlegg der. Et innlegg vises til og med:

- datoen i `expires`, hvis den er satt (i CMS-et: «Vises på forsiden til og med»), for eksempel `expires: '2026-12-24'`
- ellers dagen for det siste arrangementet under `events` som er etter `date`
- ellers 90 dager etter `date`

Arrangementer samme dag som `date` eller tidligere teller ikke. Et innlegg som skrives etter en konsert (også samme kveld), vises derfor i 90 dager, eller til et nyere innlegg tar over.

Forsiden lages på nytt på serveren én gang i døgnet, så innlegget forsvinner uten at siden må publiseres på nytt. Det kan bli stående opptil et døgn etter at det har gått ut.

## Fakta om koret

Fakta om koret ligger i flere filer, som koden leser sammen i `src/lib/info.ts`:

- `data/choir.json` endres i CMS-et under «Om koret»: navnet, logoen som vises i Google og beskrivelsen av koret (i Google, og på sider uten egen beskrivelse), teksten ved «Hvem er vi?» på forsiden (bildet velges under «Forside», og avsnittet om dirigenten kommer fra «Dirigent»), når koret ble stiftet, org.nr., hjemstedet og områdene vi synger i, når og hvor vi øver, Vipps-nummeret og lenkene nederst på siden. Øvelsestiden vises på forsiden og på opptakssiden, så den trenger bare å endres her.
- `data/conductor.json` endres i CMS-et under «Dirigent»: navnet, et kort avsnitt om dirigenten og et innlegg som presenterer hen.
- `data/aktuelt.json` endres i CMS-et under «Aktuelt»: toppbildet på Aktuelt, beskrivelsen i Google og bildet som brukes for innlegg uten bilder.
- `data/arrangementer.json` endres i CMS-et under «Arrangementer»: toppbildet og beskrivelsen i Google.
- `data/kontakt.json` endres i CMS-et under «Kontakt»: toppbildet, beskrivelsen i Google og hele teksten ved siden av skjemaet (i Markdown).
- `data/opptak.json` endres i CMS-et under «Opptak»: toppbildet, beskrivelsen i Google og teksten fra «Opptak» og ned (i Markdown). Introduksjonen og «Når og hvor øver vi?» står i koden, så øvingstiden fra «Om koret» bare står ett sted. I teksten blir `{dirigent}` til «dirigenten vår» med navnet fra «Dirigent». Andre ord i krøllparenteser stopper bygget, så en skrivefeil aldri når siden.
- `data/forside.json` endres i CMS-et under «Forside»: toppbildet, beskrivelsen i Google, bildet ved «Hvem er vi?» og bildet og teksten (i Markdown) ved «Konserter og opptredener» og «Bli med i koret?». Øvingstiden, oppfordringen om å melde seg på og knappene står i koden. Lenker til andre nettsider i tekstene på forsiden åpnes i en ny fane.
- Titlene på sidene i Google står i koden.
- `data/info.json` endres bare sammen med koden: adressen til siden, språk, tidssone og bildet som deles. CMS-et skriver bare feltene det kjenner, så disse holdes utenfor.

## Publiseringsverktøy (CMS)

Innlegg kan også skrives i [Sveltia CMS](https://sveltiacms.app/) på `/admin`. Oppsettet ligger i `public/admin/`.

- Du logger inn med «Sign In Using Access Token» og en egen GitHub-token. Du må ha skrivetilgang til repoet. Slik lager du tokenen:
  1. Åpne [denne lenken](https://github.com/settings/personal-access-tokens/new?name=Lillestr%C3%B8m%20Showkor%20CMS&description=Innlogging%20i%20CMS-et%20p%C3%A5%20%2Fadmin&target_name=Lillestrom-Showkor&expires_in=366&contents=write&pull_requests=write). Den fyller ut navn, organisasjonen `Lillestrom-Showkor`, ett års varighet og tilgangene CMS-et trenger. Ikke bruk lenken i CMS-et: den velger din egen konto, og tilgangene forsvinner hvis du bytter.
  2. Under «Repository access», velg «Only select repositories» og dette repoet (Lillestrom-Showkor/lillestrom-showkor-homepage).
  3. Trykk «Generate token», kopier tokenen og lim den inn i CMS-et.
- Hvert nytt eller endret innlegg blir en egen gren og pull request, som må godkjennes og flettes inn før det publiseres.
- Bilder lastes opp til `public/images/posts/<slug>/` og lenkes med hele stien. Bilder fra andre nettsider kan ikke brukes: de kan forsvinne eller endres uten at noen her merker det, så testene stopper dem.
- Et innlegg vises med en gang det er publisert, så det kan ikke ha en dato frem i tid: testene stopper det.
- `#` i en tekst vises som «Overskrift 2», fordi sidens tittel er den eneste hovedoverskriften. CMS-et viser derfor ikke «Overskrift 1».
- Bilder som lastes opp, skaleres ned så de er høyst 2560 piksler brede og 1440 piksler høye, og lagres som WebP. GIF og SVG lastes opp som de er.
- YouTube-videoer settes inn med «YouTube-video» i Sett inn-menyen, og bildegallerier med «Bildegalleri».
- CMS-et følger språket i nettleseren. Er det ikke på norsk, velg Norsk bokmål under Settings i kontomenyen (bildet ditt øverst til høyre).
- Lokalt: kjør siden, åpne `http://localhost:3000/admin` i Chrome eller Edge og velg «Work with Local Repository».
- Innlegg i `data/posts/`, arrangementer i `data/events/` og `data/choir.json`, `data/conductor.json`, `data/aktuelt.json`, `data/arrangementer.json`, `data/kontakt.json`, `data/opptak.json` og `data/forside.json` sjekkes ikke av Prettier, fordi CMS-et formaterer filene på sin egen måte.

## Formatering og linting

Koden formateres med Prettier.

- `npm run prettier` formaterer alle filene.
- `npm run format:check` sjekker formateringen uten å endre noe, slik som sjekken på pull requests.
- `npm run validate` kjører ESLint.
- `npm run typecheck` sjekker TypeScript-typene.

## Tester

Enhetstestene kjøres med [Vitest](https://vitest.dev/). Testfilene ligger ved siden av koden de tester og heter `*.test.ts`, for eksempel `src/lib/directives/literalText.test.ts`.

- `npm test` kjører alle testene én gang, slik som sjekken på pull requests.
- `npm run test:watch` kjører testene på nytt hver gang du lagrer en fil.
- `npx vitest run src/lib/directives` kjører bare testene i én mappe (eller én fil).

Nye tester legges i en `.test.ts`-fil under `src/`, så finner Vitest dem av seg selv. Importer fra `src/...` virker som ellers i koden.

## Sjekker på pull requests

Hver pull request kjører formatering, lint, typesjekk, enhetstester og bygg, og må være grønne før de kan flettes inn i `main`.

- Sjekkene ligger i `.github/workflows/checks.yml`. Jobbene henter `node_modules` fra en cache (`.github/actions/setup`), og kjører `npm ci` bare når `package-lock.json` eller Node-versjonen er endret.
- Navnene på jobbene er påkrevde sjekker i regelsettet «Protect main» på GitHub. Endres et navn, må det endres der også.
