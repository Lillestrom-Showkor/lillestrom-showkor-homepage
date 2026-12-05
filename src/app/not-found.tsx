import type { Metadata } from 'next';
import Link from 'next/link';

import Layout from 'src/components/DefaultLayout';
import info from 'data/info.json';

import style from 'src/styles/pages/notfound.module.scss';

export const metadata: Metadata = {
  title: `${info.name} | Siden finnes ikke`,
};

export default function NotFound() {
  return (
    <Layout>
      <article className={style.notfound}>
        <h1>Oisann!</h1>
        <p>Denne siden eksisterer ikke. Det kan være at den er flyttet eller at det er en skrivefeil i adressen.</p>
        <p>
          Bruk menyen over for å finne frem, eller gå <Link href="/">til hovedsiden</Link>.
        </p>
      </article>
    </Layout>
  );
}
