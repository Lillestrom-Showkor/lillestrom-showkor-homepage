import fs from 'fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getEventPage } from './api';
import { getAllEvents } from './events';

describe('getEventPage', () => {
  // Builds the page data for every event in data/events/, so a broken image or description stops the tests as it
  // would the build.
  it('reads every event in data/events/', async () => {
    for (const slug of getAllEvents().keys()) {
      const page = await getEventPage(slug);
      expect(page.event.slug).toBe(slug);
      expect(page.shows.map((show) => show.slug)).toContain(slug);
    }
  });

  it('lists the posts that link to the event, without their text', async () => {
    const { posts } = await getEventPage('2025-12-01-julekonsert-med-syng-med-oss');
    expect(posts.map((post) => post.slug)).toContain('2025-11-21-julekonsert');
    expect(posts[0]).not.toHaveProperty('content');
  });

  it('stops on an event that does not exist', async () => {
    await expect(getEventPage('finnes-ikke')).rejects.toThrow('`finnes-ikke` is not in data/events/');
  });
});

describe('getAllPosts', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  /** A fresh copy of the module, without posts kept from an earlier test, and a count of the posts it reads. */
  async function load(nodeEnv: string) {
    vi.stubEnv('NODE_ENV', nodeEnv);
    vi.resetModules();
    const reads = vi.spyOn(fs, 'readFileSync');
    const { getAllPosts } = await import('./api');
    const postReads = () => reads.mock.calls.filter(([path]) => String(path).endsWith('.md')).length;
    return { getAllPosts, postReads };
  }

  it('reads the posts once in production', async () => {
    const { getAllPosts, postReads } = await load('production');
    const first = await getAllPosts();
    const readOnce = postReads();
    expect(readOnce).toBeGreaterThan(0);
    expect(await getAllPosts()).toEqual(first);
    expect(postReads()).toBe(readOnce);
  });

  it('reads the posts each time in development, so edits show', async () => {
    const { getAllPosts, postReads } = await load('development');
    await getAllPosts();
    const readOnce = postReads();
    await getAllPosts();
    expect(postReads()).toBe(2 * readOnce);
  });

  it('gives each caller its own list, newest first', async () => {
    const { getAllPosts } = await load('production');
    const first = await getAllPosts();
    first.reverse();
    const second = await getAllPosts();
    expect(second.map((post) => post.date)).toEqual([...second.map((post) => post.date)].sort().reverse());
  });
});
