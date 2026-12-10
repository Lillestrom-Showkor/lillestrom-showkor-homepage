import { describe, expect, it } from 'vitest';

import { eventSocialLinks } from './socialLinks';

describe('eventSocialLinks', () => {
  // The links were picked by their name, so renaming «Instagram» in the CMS removed it from Arrangementer.
  it('picks Instagram and Facebook by their address, whatever they are called', () => {
    const links = [
      { label: 'Følg oss på Instagram', url: 'https://www.instagram.com/lillestromshowkor/' },
      { label: 'YouTube', url: 'https://www.youtube.com/@koret' },
      { label: 'FB', url: 'https://facebook.com/lillestromshowkor' },
      { label: 'Grasrotandelen', url: 'https://www.norsk-tipping.no/' },
    ];
    expect(eventSocialLinks(links).map((link) => link.label)).toEqual(['Følg oss på Instagram', 'FB']);
  });

  it('leaves out addresses that only look like them', () => {
    expect(eventSocialLinks([{ url: 'https://notfacebook.com/' }, { url: 'https://instagram.com.example/' }])).toEqual(
      [],
    );
  });
});
