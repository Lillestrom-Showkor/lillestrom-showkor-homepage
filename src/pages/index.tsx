import React from 'react';
import Image from 'next/image';
import cn from 'classnames';

import Layout, { IndexLayoutSection } from 'src/components/IndexLayout';

import coverImg from 'public/images/cover.jpg';
import bookingImg from 'public/images/connect-white-winter-hymnal.jpg';
import joinImg from 'public/images/korsang-farger.jpg';

import style from 'src/styles/pages/index.module.scss';
import ContentMeta from 'src/components/ContentMeta';
import { getAllPosts } from 'src/lib/api';
import PostType from 'src/interfaces/post';
import Link from 'next/link';
import NewTabLink from 'src/components/NewTabLink';
import { organizationJsonLd } from 'src/lib/structuredData';

type IndexProps = {
  latestPost?: Omit<PostType, 'content'>;
};

// The skip link jumps past the cover photo, which fills most of the first screen, to the first section.
const FIRST_SECTION_ID = 'hvem-er-vi';

export default function Index({ latestPost }: IndexProps) {
  return (
    <Layout className={style.index} skipTo={FIRST_SECTION_ID}>
      <ContentMeta title={'Show, sang og glede på Romerike'} path={'/'} jsonLd={organizationJsonLd()} />
      <section className={cn(style.title, style.collage)}>
        <div className={style.content}>
          <h1>Lillestrøm Showkor</h1>
        </div>
        {/* Faded background; the same photo is described in "Hvem er vi?" below. */}
        <Image alt="" src={coverImg} className={style.coverImg} loading="eager" fetchPriority="high" />
      </section>
      <IndexLayoutSection
        id={FIRST_SECTION_ID}
        className={style.about}
        imageSrc={coverImg}
        imageAlt={'Korister i Lillestrøm Showkor som smiler og vinker til kameraet'}
        title={'Hvem er vi?'}
      >
        <p>
          Lillestrøm Showkor er et dynamisk kor i Lillestrøm, etablert i januar 2019. Vi har sangere fra store deler av
          Nedre Romerike og elsker å utforske rytmisk musikk innen et bredt spekter av sjangre.
        </p>
        <p>
          Vårt mål er å underholde på ulike eventer og konserter, og med vår musikalske lekenhet og lidenskap blir hver
          fremføring en minneverdig opplevelse. Fra klassiske slagere til moderne hits, sørger Lillestrøm Showkor for at
          det alltid svinger. Ser du etter et kor i Lillestrøm eller ellers på Romerike, er vi et kor som garanterer
          musikkglede!
        </p>
      </IndexLayoutSection>
      {latestPost !== null && (
        <IndexLayoutSection
          className={style.latest}
          imageSrc={{ src: latestPost!.image, width: 256, height: 256 }}
          imageAlt={latestPost?.imageAlt ?? latestPost?.title}
          imageLeft={true}
          title={
            <Link as={`/posts/${latestPost!.slug}`} href="/posts/[slug]">
              {latestPost!.title}
            </Link>
          }
        >
          <p>{latestPost!.excerpt}</p>
          <Link as={`/posts/${latestPost!.slug}`} href="/posts/[slug]">
            {'Les mer...'}
            {/* Says which post, for screen readers; the visible words come first, for voice control. */}
            <span className="visually-hidden">{` om ${latestPost!.title}`}</span>
          </Link>
        </IndexLayoutSection>
      )}
      <IndexLayoutSection
        className={style.booking}
        imageSrc={bookingImg}
        imageAlt={'Lillestrøm Showkor synger på scenen i fargerike jakker'}
        title={'Konserter og Opptredener'}
      >
        <p>
          Vi opptrer på både små og store arenaer. Vi har årlig vært på sykehjem og Lysvandring og langs Sagelva med
          rolige fremføringer for å glede unge og gamle. I tillegg har vi regelmessig større konserter. Blant annet har
          vi hatt flere konserter på Lillestrøm Kultursenter, samt på{' '}
          <NewTabLink href={'https://www.byfesten.no/'}>Byfesten i Lillestrøm</NewTabLink>.
        </p>
        <p>
          Er du interessert i å leie oss inn til en tilstelning eller konsert? Vi kan stille enten som hele eller deler
          av koret, gitt at repertoaret vårt passer. Ta kontakt, så forsøker vi å finne noe som passer!
        </p>
        <Link as={`/kontakt`} href="/kontakt" className={style.bookLink}>
          {'Booking'}
        </Link>
      </IndexLayoutSection>
      <IndexLayoutSection
        className={style.join}
        imageSrc={joinImg}
        imageAlt={'Illustrasjon av fargerike, dansende silhuetter under svevende noter'}
        imageLeft={true}
        title={'Bli med i koret?'}
      >
        <p>
          Bor du i Lillestrøm eller et annet sted på Nedre Romerike og lurer på å bli med i et kor? Vi er et energisk og
          talentfullt kor som holder til i Lillestrøm. Hos oss kombineres sangglede med show og underholdning, og passer
          for alle som ønsker å synge i et sosialt og kreativt miljø.
        </p>
        <p>Gå til opptakssiden vår og registrer deg, så kontakter vi deg for mulig prøvesang eller åpen øvelse!</p>
        <Link as={`/opptak`} href="/opptak" className={style.joinLink}>
          {'Opptak'}
        </Link>
      </IndexLayoutSection>
    </Layout>
  );
}

export const getStaticProps = async () => {
  const allPosts = await getAllPosts();

  if (allPosts.length === 0) {
    return { props: { latestPost: null } };
  }

  const latest = allPosts.reduce((prev, next) => {
    return next.date > prev.date ? next : prev;
  }, allPosts[0]);

  const { content, ...latestPost } = latest;
  return {
    props: { latestPost },
  };
};
