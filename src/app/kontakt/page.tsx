import info from 'src/lib/info';
import Layout from 'src/components/Layout';
import ContactForm from 'src/components/ContactForm';
import FormCard from 'src/components/FormCard';
import PageBanner, { PageContent } from 'src/components/PageBanner';
import PostContent from 'src/components/PostContent';
import { parsePageText } from 'src/lib/markdown';
import { pageMetadata } from 'src/lib/metadata';

import style from './page.module.scss';

export const metadata = pageMetadata({
  title: 'Kontakt oss',
  description: info.kontakt.description,
  path: '/kontakt',
});

export default function ContactPage() {
  return (
    <Layout fullWidth>
      <article>
        <PageBanner title="Kontakt Lillestrøm Showkor" photo={info.kontakt.banner} />
        <PageContent className={style.columns}>
          {/* Edited in the CMS under «Kontakt-siden»: a first paragraph, then a heading and text for each topic. */}
          <PostContent className={style.topics} content={parsePageText(info.kontakt.text)} />
          <FormCard title="Send oss en melding">
            <ContactForm subject="Henvendelse Lillestrøm Showkor" id={'form'} />
          </FormCard>
        </PageContent>
      </article>
    </Layout>
  );
}
