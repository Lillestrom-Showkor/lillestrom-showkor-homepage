# Hjemmesiden til Lillestrøm Showkor

Her er koden til hjemmesiden til Lillestrøm Showkor. Siden er laget i Next.js, med Typescript og Sass.

## Innlegg og bilder

Innlegg ligger som markdown-filer i `data/posts/`, med navn på formen `ÅÅÅÅ-MM-DD-slug.md`. Filnavnet blir adressen til innlegget (`/posts/<filnavn>`), så bruk bare små bokstaver a–z, tall og bindestrek: `lillestrom`, ikke `lillestrøm`. CMS-et lager slike navn av seg selv, og en test stopper et filnavn med andre tegn.

Bilder til et innlegg legges i en egen mappe med samme navn som innlegget: `public/images/posts/<slug>/`.
I markdown kan du da bruke bare filnavnet, og bildene vises i den rekkefølgen de står i teksten:

```md
---
title: 'Julekonsert 2026'
date: '2026-12-01'
image: 'forside.jpg' # valgfritt
imageAlt: 'Koret på scenen' # valgfritt, beskriver forsidebildet
---

Teksten i innlegget ...

![Koret på scenen](scenen.jpg 'Koret på scenen')

Mer tekst ...

![Publikum](publikum.jpg)
```

- `title` og `date` må være med, og `date` skrives `ÅÅÅÅ-MM-DD`. Mangler en av dem, eller har datoen feil form, stopper bygget med en feilmelding som sier hvilket innlegg og felt det gjelder.
- Teksten i det første avsnittet blir utdraget som vises i lister og når innlegget deles. Et avsnitt med bare et bilde hoppes over.
- `image` i frontmatter er bildet øverst i innlegget, og forsidebildet i lister og når innlegget deles i sosiale medier.
- `imageAlt` beskriver forsidebildet for de som ikke ser det (skjermlesere og Google). Uten den brukes tittelen.
- Uten `image` brukes det første bildet i teksten som forsidebilde, og ingen bilde vises øverst i innlegget. Har innlegget ingen bilder i det hele tatt, brukes standardbildet som er satt i `defaultPostImage` i `data/info.json` (nå logoen).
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

Konserter, åpne øvelser og andre arrangementer ligger som egne filer i `data/events/`, med navn på formen `ÅÅÅÅ-MM-DD-TTMM-slug.yml` (startdato, klokkeslett og navnet), så to forestillinger samme dag får hvert sitt navn. Som for innlegg blir filnavnet adressen (`/arrangementer/<filnavn>`), så bruk bare a–z, tall og bindestrek. Eldre arrangementer har bare datoen i navnet, `ÅÅÅÅ-MM-DD-slug.yml`. I CMS-et ligger de under «Arrangementer». Tidspunkt skrives i norsk tid, og `end`, `address`, `postalCode` og `city` er valgfrie (uten `city` brukes Lillestrøm). `address` er bare gate og nummer, siden postnummer og by har egne felt.

Er datoen klar, men ikke klokkeslettet, settes `timeUnknown: true` (i CMS-et «Klokkeslett ikke bestemt ennå»). Da teller bare datoene i `start` og `end`: siden viser «klokkeslett kommer», og Google får bare datoene. `end` kan stå tom, eller beholde en sluttid som brukes igjen når krysset fjernes. Filnavnet beholder klokkeslettet det ble laget med, også når det riktige klokkeslettet legges inn:

```yaml
name: 'Julekonsert'
start: '2026-12-01T18:00'
end: '2026-12-01T19:30'
location: 'Konsertsalen'
address: 'Eksempelgata 1'
postalCode: '2000'
city: 'Lillestrøm'
```

Et innlegg kobles til arrangementene det forteller om med en liste over filnavnene (uten `.yml`) under `events` i frontmatter. Da får Google vite dato og sted, og kan vise arrangementet i søkeresultatene:

```yaml
events:
  - '2026-12-01-julekonsert'
```

- Koblingen lagres bare i innlegget. Hvilke innlegg som hører til et arrangement, regnes ut når siden bygges (`getAllEventsWithPosts` i `src/lib/api.ts`).
- Et arrangement kan høre til flere innlegg, og et innlegg kan ha flere arrangementer.
- I CMS-et velger du arrangementer i feltet «Arrangementer» i innlegget. Finnes ikke arrangementet ennå, kan du lage det der uten å forlate innlegget, og arrangementer kan også redigeres derfra. Det lagres sammen med innlegget, i samme pull request.
- Bygget stopper med en feilmelding hvis et innlegg peker på et arrangement som ikke finnes, eller hvis to arrangementer har samme starttid og sted (da er det trolig lagt inn to ganger).

