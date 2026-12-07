import { cache } from 'react';
import Link from 'next/link';

import Post from 'src/components/Post';
import Layout from 'src/components/Layout';
import JsonLd from 'src/components/JsonLd';
import { getPostBySlug, getPostSlugs } from 'src/lib/api';
import { getAllEvents, postEventRuns } from 'src/lib/events';
import { pageMetadata } from 'src/lib/metadata';
import { postJsonLd } from 'src/lib/structuredData';

import style from 'src/styles/pages/post.module.scss';

// Only the posts in data/posts/ exist; any other address is a 404.
export const dynamicParams = false;

// The metadata and the page both need it: this reads the post and the events once for both. `slug` comes from
// the address, so a letter like ø in it is still percent-encoded.
const getPost = cache(async (slug: string) => {
  const events = getAllEvents();
  return { post: await getPostBySlug(decodeURIComponent(slug), events), events };
});

export function generateStaticParams() {
  return getPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/posts/[slug]'>) {
  const { post } = await getPost((await params).slug);
  return pageMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/posts/${post.slug}`,
    image: { src: post.image, ...post.imageSize, alt: post.imageAlt ?? post.title },
    article: { publishedTime: post.date },
  });
}

export default async function PostPage({ params }: PageProps<'/posts/[slug]'>) {
  const { post, events } = await getPost((await params).slug);
  // All events count, not only the post's, so each event gets the same colour as on the events page.
  const eventRuns = postEventRuns(post.events, [...events.values()]);
  return (
    <Layout>
      <JsonLd data={postJsonLd(post)} />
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
    </Layout>
  );
}
