import { describe, expect, it } from 'vitest';

import { copyrightYear, yearInSiteTimeZone } from './year';

describe('yearInSiteTimeZone', () => {
  it('is already the new year in Norway before midnight UTC', () => {
    expect(yearInSiteTimeZone(new Date('2026-12-31T23:30:00Z'))).toBe(2027);
  });

  it('is still the old year in Norway just before midnight Norwegian time', () => {
    expect(yearInSiteTimeZone(new Date('2026-12-31T22:59:00Z'))).toBe(2026);
  });
});

describe('copyrightYear', () => {
  it('is the build year in the year the site was built', () => {
    expect(copyrightYear(2026, new Date('2026-06-01T12:00:00Z'))).toBe(2026);
  });

  it('is the current year when the site was built in an earlier year', () => {
    expect(copyrightYear(2026, new Date('2027-01-02T12:00:00Z'))).toBe(2027);
  });

  it('is the build year when the visitor’s clock is behind it', () => {
    expect(copyrightYear(2026, new Date('2020-01-01T12:00:00Z'))).toBe(2026);
  });
});
