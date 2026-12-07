import { describe, expect, it } from 'vitest';

import { getPostSlugs } from './api';
import { getAllEvents } from './events';

/**
 * A post's or event's address is its file name. A letter like ø is percent-encoded in the address
 * (`lillestr%C3%B8m`), which is hard to read or type and has to be decoded before the file can be found. The CMS
 * writes plain letters (see `slug` in public/admin/config.yml); this catches a file added by hand.
 */
const PLAIN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe('file names in data/', () => {
  it.each(getPostSlugs())('post %s uses only a–z, 0–9 and hyphens', (slug) => {
    expect(slug).toMatch(PLAIN);
  });

  it.each([...getAllEvents().keys()])('event %s uses only a–z, 0–9 and hyphens', (slug) => {
    expect(slug).toMatch(PLAIN);
  });
});
