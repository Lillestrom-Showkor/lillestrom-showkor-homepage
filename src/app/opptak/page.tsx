import info from 'src/lib/info';
import Layout from 'src/components/Layout';
import ContactForm from 'src/components/ContactForm';
import FormCard from 'src/components/FormCard';
import PageBanner, { PageContent } from 'src/components/PageBanner';
import { pageMetadata } from 'src/lib/metadata';
import { rehearsalTimeAndPlace } from 'src/lib/rehearsals';
import { getConductor } from 'src/lib/conductor';

import style from './page.module.scss';

/** The heading above the sign-up form, which the introduction links to. */
const SIGNUP_ID = 'meld-interesse';

export const metadata = pageMetadata({
  title: 'Bli med i kor i Lillestrøm',
  description:
    'Vil du synge i kor i Lillestrøm? Lillestrøm Showkor er et blandakor som tar opp nye sangere hver august. Les om øvelser, åpen øvelse og prøvesang, og meld interesse.',
  path: '/opptak',
});

export default function JoinPage() {
  const { name: conductor } = getConductor();
  return (
    <Layout fullWidth>
      <article>
        <PageBanner title="Bli med i Lillestrøm Showkor!" photo={info.opptak.banner} />
        <PageContent className={style.join}>
          <div className={style.text}>
            <p>Så hyggelig at du vurderer å bli en del av Lillestrøm Showkor!</p>
            <p>
              Hvis du allerede vet at du ønsker å bli med, kan du registrere interessen din i{' '}
              <a href={`#${SIGNUP_ID}`}>skjemaet</a>. Vil du vite litt mer om hvordan opptaket fungerer og hva du kan
              forvente som medlem, finner du informasjonen nedenfor.
            </p>

            <h2>Når og hvor øver vi?</h2>
            <p>
              Lillestrøm Showkor er et blandakor med sopraner, alter, tenorer og basser. Vi øver{' '}
              {rehearsalTimeAndPlace()}, med en pause underveis. Det er kort vei med tog fra Oslo og store deler av
              Akershus. I tillegg har vi et par seminarer i året, ofte i helgene.
            </p>

            <h2>Opptak</h2>
            <p>
              Lillestrøm Showkor har ett hovedopptak hvert år i august. Dersom vi har ledige plasser i flere
              stemmegrupper, gjennomfører vi også et opptak i januar.
            </p>

            <p>
              Opptaket starter med en <em>åpen øvelse</em>, hvor du får muligheten til å bli kjent med koret, dirigenten
              og hvordan vi jobber. Dette er en fin anledning til å prøve ut om Lillestrøm Showkor er noe for deg
              &mdash; helt uforpliktende.
            </p>
            <p>
              Dersom du ønsker å gå videre etter den åpne øvelsen, inviterer vi deg til en prøvesang med dirigenten vår
              {conductor !== null && `, ${conductor}`}. I tillegg blir du invitert til en uformell samtale med to
              representanter fra styret. Samtalen handler om å bli bedre kjent med hverandre, svare på spørsmål og finne
              ut om koret passer for deg.
            </p>
            <p>
              Etter prøvesangen vil du få en tilbakemelding på om vi har mulighet til å tilby deg plass i koret. Da
              starter en prøveperiode på fire uker. I denne perioden kan både du og koret kjenne etter om dette føles
              riktig. Du står fritt til å trekke deg dersom du ønsker det, og det er selvfølgelig ingen
              medlemskontingent i prøveperioden.
            </p>
            <p>Etter prøveperioden, dersom alt fungerer godt, blir du fullverdig medlem av Lillestrøm Showkor.</p>
            <h2>Prøvesang</h2>
            <p>
              Vi vet at prøvesang kan føles litt skummelt. De aller fleste av oss har kjent på nervene før vår egen
              prøvesang, men erfaringen er at den er langt hyggeligere enn mange ser for seg.
            </p>
            <p>
              Prøvesangen gjennomføres kun med deg og dirigenten vår i en avslappet atmosfære. Du blir geleidet gjennom
              noen stemme- og sangøvelser, i tillegg til en låt du har forberedt. På den måten kan dirigenten bli kjent
              med stemmen din og hvilken stemmegruppe du vil fungere i. Du trenger ikke å være perfekt eller prestere
              feilfritt. Det viktigste for oss er å høre stemmen din og bli kjent med ditt musikalske potensial.
            </p>
            <h2>Passer Lillestrøm Showkor for deg?</h2>
            <p>
              Vi er et kor med høye ambisjoner og et sterkt ønske om å utvikle oss sammen. Derfor ser vi etter sangere
              som ikke bare liker å synge, men som også ønsker å bidra til fellesskapet.
            </p>
            <p>
              Vi forventer at medlemmene prioriterer øvelser og konserter, møter godt forberedt og viser engasjement
              både musikalsk og sosialt. Regelmessig oppmøte er viktig, både for din egen utvikling og fordi hver enkelt
              stemme er en viktig del av helheten.
            </p>
            <p>
              Til gjengjeld får du et kor som satser på kvalitet, musikalsk utvikling, spennende konserter og et
              inkluderende miljø der vi jobber mot felles mål og har det gøy underveis.
            </p>
            <p>Vi gleder oss til å bli kjent med deg!</p>
          </div>

          {/* Beside the text on wider screens, where it stays in view while the text scrolls past; after it on phones. */}
          <FormCard title="Meld interesse her" id={SIGNUP_ID} className={style.signup}>
            <ContactForm subject={'Innmelding Lillestrøm Showkor'} showPhoneEntry={true} id={'form'} />
          </FormCard>
        </PageContent>
      </article>
    </Layout>
  );
}
