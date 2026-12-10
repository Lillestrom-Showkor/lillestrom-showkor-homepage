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

/** The heading above the sign-up form, which the text links to with `#meld-interesse`. */
const SIGNUP_ID = 'meld-interesse';

export const metadata = pageMetadata({
  title: 'Bli med i kor i Lillestrøm',
  description: info.opptak.description,
  path: '/opptak',
});

export default function JoinPage() {
  const { name: conductor } = getConductor();
  // The text is edited in the CMS under «Opptak-siden». Its link to the form goes to SIGNUP_ID.
  const text = parsePageText(info.opptak.text, {
    øvelser: rehearsalTimeAndPlace(),
    dirigent: conductor !== null ? `dirigenten vår, ${conductor}` : 'dirigenten vår',
  });
  return (
    <Layout fullWidth>
      <article>
        <PageBanner title="Bli med i Lillestrøm Showkor!" photo={info.opptak.banner} />
        <PageContent className={style.join}>
          <PostContent className={style.text} content={text} />

          {/* Beside the text on wider screens, where it stays in view while the text scrolls past; after it on phones. */}
          <FormCard title="Meld interesse her" id={SIGNUP_ID} className={style.signup}>
            <ContactForm subject={'Innmelding Lillestrøm Showkor'} showPhoneEntry={true} id={'form'} />
          </FormCard>
        </PageContent>
      </article>
    </Layout>
  );
}