Alle arrangementer vises på `/arrangementer`. Kommende arrangementer står først, med tid, sted og lenke til det nyeste innlegget om dem. Et arrangement flyttes til «Tidligere arrangementer» når `end` er passert, eller ved midnatt etter startdagen hvis det ikke har `end`. Siden lages på nytt på serveren én gang i døgnet, så det trengs ingen ny deploy, men flyttingen kan komme opptil et døgn etter at arrangementet er over. Det samme gjelder siden til hvert arrangement, som slutter å vise «Kjøp billetter» når arrangementet er over. Bare de 10 nyeste tidligere arrangementene vises, i kort form med dato og navn. Flere forestillinger av samme arrangement (samme navn og sted, høyst en uke mellom hver) vises samlet, med alle tidspunktene. Lag én fil per forestilling. Kommende arrangementer vises med blomsten fra logoen, i oransje, rosa, blå og grønn etter tur (`src/components/EventArt.tsx`).

Kommende arrangementer har også data for Google på `/arrangementer`, også de som ikke har noe innlegg. Beskrivelse og bilde hentes fra det nyeste innlegget om arrangementet. Uten innlegg brukes delingsbildet og ingen beskrivelse, og arrangementet lenkes til sin plass på siden (`/arrangementer#<filnavn>`).

### Innlegget på forsiden

Forsiden viser det nyeste innlegget som ikke har gått ut. Har alle gått ut, vises ingen innlegg der. Et innlegg vises til og med:

- datoen i `expires`, hvis den er satt (i CMS-et: «Vises på forsiden til og med»), for eksempel `expires: '2026-12-24'`
- ellers dagen for det siste arrangementet under `events` som er etter `date`
- ellers 90 dager etter `date`

Arrangementer samme dag som `date` eller tidligere teller ikke. Et innlegg som skrives etter en konsert (også samme kveld), vises derfor i 90 dager, eller til et nyere innlegg tar over.

Forsiden lages på nytt på serveren én gang i døgnet, så innlegget forsvinner uten at siden må publiseres på nytt. Det kan bli stående opptil et døgn etter at det har gått ut.

## Publiseringsverktøy (CMS)

Innlegg kan også skrives i [Sveltia CMS](https://sveltiacms.app/) på `/admin`. Oppsettet ligger i `public/admin/`.

- Du logger inn med «Sign In Using Access Token» og en egen GitHub-token. Du må ha skrivetilgang til repoet. Slik lager du tokenen:
  1. Åpne [denne lenken](https://github.com/settings/personal-access-tokens/new?name=Lillestr%C3%B8m%20Showkor%20CMS&description=Innlogging%20i%20CMS-et%20p%C3%A5%20%2Fadmin&target_name=Lillestrom-Showkor&expires_in=366&contents=write&pull_requests=write). Den fyller ut navn, organisasjonen `Lillestrom-Showkor`, ett års varighet og tilgangene CMS-et trenger. Ikke bruk lenken i CMS-et: den velger din egen konto, og tilgangene forsvinner hvis du bytter.
  2. Under «Repository access», velg «Only select repositories» og dette repoet (Lillestrom-Showkor/lillestrom-showkor-homepage).
  3. Trykk «Generate token», kopier tokenen og lim den inn i CMS-et.
- Hvert nytt eller endret innlegg blir en egen gren og pull request, som må godkjennes og flettes inn før det publiseres.
- Bilder lastes opp til `public/images/posts/<slug>/` og lenkes med hele stien.
- YouTube-videoer settes inn med «YouTube-video» i Sett inn-menyen, og bildegallerier med «Bildegalleri».
- CMS-et følger språket i nettleseren. Er det ikke på norsk, velg Norsk bokmål under Settings i kontomenyen (bildet ditt øverst til høyre).
- Lokalt: kjør siden, åpne `http://localhost:3000/admin` i Chrome eller Edge og velg «Work with Local Repository».
- Innlegg i `data/posts/` sjekkes ikke av Prettier, fordi CMS-et formaterer Markdown på sin egen måte.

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
