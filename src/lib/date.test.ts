import { describe, expect, it } from 'vitest';

import { eventDateTime, formatEventTime, formatPostDate, formatShowsSummary } from './date';

describe('formatPostDate', () => {
  it('writes the date out in Norwegian, without a leading zero', () => {
    expect(formatPostDate('2026-12-06')).toBe('6. desember 2026');
    expect(formatPostDate('2024-05-30')).toBe('30. mai 2024');
  });

  it('gives the day of a date with a time, whatever the time', () => {
    expect(formatPostDate('2026-07-24T23:30')).toBe('24. juli 2026');
  });
});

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

describe('formatShowsSummary', () => {
  const show = (start: string, timeUnknown = false) => ({ start, end: null, timeUnknown });

  it('gives one show as formatEventTime does', () => {
    expect(formatShowsSummary([show('2026-12-12T15:00')])).toBe('lørdag 12. desember 2026 kl. 15:00');
  });

  it('gives the times of shows the same day', () => {
    expect(formatShowsSummary([show('2026-12-12T15:00'), show('2026-12-12T19:00')])).toBe(
      'lørdag 12. desember 2026 kl. 15:00 og 19:00',
    );
    expect(formatShowsSummary([show('2026-12-12T12:00'), show('2026-12-12T15:00'), show('2026-12-12T19:00')])).toBe(
      'lørdag 12. desember 2026 kl. 12:00, 15:00 og 19:00',
    );
  });

  it('gives the number of shows and the first and last day, shortened within a month or a year', () => {
    expect(formatShowsSummary([show('2026-12-05T18:00'), show('2026-12-12T15:00')])).toBe(
      '2 forestillinger fra 5. til 12. desember 2026',
    );
    expect(formatShowsSummary([show('2026-11-28T18:00'), show('2026-12-12T15:00')])).toBe(
      '2 forestillinger fra 28. november til 12. desember 2026',
    );
    expect(formatShowsSummary([show('2026-12-05T18:00'), show('2026-12-12T15:00'), show('2027-01-16T18:00')])).toBe(
      '3 forestillinger fra 5. desember 2026 til 16. januar 2027',
    );
  });

  it('gives no times for shows the same day when one has no time yet', () => {
    expect(formatShowsSummary([show('2026-12-12T00:00', true), show('2026-12-12T19:00')])).toBe(
      '2 forestillinger fra 12. til 12. desember 2026',
    );
  });
});
