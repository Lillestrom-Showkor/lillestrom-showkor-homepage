import { describe, expect, it } from 'vitest';

import { describePhoto } from './gallery';

describe('describePhoto', () => {
  it("gives the photo's place in the gallery and its alt text", () => {
    const images = [{ alt: 'Koret på scenen' }, { alt: 'Publikum synger med' }];
    expect(describePhoto(images, 1)).toBe('Bilde 2 av 2: Publikum synger med');
  });
});
