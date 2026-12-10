import info from 'src/lib/info';
import Layout from 'src/components/Layout';
import ContactForm from 'src/components/ContactForm';
import FormCard from 'src/components/FormCard';
import PageBanner, { PageContent } from 'src/components/PageBanner';
import PostContent from 'src/components/PostContent';
import { parsePageText } from 'src/lib/markdown';
import { pageMetadata } from 'src/lib/metadata';
import { rehearsalTimeAndPlace } from 'src/lib/rehearsals';
import { getConductor } from 'src/lib/conductor';

import style from './page.module.scss';

/** The heading above the sign-up form, which the introduction links to. */
const SIGNUP_ID = 'meld-interesse';

export const metadata = pageMetadata({
  title: 'Bli med i kor i Lillestrøm',
  description: info.opptak.description,
  path: '/opptak',
});

export default function JoinPage() {
  const { name: conductor } = getConductor();
  // The rest of the text is edited in the CMS under «Opptak-siden».
  const text = parsePageText(info.opptak.text, {
    dirigent: conductor !== null ? `dirigenten vår, ${conductor}` : 'dirigenten vår',
  });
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

            <PostContent content={text} />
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
