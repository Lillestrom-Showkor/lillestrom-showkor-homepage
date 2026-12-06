import { describe, expect, it } from 'vitest';

import { navCurrent } from './navigation';

describe('navCurrent', () => {
  it('marks the item on its own page', () => {
    expect(navCurrent('/arrangementer', '/arrangementer')).toBe('page');
    expect(navCurrent('/', '/')).toBe('page');
  });

  it('marks the item on a page under it', () => {
    expect(navCurrent('/arrangementer', '/arrangementer/2026-12-14-julekonsert')).toBe('true');
    expect(navCurrent('/aktuelt', '/aktuelt/side/2', ['/aktuelt', '/posts'])).toBe('true');
  });

  it('marks the item on a page in another of its sections', () => {
    expect(navCurrent('/aktuelt', '/posts/julekonsert', ['/aktuelt', '/posts'])).toBe('true');
  });

  it('does not mark the item elsewhere', () => {
    expect(navCurrent('/arrangementer', '/kontakt')).toBeUndefined();
    expect(navCurrent('/arrangementer', '/arrangementer-arkiv')).toBeUndefined();
    expect(navCurrent('/aktuelt', '/arrangementer/julekonsert', ['/aktuelt', '/posts'])).toBeUndefined();
    expect(navCurrent('/arrangementer', null)).toBeUndefined();
  });

  it('marks Hjem only on the front page', () => {
    expect(navCurrent('/', '/arrangementer')).toBeUndefined();
    expect(navCurrent('/', '/posts/julekonsert')).toBeUndefined();
  });
});
