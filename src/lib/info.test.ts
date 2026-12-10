import { existsSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import info from 'src/lib/info';

/**
 * The photos on the front page and at the top of other pages are chosen in the CMS under «Forside» and
 * the page's own singleton. A photo that isn't in public/ would only show up as a broken page, so stop the build here instead.
 */
const photos = [
  { name: 'forside.heroImage', photo: info.forside.heroImage },
  { name: 'forside.aboutImage', photo: info.forside.aboutImage },
  { name: 'forside.bookingImage', photo: info.forside.bookingImage },
  { name: 'forside.joinImage', photo: info.forside.joinImage },
  { name: 'aktuelt.banner', photo: info.aktuelt.banner },
  { name: 'arrangementer.banner', photo: info.arrangementer.banner },
  { name: 'kontakt.banner', photo: info.kontakt.banner },
  { name: 'opptak.banner', photo: info.opptak.banner },
  { name: 'aktuelt.defaultPostImage', photo: info.aktuelt.defaultPostImage },
];

describe('photos chosen in the CMS', () => {
  it.each(photos)('$name is in public/', ({ photo }) => {
    expect(existsSync(path.join(process.cwd(), 'public', photo.src))).toBe(true);
  });

  it.each(photos)('$name says what it shows, for those who cannot see it', ({ photo }) => {
    expect(photo.alt.trim()).not.toBe('');
  });
});

// The logo is chosen under «Om koret» and only goes to Google, so a missing file would go unnoticed.
it('the logo under «Om koret» is in public/', () => {
  expect(existsSync(path.join(process.cwd(), 'public', info.logo))).toBe(true);
});

// The icons of the links in the footer are chosen under «Om koret». A missing file is only a broken picture there.
it.each([...info.socialLinks, ...info.supportLinks])('the icon of the link $label is in public/', ({ icon }) => {
  expect(existsSync(path.join(process.cwd(), 'public', icon))).toBe(true);
});

// Google cuts a description after about 160 characters. The CMS stops a longer one, but not one written by hand.
it.each([
  { name: 'choir.description', description: info.description },
  { name: 'forside.description', description: info.forside.description },
  { name: 'aktuelt.description', description: info.aktuelt.description },
  { name: 'arrangementer.description', description: info.arrangementer.description },
  { name: 'kontakt.description', description: info.kontakt.description },
  { name: 'opptak.description', description: info.opptak.description },
])('$name is at most 160 characters', ({ description }) => {
  expect(description.length).toBeLessThanOrEqual(160);
});

// The texts of the pages are edited in the CMS, which requires them, but an empty one written by hand would leave a
// heading with nothing under it.
it.each([
  { name: 'choir.aboutText («Hvem er vi?» on the front page)', text: info.aboutText },
  { name: 'forside.bookingText («Konserter og opptredener»)', text: info.forside.bookingText },
  { name: 'forside.joinText («Bli med i koret?»)', text: info.forside.joinText },
  { name: 'kontakt.text', text: info.kontakt.text },
  { name: 'opptak.text', text: info.opptak.text },
])('$name is not empty', ({ text }) => {
  expect(text.trim()).not.toBe('');
});
