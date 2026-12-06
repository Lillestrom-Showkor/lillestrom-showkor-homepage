import { describe, expect, it } from 'vitest';

import { coverSizes, gallerySizes } from './imageSizes';

describe('coverSizes', () => {
  it('is the box width for a square image', () => {
    expect(coverSizes({ width: 500, height: 500 }, 16)).toBe('16rem');
  });

  it('is the box width for a tall image, which fills the width and is cropped top and bottom', () => {
    expect(coverSizes({ width: 300, height: 600 }, 16)).toBe('16rem');
  });

  it('is as wide as a wide image is drawn when it fills the box height', () => {
    // The home page's cover photo.
    expect(coverSizes({ width: 2048, height: 787 }, 16)).toBe('42rem');
  });
});

describe('gallerySizes', () => {
  it('is one half again the row height for a square photo', () => {
    expect(gallerySizes({ width: 800, height: 800 })).toBe('(max-width: 40rem) min(11rem, 100vw), 15rem');
  });

  it('is wider for a wide photo, as it is as tall as the others in its row', () => {
    expect(gallerySizes({ width: 1500, height: 1000 })).toBe('(max-width: 40rem) min(16rem, 100vw), 23rem');
  });

  it('is never wider than the page', () => {
    expect(gallerySizes({ width: 6000, height: 1000 })).toBe('(max-width: 40rem) min(63rem, 100vw), 64rem');
  });
});
