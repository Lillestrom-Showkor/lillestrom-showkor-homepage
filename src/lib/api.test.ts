import { describe, expect, it } from 'vitest';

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
