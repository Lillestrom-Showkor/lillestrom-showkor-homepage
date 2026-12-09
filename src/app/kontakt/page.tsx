import Layout from 'src/components/Layout';
import ContactForm from 'src/components/ContactForm';
import FormCard from 'src/components/FormCard';
import PageBanner, { PageContent } from 'src/components/PageBanner';
import info from 'src/lib/info';
import { localImageSize } from 'src/lib/markdown';
import { pageMetadata } from 'src/lib/metadata';

import style from './page.module.scss';

export const metadata = pageMetadata({
  title: 'Kontakt oss',
  description:
    'Kontakt Lillestrøm Showkor om booking av koret til konserter og arrangementer, sponsing, medier eller andre henvendelser.',
  path: '/kontakt',
});

/** What people usually write to us about, beside the form. */
const TOPICS = [
  {
    title: 'Booking',
    text: 'Vi holder konserter og stiller opp på eventer og tilstelninger, med hele koret eller en gruppe fra koret. Fortell oss om anledningen, så finner vi ut hva som passer.',
  },
  {
    title: 'Sponsing og samarbeid',
    text: 'Vil du eller bedriften din støtte koret, eller lage noe sammen med oss? Vi hører gjerne fra deg.',
  },
  {
    title: 'Presse og medier',
    text: 'Skriver du om koret eller trenger bilder? Send oss en melding.',
  },
];

export default async function ContactPage() {
  // The same photo as by «Konserter og Opptredener» on the front page, which links here. Chosen in the CMS.
  const photo = { ...info.bookingImage, ...(await localImageSize(info.bookingImage.src)) };
  return (
    <Layout fullWidth>
      <article>
        <PageBanner title="Kontakt Lillestrøm Showkor" image={photo} />
        <PageContent className={style.columns}>
          <div className={style.topics}>
            <p className={style.lead}>Lurer du på noe? Skriv til oss, så svarer vi så fort vi kan.</p>
            {TOPICS.map((topic) => (
              <section key={topic.title}>
                <h2>{topic.title}</h2>
                <p>{topic.text}</p>
              </section>
            ))}
          </div>
          <FormCard title="Send oss en melding">
            <ContactForm subject="Henvendelse Lillestrøm Showkor" id={'form'} />
          </FormCard>
        </PageContent>
      </article>
    </Layout>
  );
}
