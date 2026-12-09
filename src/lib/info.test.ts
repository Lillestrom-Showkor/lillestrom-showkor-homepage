import { existsSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import info from 'src/lib/info';

/**
 * The front page's photos are chosen in the CMS under «Innstillinger». A photo that isn't in public/ would only
 * show up as a broken front page, so stop the build here instead.
 */
const photos = [
  { name: 'heroImage', photo: info.heroImage },
  { name: 'aboutImage', photo: info.aboutImage },
];

describe('photos in data/settings.json', () => {
  it.each(photos)('$name is in public/', ({ photo }) => {
    expect(existsSync(path.join(process.cwd(), 'public', photo.src))).toBe(true);
  });

  it.each(photos)('$name says what it shows, for those who cannot see it', ({ photo }) => {
    expect(photo.alt.trim()).not.toBe('');
  });
});
