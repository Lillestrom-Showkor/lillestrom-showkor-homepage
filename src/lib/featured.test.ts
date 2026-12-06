import { describe, expect, it } from 'vitest';

import type EventType from 'src/interfaces/event';
import { featuredUntil, lastFeaturedDay, revalidateSeconds, selectFeaturedPost } from './featured';

type Candidate = { slug: string; date: string; expires: string | null; events: EventType[] };

const event = (start: string, end: string | null = null): EventType => ({
  slug: start,
  name: 'Konsert',
  start,
  end,
  timeUnknown: false,
  location: 'Øvingslokalet',
  address: null,
  postalCode: null,
  city: null,
  image: null,
  imageAlt: null,
  description: null,
  excerpt: null,
  ticketUrl: null,
  ticketSale: null,
  prices: [],
  facebookUrl: null,
});

const post = (date: string, extra: Partial<Candidate> = {}): Candidate => ({
  slug: date,
  date,
  expires: null,
  events: [],
  ...extra,
});

describe('lastFeaturedDay', () => {
  it('is 90 days after the post date without expires or events', () => {
    expect(lastFeaturedDay(post('2026-01-10'))).toBe('2026-04-10');
  });

  it('counts across months and years', () => {
    expect(lastFeaturedDay(post('2026-12-20'))).toBe('2027-03-20');
  });

  it('is the day of the last event when the post has events', () => {
    const p = post('2026-10-01', { events: [event('2026-12-09T18:00'), event('2026-12-01T18:00')] });
    expect(lastFeaturedDay(p)).toBe('2026-12-09');
  });

  it('uses the end of an event that ends on a later day', () => {
    const p = post('2026-10-01', { events: [event('2026-12-31T22:00', '2027-01-01T01:00')] });
    expect(lastFeaturedDay(p)).toBe('2027-01-01');
  });

  it('is 90 days after the post date when all events were before it', () => {
    const p = post('2026-12-10', { events: [event('2026-12-09T18:00')] });
    expect(lastFeaturedDay(p)).toBe('2027-03-10');
  });

  it('counts an event on the post date as before it', () => {
    const p = post('2026-12-09', { events: [event('2026-12-09T18:00')] });
    expect(lastFeaturedDay(p)).toBe('2027-03-09');
  });

  it('counts an event that ends on the post date as before it', () => {
    const p = post('2027-01-01', { events: [event('2026-12-31T22:00', '2027-01-01T01:00')] });
    expect(lastFeaturedDay(p)).toBe('2027-04-01');
  });

  it('is the day of the next event when the post has both past and later events', () => {
    const p = post('2026-12-10', { events: [event('2026-12-09T18:00'), event('2027-02-14T18:00')] });
    expect(lastFeaturedDay(p)).toBe('2027-02-14');
  });

  it('is expires when set, even with events', () => {
    const p = post('2026-10-01', { expires: '2026-10-05', events: [event('2026-12-09T18:00')] });
    expect(lastFeaturedDay(p)).toBe('2026-10-05');
  });
});

describe('featuredUntil', () => {
  it('is midnight after the last day, Norwegian winter time', () => {
    expect(featuredUntil(post('2026-01-01', { expires: '2026-12-24' })).toISOString()).toBe('2026-12-24T23:00:00.000Z');
  });

  it('is midnight after the last day, Norwegian summer time', () => {
    expect(featuredUntil(post('2026-01-01', { expires: '2026-07-01' })).toISOString()).toBe('2026-07-01T22:00:00.000Z');
  });
});

describe('selectFeaturedPost', () => {
  const now = new Date('2026-12-06T12:00:00Z');

  it('is null with no posts', () => {
    expect(selectFeaturedPost([], now)).toBeNull();
  });

  it('is null when all posts have expired', () => {
    expect(selectFeaturedPost([post('2026-07-24'), post('2025-11-21')], now)).toBeNull();
  });

  it('picks the newest post that has not expired', () => {
    const older = post('2026-11-20');
    const newer = post('2026-12-01');
    expect(selectFeaturedPost([older, newer], now)?.post).toBe(newer);
  });

  it('skips a newer post that has expired', () => {
    const expiredNewer = post('2026-12-01', { expires: '2026-12-05' });
    const older = post('2026-11-20');
    expect(selectFeaturedPost([expiredNewer, older], now)?.post).toBe(older);
  });

  it('keeps an older post whose event is still ahead', () => {
    const concert = post('2026-09-01', { events: [event('2026-12-20T18:00')] });
    expect(selectFeaturedPost([concert], now)?.post).toBe(concert);
  });

  it('features a post written after its concert', () => {
    const recap = post('2026-12-02', { events: [event('2026-12-01T18:00')] });
    const older = post('2026-11-20');
    expect(selectFeaturedPost([older, recap], now)?.post).toBe(recap);
  });

  it('still features the post on its last day', () => {
    const p = post('2026-11-01', { expires: '2026-12-06' });
    expect(selectFeaturedPost([p], new Date('2026-12-06T22:59:00Z'))?.post).toBe(p);
    expect(selectFeaturedPost([p], new Date('2026-12-06T23:00:00Z'))).toBeNull();
  });

  it('says when the featured post expires', () => {
    const p = post('2026-11-01', { expires: '2026-12-10' });
    expect(selectFeaturedPost([p], now)?.until.toISOString()).toBe('2026-12-10T23:00:00.000Z');
  });
});

describe('revalidateSeconds', () => {
  const now = new Date('2026-12-06T12:00:00Z');

  it('does not revalidate without a featured post', () => {
    expect(revalidateSeconds(null, now)).toBe(false);
  });

  it('revalidates when the featured post expires', () => {
    expect(revalidateSeconds(new Date('2026-12-06T15:00:00Z'), now)).toBe(3 * 60 * 60);
  });

  it('revalidates at least once a day', () => {
    expect(revalidateSeconds(new Date('2026-12-20T00:00:00Z'), now)).toBe(24 * 60 * 60);
  });

  it('waits at least a minute', () => {
    expect(revalidateSeconds(new Date('2026-12-06T12:00:10Z'), now)).toBe(60);
    expect(revalidateSeconds(new Date('2026-12-06T11:00:00Z'), now)).toBe(60);
  });
});
