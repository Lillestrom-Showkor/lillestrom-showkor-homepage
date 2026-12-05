import type { MetadataRoute } from 'next';

import info from 'data/info.json';
import { getAllPosts } from 'src/lib/api';

function url(path: string): string {
  return `${info.url}${path}`;
}

// Google reads only `lastModified`, and only if it is accurate, so it is left out of pages that don't
// track when they changed. The front page and /aktuelt show the latest post, so they change with it.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const allPosts = await getAllPosts();
  const latestPostDate = allPosts[0]?.date;

  const posts: MetadataRoute.Sitemap = allPosts.map((post) => ({
    url: url(`/posts/${encodeURIComponent(post.slug)}`),
    lastModified: post.date,
  }));

  return [
    { url: url('/'), lastModified: latestPostDate },
    { url: url('/aktuelt'), lastModified: latestPostDate },
    { url: url('/opptak') },
    { url: url('/kontakt') },
    ...posts,
  ];
}
