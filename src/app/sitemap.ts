import type { MetadataRoute } from 'next';

import info from 'data/info.json';
import { getAllPosts } from 'src/lib/api';

function url(path: string): string {
  return `${info.url}${path}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts: MetadataRoute.Sitemap = (await getAllPosts()).map((post) => ({
    url: url(`/posts/${encodeURIComponent(post.slug)}`),
    lastModified: post.date,
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  return [
    {
      url: url(''),
      lastModified: new Date(2024, 9, 4),
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: url('/blog'),
      lastModified: new Date(2024, 9, 4),
      changeFrequency: 'weekly',
      priority: 0.3,
    },
    {
      url: url('/contact'),
      lastModified: '2024-09-04',
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: url('/join'),
      lastModified: new Date(2024, 9, 4),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    ...posts,
  ];
}
