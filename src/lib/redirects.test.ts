import { describe, expect, it } from 'vitest';

import nextConfig from '../../next.config.mjs';
import { getPostSlugs } from './api';

type Redirect = { source: string; destination: string; permanent: boolean };

const redirects = (await nextConfig.redirects!()) as Redirect[];

/**
 * Where `address` is sent, as Next does it: the first rule whose source matches. A source is plain segments and
 * `:name` segments, which match any one segment and fill in the same `:name` in the destination.
 */
function redirect(address: string): { destination: string; permanent: boolean } | undefined {
  const segments = address.split('/');
  for (const { source, destination, permanent } of redirects) {
    const sourceSegments = source.split('/');
    if (sourceSegments.length !== segments.length) continue;
    const params = new Map<string, string>();
    const matches = sourceSegments.every((part, i) => {
      if (part.startsWith(':')) params.set(part, segments[i]);
      return part.startsWith(':') || part === segments[i];
    });
    if (matches) {
      return { destination: destination.replace(/:\w+/g, (param) => params.get(param) ?? param), permanent };
    }
  }
  return undefined;
}

describe('redirects', () => {
  it('uses only sources the matcher in this test understands', () => {
    for (const { source } of redirects) expect(source).toMatch(/^(\/([\w%-]+|:\w+))+$/);
  });

  it('sends every post from its old address under /posts to /aktuelt', () => {
    for (const slug of getPostSlugs()) {
      expect(redirect(`/posts/${slug}`)).toEqual({ destination: `/aktuelt/${slug}`, permanent: true });
    }
  });

  it('sends /posts itself to /aktuelt', () => {
    expect(redirect('/posts')).toEqual({ destination: '/aktuelt', permanent: true });
  });

  it('sends a renamed post straight to its new address under /aktuelt', () => {
    expect(redirect('/posts/2026-12-05-julekonserten')?.destination).toBe('/aktuelt/2026-12-06-julekonserten');
    expect(redirect('/posts/2024-05-30-byfesten-lillestr%C3%B8m')?.destination).toBe(
      '/aktuelt/2024-05-30-byfesten-lillestrom',
    );
  });

  it('leaves the pages of /aktuelt and the posts under it alone, apart from /aktuelt/side/1', () => {
    expect(redirect('/aktuelt')).toBeUndefined();
    expect(redirect('/aktuelt/side/2')).toBeUndefined();
    for (const slug of getPostSlugs()) expect(redirect(`/aktuelt/${slug}`)).toBeUndefined();
  });

  // Next answers these with a 500, which Search Console reports as a server error.
  it('sends the routes’ own names, like /aktuelt/[slug], to the list of posts or events', () => {
    expect(redirect('/aktuelt/%5Bslug%5D')).toEqual({ destination: '/aktuelt', permanent: true });
    expect(redirect('/aktuelt/side/%5Bpage%5D')).toEqual({ destination: '/aktuelt', permanent: true });
    expect(redirect('/arrangementer/%5Bslug%5D')).toEqual({ destination: '/arrangementer', permanent: true });
    expect(redirect('/posts/%5Bslug%5D')).toEqual({ destination: '/aktuelt', permanent: true });
  });

  // A redirect to a post that was later renamed or deleted would end in a 404.
  it('sends every post address to a post that exists', () => {
    const slugs = new Set(getPostSlugs());
    for (const { destination } of redirects) {
      const slug = destination.match(/^\/aktuelt\/([^/:]+)$/)?.[1];
      if (slug !== undefined) expect(slugs).toContain(slug);
    }
  });
});
