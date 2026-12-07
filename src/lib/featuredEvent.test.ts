import { describe, expect, it } from 'vitest';

import type EventType from 'src/types/event';
import { featuredFrom, featuredUntil, selectFeaturedEvent } from './featuredEvent';
import { testEvent } from './testEvent';

const event = (start: string, extra: Parameters<typeof testEvent>[1] = {}): EventType =>
  testEvent(start, { start, ...extra });

/** The only show of `event(start, extra)`. */
const show = (start: string, extra: Parameters<typeof testEvent>[1] = {}) => event(start, extra).shows[0];

// Oslo is UTC+1 in winter and UTC+2 in summer.
const at = (time: string) => new Date(time);

describe('featuredFrom', () => {
  it('is midnight 30 days before the day the event starts, in Oslo', () => {
    expect(featuredFrom(show('2026-12-14T17:30'))).toEqual(at('2026-11-14T00:00:00+01:00'));
  });

  it('counts across a change to summer time', () => {
    expect(featuredFrom(show('2026-04-20T18:00'))).toEqual(at('2026-03-21T00:00:00+01:00'));
  });
});

describe('featuredUntil', () => {
  it('is midnight after the seventh day after the event', () => {
    expect(featuredUntil(show('2026-12-04T19:00'))).toEqual(at('2026-12-12T00:00:00+01:00'));
  });

  it('counts from the day the event ends', () => {
    expect(featuredUntil(show('2026-12-31T22:00', { end: '2027-01-01T01:00' }))).toEqual(
      at('2027-01-09T00:00:00+01:00'),
    );
  });
});

describe('selectFeaturedEvent', () => {
  const concert = event('2026-12-14T17:30');

  it('shows nothing more than 30 days before', () => {
    const featured = selectFeaturedEvent([concert], at('2026-11-13T23:59:00+01:00'));
    expect(featured).toBeNull();
  });

  it('shows an event from 30 days before', () => {
    const featured = selectFeaturedEvent([concert], at('2026-11-14T00:00:00+01:00'));
    expect(featured).toEqual({ event: concert, show: concert.shows[0], over: false, others: 0 });
  });

  it('shows an event while it is on', () => {
    const featured = selectFeaturedEvent([concert], at('2026-12-14T18:00:00+01:00'));
    expect(featured?.over).toBe(false);
  });

  it('shows the soonest event and counts the others coming up', () => {
    const later = event('2026-12-20T18:00');
    const featured = selectFeaturedEvent([later, concert], at('2026-12-01T12:00:00+01:00'));
    expect(featured).toEqual({ event: concert, show: concert.shows[0], over: false, others: 1 });
  });

  it('does not count events further away than 30 days as others', () => {
    const featured = selectFeaturedEvent([concert, event('2027-02-01T18:00')], at('2026-12-01T12:00:00+01:00'));
    expect(featured?.others).toBe(0);
  });

  it('shows an event as over for the week after it', () => {
    const featured = selectFeaturedEvent([concert], at('2026-12-21T23:59:00+01:00'));
    expect(featured).toEqual({ event: concert, show: concert.shows[0], over: true, others: 0 });
  });

  it('stops showing an event a week after it', () => {
    const featured = selectFeaturedEvent([concert], at('2026-12-22T00:00:00+01:00'));
    expect(featured).toBeNull();
  });

  it('lets the next event take over the week after, once it is within 30 days', () => {
    const before = event('2026-12-04T19:00');
    const featured = selectFeaturedEvent([before, concert], at('2026-12-06T12:00:00+01:00'));
    expect(featured).toEqual({ event: concert, show: concert.shows[0], over: false, others: 0 });
  });

  it('keeps showing the event that is over when the next is further away', () => {
    const before = event('2026-12-04T19:00');
    const next = event('2027-03-01T19:00');
    const featured = selectFeaturedEvent([before, next], at('2026-12-06T12:00:00+01:00'));
    expect(featured).toEqual({ event: before, show: before.shows[0], over: true, others: 0 });
  });

  it('shows the event that was over most recently', () => {
    const first = event('2026-12-01T18:00');
    const second = event('2026-12-03T18:00');
    const featured = selectFeaturedEvent([second, first], at('2026-12-05T12:00:00+01:00'));
    expect(featured?.event).toBe(second);
  });

  it('never shows an event where tickets are not sold', () => {
    const closed = event('2026-10-27T17:00', { ticketSale: 'notSold' });
    expect(selectFeaturedEvent([closed], at('2026-10-20T12:00:00+02:00'))).toBeNull();
    expect(selectFeaturedEvent([closed], at('2026-10-30T12:00:00+01:00'))).toBeNull();
  });

  it('shows an event without a time until midnight after its day', () => {
    const unknown = event('2026-12-14T00:00', { timeUnknown: true });
    expect(selectFeaturedEvent([unknown], at('2026-12-14T23:00:00+01:00'))?.over).toBe(false);
    expect(selectFeaturedEvent([unknown], at('2026-12-15T00:00:00+01:00'))?.over).toBe(true);
  });

  describe('with several shows', () => {
    const run = event('run', {
      shows: [{ start: '2026-12-05T18:00' }, { start: '2026-12-12T15:00' }, { start: '2027-01-16T18:00' }],
    });

    it('shows the next show while there are more to come', () => {
      expect(selectFeaturedEvent([run], at('2026-12-06T12:00:00+01:00'))).toMatchObject({
        show: { start: '2026-12-12T15:00' },
        over: false,
      });
    });

    it('is shown from 30 days before its next show, and is over only after its last', () => {
      expect(selectFeaturedEvent([run], at('2026-12-13T12:00:00+01:00'))).toBeNull();
      expect(selectFeaturedEvent([run], at('2026-12-17T12:00:00+01:00'))).toMatchObject({
        show: { start: '2027-01-16T18:00' },
        over: false,
      });
      expect(selectFeaturedEvent([run], at('2027-01-18T12:00:00+01:00'))).toMatchObject({ over: true });
    });

    it('leaves out a show where tickets are not sold', () => {
      const closedFirst = event('c', {
        shows: [{ start: '2026-12-05T18:00', ticketSale: 'notSold' }, { start: '2026-12-12T18:00' }],
      });
      expect(selectFeaturedEvent([closedFirst], at('2026-12-01T12:00:00+01:00'))?.show.start).toBe('2026-12-12T18:00');
    });
  });
});
