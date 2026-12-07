import { describe, expect, it } from 'vitest';

import { eventDateTime, formatEventTime } from './date';

describe('formatEventTime', () => {
  it('gives the weekday, date and time in Norwegian', () => {
    expect(formatEventTime('2026-08-18T18:30', null)).toBe('tirsdag 18. august 2026 kl. 18:30');
  });

  it('adds only the end time for an end the same day', () => {
    expect(formatEventTime('2026-12-01T18:00', '2026-12-01T19:30')).toBe('tirsdag 1. desember 2026 kl. 18:00–19:30');
  });

  it('gives only the date, and says the time is coming, without a time', () => {
    expect(formatEventTime('2027-03-13T00:00', null, true)).toBe('lørdag 13. mars 2027, klokkeslett kommer');
  });

  it('gives only the date without a time, also with an end the same day', () => {
    expect(formatEventTime('2026-12-14T17:30', '2026-12-14T18:30', true)).toBe(
      'mandag 14. desember 2026, klokkeslett kommer',
    );
  });

  it('gives both dates without a time for an end on a later day', () => {
    expect(formatEventTime('2027-06-11T00:00', '2027-06-13T00:00', true)).toBe(
      'fredag 11. juni 2027 – søndag 13. juni 2027, klokkeslett kommer',
    );
  });

  it('gives the whole end for an end on a later day', () => {
    expect(formatEventTime('2026-12-31T22:00', '2027-01-01T01:00')).toBe(
      'torsdag 31. desember 2026 kl. 22:00 – fredag 1. januar 2027 kl. 01:00',
    );
  });
});

describe('eventDateTime', () => {
  it('is the start, with its time', () => {
    expect(eventDateTime({ start: '2026-12-04T19:00', timeUnknown: false })).toBe('2026-12-04T19:00');
  });

  it('is only the date when the time is not set yet', () => {
    expect(eventDateTime({ start: '2026-12-04T00:00', timeUnknown: true })).toBe('2026-12-04');
  });
});
