import type { MetadataRoute } from 'next';

import info from 'src/lib/info';
import { getAllPosts } from 'src/lib/api';
import { getAllEvents } from 'src/lib/events';
import { eventPath } from 'src/lib/structuredData';
import { aktueltPagePath, pageCount } from 'src/lib/pagination';

function url(path: string): string {
  return `${info.url}${path}`;
}

// Google reads only `lastModified`, and only if it is accurate, so it is left out of pages that don't
// track when they changed. The front page and the pages of /aktuelt show the latest posts, so they change with each new post.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const allPosts = await getAllPosts();
  const latestPostDate = allPosts[0]?.date;

  const posts: MetadataRoute.Sitemap = allPosts.map((post) => ({
    url: url(`/aktuelt/${encodeURIComponent(post.slug)}`),
    lastModified: post.date,
  }));

  const events: MetadataRoute.Sitemap = [...getAllEvents().values()].map((event) => ({
    url: url(eventPath({ slug: encodeURIComponent(event.slug) })),
  }));

  // A new post pushes every other post one place along, so every page of /aktuelt changes with it.
  const aktueltPages: MetadataRoute.Sitemap = Array.from({ length: pageCount(allPosts.length) }, (_, i) => ({
    url: url(aktueltPagePath(i + 1)),
    lastModified: latestPostDate,
  }));

  return [
    { url: url('/'), lastModified: latestPostDate },
    ...aktueltPages,
    { url: url('/arrangementer') },
    { url: url('/opptak') },
    { url: url('/kontakt') },
    ...events,
    ...posts,
  ];
}
