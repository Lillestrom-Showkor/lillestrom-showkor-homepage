import { describe, expect, it } from 'vitest';

import { coverSizes } from './imageSizes';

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
