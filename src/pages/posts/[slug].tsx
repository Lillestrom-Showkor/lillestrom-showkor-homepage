import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ErrorPage from 'next/error';

import Post from 'src/components/Post';
import Layout from 'src/components/DefaultLayout';
import { getPostBySlug, getPostSlugs } from 'src/lib/api';
import { getAllEvents, postEventRuns } from 'src/lib/events';
import type { PostEventRun } from 'src/components/PostEvents';
import type PostType from 'src/interfaces/post';

import ContentMeta from 'src/components/ContentMeta';
import { postJsonLd } from 'src/lib/structuredData';

import style from 'src/styles/pages/post.module.scss';

type Props = {
  post: PostType;
  eventRuns: PostEventRun[];
};

export default function PostPage({ post, eventRuns }: Props) {
  const router = useRouter();

  if (!router.isFallback && !post?.slug) {
    return <ErrorPage statusCode={404} />;
  }
  return (
    <Layout>
      <ContentMeta
        title={post.title}
        description={post.excerpt}
        path={`/posts/${post.slug}`}
        image={{ src: post.image, ...post.imageSize, alt: post.imageAlt ?? post.title }}
        article={{ publishedTime: post.date }}
        jsonLd={postJsonLd(post)}
      />
      {router.isFallback ? (
        <h1>Loading…</h1>
      ) : (
        <>
          <p className={style.backTop}>
            <Link href="/aktuelt">← Alle innlegg</Link>
          </p>
          <Post
            title={post.title}
            image={post.headerImage}
            imageAlt={post.imageAlt}
            imageSize={post.headerImage !== null ? post.imageSize : null}
            date={post.date}
            content={post.content}
            eventRuns={eventRuns}
          />
          {/* Again at the end, where the link at the top is out of sight, as on the event pages. */}
          <p className={style.back}>
            <Link href="/aktuelt">← Alle innlegg</Link>
          </p>
        </>
      )}
    </Layout>
  );
}

type Params = {
  params: {
    slug: string;
  };
};

export async function getStaticProps({ params }: Params) {
  const events = getAllEvents();
  const post = await getPostBySlug(params.slug, events);
  // All events count, not only the post's, so each event gets the same colour as on the events page.
  const eventRuns: PostEventRun[] = postEventRuns(post.events, [...events.values()]).map(({ index, shows }) => ({
    index,
    shows: shows.map(({ slug, name, start, end, timeUnknown, location, address, postalCode, city }) => ({
      slug,
      name,
      start,
      end,
      timeUnknown,
      location,
      address,
      postalCode,
      city,
    })),
  }));

  return {
    props: {
      post: post,
      eventRuns,
    },
  };
}

export async function getStaticPaths() {
  const slugs = await getPostSlugs();

  return {
    paths: slugs.map((slug) => {
      return {
        params: {
          slug: slug,
        },
      };
    }),
    fallback: false,
  };
}
