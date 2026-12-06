import { describe, expect, it } from 'vitest';

import type EventType from 'src/interfaces/event';
import { featuredFrom, featuredUntil, selectFeaturedEvent } from './featuredEvent';

type Candidate = Pick<EventType, 'start' | 'end' | 'timeUnknown' | 'ticketSale'> & { slug: string };

const event = (start: string, extra: Partial<Candidate> = {}): Candidate => ({
  slug: start,
  start,
  end: null,
  timeUnknown: false,
  ticketSale: null,
  ...extra,
});

// Oslo is UTC+1 in winter and UTC+2 in summer.
const at = (time: string) => new Date(time);

describe('featuredFrom', () => {
  it('is midnight 30 days before the day the event starts, in Oslo', () => {
    expect(featuredFrom(event('2026-12-14T17:30'))).toEqual(at('2026-11-14T00:00:00+01:00'));
  });

  it('counts across a change to summer time', () => {
    expect(featuredFrom(event('2026-04-20T18:00'))).toEqual(at('2026-03-21T00:00:00+01:00'));
  });
});

describe('featuredUntil', () => {
  it('is midnight after the seventh day after the event', () => {
    expect(featuredUntil(event('2026-12-04T19:00'))).toEqual(at('2026-12-12T00:00:00+01:00'));
  });

  it('counts from the day the event ends', () => {
    expect(featuredUntil(event('2026-12-31T22:00', { end: '2027-01-01T01:00' }))).toEqual(
      at('2027-01-09T00:00:00+01:00'),
    );
  });
});

describe('selectFeaturedEvent', () => {
  const concert = event('2026-12-14T17:30');

  it('shows nothing more than 30 days before', () => {
    const { featured } = selectFeaturedEvent([concert], at('2026-11-13T23:59:00+01:00'));
    expect(featured).toBeNull();
  });

  it('shows an event from 30 days before', () => {
    const { featured } = selectFeaturedEvent([concert], at('2026-11-14T00:00:00+01:00'));
    expect(featured).toEqual({ event: concert, over: false, others: 0 });
  });

  it('shows an event while it is on', () => {
    const { featured } = selectFeaturedEvent([concert], at('2026-12-14T18:00:00+01:00'));
    expect(featured?.over).toBe(false);
  });

  it('shows the soonest event and counts the others coming up', () => {
    const later = event('2026-12-20T18:00');
    const { featured } = selectFeaturedEvent([later, concert], at('2026-12-01T12:00:00+01:00'));
    expect(featured).toEqual({ event: concert, over: false, others: 1 });
  });

  it('does not count events further away than 30 days as others', () => {
    const { featured } = selectFeaturedEvent([concert, event('2027-02-01T18:00')], at('2026-12-01T12:00:00+01:00'));
    expect(featured?.others).toBe(0);
  });

  it('shows an event as over for the week after it', () => {
    const { featured } = selectFeaturedEvent([concert], at('2026-12-21T23:59:00+01:00'));
    expect(featured).toEqual({ event: concert, over: true, others: 0 });
  });

  it('stops showing an event a week after it', () => {
    const { featured } = selectFeaturedEvent([concert], at('2026-12-22T00:00:00+01:00'));
    expect(featured).toBeNull();
  });

  it('lets the next event take over the week after, once it is within 30 days', () => {
    const before = event('2026-12-04T19:00');
    const { featured } = selectFeaturedEvent([before, concert], at('2026-12-06T12:00:00+01:00'));
    expect(featured).toEqual({ event: concert, over: false, others: 0 });
  });

  it('keeps showing the event that is over when the next is further away', () => {
    const before = event('2026-12-04T19:00');
    const next = event('2027-03-01T19:00');
    const { featured } = selectFeaturedEvent([before, next], at('2026-12-06T12:00:00+01:00'));
    expect(featured).toEqual({ event: before, over: true, others: 0 });
  });

  it('shows the event that was over most recently', () => {
    const first = event('2026-12-01T18:00');
    const second = event('2026-12-03T18:00');
    const { featured } = selectFeaturedEvent([second, first], at('2026-12-05T12:00:00+01:00'));
    expect(featured?.event).toBe(second);
  });

  it('never shows an event where tickets are not sold', () => {
    const closed = event('2026-10-27T17:00', { ticketSale: 'notSold' });
    expect(selectFeaturedEvent([closed], at('2026-10-20T12:00:00+02:00')).featured).toBeNull();
    expect(selectFeaturedEvent([closed], at('2026-10-30T12:00:00+01:00')).featured).toBeNull();
  });

  it('shows an event without a time until midnight after its day', () => {
    const unknown = event('2026-12-14T00:00', { timeUnknown: true });
    expect(selectFeaturedEvent([unknown], at('2026-12-14T23:00:00+01:00')).featured?.over).toBe(false);
    expect(selectFeaturedEvent([unknown], at('2026-12-15T00:00:00+01:00')).featured?.over).toBe(true);
  });

  describe('nextChange', () => {
    it('is when the next event starts being shown', () => {
      const { nextChange } = selectFeaturedEvent([concert], at('2026-11-01T12:00:00+01:00'));
      expect(nextChange).toEqual(at('2026-11-14T00:00:00+01:00'));
    });

    it('is when the shown event is over', () => {
      const { nextChange } = selectFeaturedEvent([concert], at('2026-12-01T12:00:00+01:00'));
      expect(nextChange).toEqual(at('2026-12-15T00:00:00+01:00'));
    });

    it('is when the week after ends', () => {
      const { nextChange } = selectFeaturedEvent([concert], at('2026-12-16T12:00:00+01:00'));
      expect(nextChange).toEqual(at('2026-12-22T00:00:00+01:00'));
    });

    it('is null when no event will be shown again', () => {
      const closed = event('2027-01-10T18:00', { ticketSale: 'notSold' });
      expect(selectFeaturedEvent([concert, closed], at('2026-12-22T00:00:00+01:00')).nextChange).toBeNull();
    });
  });
});
