import { describe, expect, it } from 'vitest';

import { getAllEvents } from 'src/lib/events';
import sitemap from './sitemap';

describe('sitemap', () => {
  it('lists the page of every event', async () => {
    const urls = (await sitemap()).map((entry) => entry.url);
    for (const slug of getAllEvents().keys()) {
      expect(urls).toContain(`https://lillestromshowkor.no/arrangementer/${slug}`);
    }
  });
});
