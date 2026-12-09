import { describe, expect, it } from 'vitest';

import { LINKS_PER_SHOW, eventPageShows } from './eventPage';
import { testEvent } from './testEvent';

const url = 'https://www.hoopla.no/konsert';
const other = 'https://www.hoopla.no/annen';
const church = { location: 'Skårer kirke', address: 'Løkenåsveien 35', postalCode: '1473', city: 'Lørenskog' };
const churchPlace = 'Skårer kirke, Løkenåsveien 35, 1473 Lørenskog';
const hall = { location: 'Kulturhuset', address: null, postalCode: null, city: null };

// Like the example event: one show over, one sold out, one plain, and one elsewhere with its own link.
const run = testEvent('run', {
  ...church,
  ticketUrl: url,
  ticketSale: 'venue',
  prices: [{ group: null, amount: 250 }],
  shows: [
    { start: '2026-12-05T18:00', end: '2026-12-05T19:30' },
    { start: '2026-12-12T15:00', ticketSale: 'soldOut', ownTickets: true },
    { start: '2026-12-12T19:00' },
    { start: '2027-01-16T18:00', ...hall, ownPlace: true, ticketUrl: other, ownTickets: true },
  ],
});
const at = (time: string) => new Date(time);

describe('eventPageShows', () => {
  it('gives the place on every show when they differ, and only the tickets that differ on a show', () => {
    const page = eventPageShows(run, at('2026-12-06T12:00:00+01:00'));
    expect(page).toMatchObject({
      over: false,
      place: null,
      tickets: ['Kjøpes på nett eller på stedet', LINKS_PER_SHOW],
      // The shows sell tickets in two places, so there is no single button.
      buyUrl: null,
      prices: [{ group: null, amount: 250 }],
    });
    expect(
      page.lines.map(({ brief, place, ticketInfo, ticketUrl }) => ({ brief, place, ticketInfo, ticketUrl })),
    ).toEqual([
      { brief: true, place: null, ticketInfo: null, ticketUrl: null },
      { brief: false, place: churchPlace, ticketInfo: 'Utsolgt', ticketUrl: null },
      { brief: false, place: churchPlace, ticketInfo: null, ticketUrl: url },
      { brief: false, place: 'Kulturhuset', ticketInfo: null, ticketUrl: other },
    ]);
  });

  it('says the tickets once when every show still to come has the same', () => {
    const page = eventPageShows(run, at('2026-12-13T12:00:00+01:00'));
    expect(page).toMatchObject({ tickets: ['Kjøpes på nett eller på stedet'], buyUrl: other, place: 'Kulturhuset' });
    expect(page.lines[3]).toMatchObject({ place: null, ticketUrl: null });
  });

  it('gives a place on every show when no show is at the event place', () => {
    const elsewhere = testEvent('e', {
      ...church,
      shows: [
        { start: '2026-12-12T15:00', ...hall, ownPlace: true },
        { start: '2026-12-13T15:00', ...hall, location: 'Torvet', ownPlace: true },
      ],
    });
    const page = eventPageShows(elsewhere, at('2026-12-01T12:00:00+01:00'));
    expect(page.place).toBeNull();
    expect(page.lines.map((line) => line.place)).toEqual(['Kulturhuset', 'Torvet']);
  });

  it('says nothing about tickets once every show is over, and gives every show in full', () => {
    const page = eventPageShows(run, at('2027-02-01T12:00:00+01:00'));
    expect(page).toMatchObject({
      over: true,
      tickets: [],
      buyUrl: null,
      prices: [],
      place: null,
    });
    expect(page.lines.every((line) => line.over && !line.brief && line.ticketInfo === null)).toBe(true);
    expect(page.lines.map((line) => line.place)).toEqual([churchPlace, churchPlace, churchPlace, 'Kulturhuset']);
  });

  it('gives one show as before: its place and tickets once, nothing on its line', () => {
    const one = testEvent('one', { ...church, ticketUrl: url, prices: [{ group: null, amount: 100 }] });
    const page = eventPageShows(one, at('2026-11-01T12:00:00+01:00'));
    expect(page).toMatchObject({ place: 'Skårer kirke, Løkenåsveien 35, 1473 Lørenskog', buyUrl: url });
    expect(page.lines[0]).toMatchObject({ brief: false, place: null, ticketInfo: null, ticketUrl: null });
  });

  // A single show that is over isn't a block of its own, so marking it drew a dashed border round its date. Once
  // every show is over there is nothing to set them apart from.
  it('marks a show as over only while others are still to come', () => {
    const one = testEvent('one', { ...church, start: '2026-12-04T19:00' });
    const onePage = eventPageShows(one, at('2026-12-09T12:00:00+01:00'));
    expect(onePage.over).toBe(true);
    expect(onePage.lines.map((line) => [line.over, line.markedOver])).toEqual([[true, false]]);

    const page = eventPageShows(run, at('2026-12-06T12:00:00+01:00'));
    expect(page.lines.map((line) => line.markedOver)).toEqual([true, false, false, false]);
    const overPage = eventPageShows(run, at('2027-02-01T12:00:00+01:00'));
    expect(overPage.lines.every((line) => line.over && !line.markedOver)).toBe(true);
  });

  it('gives one button when every show still for sale has the same link, though one is sold out elsewhere', () => {
    const sameLink = testEvent('s', {
      ticketUrl: url,
      shows: [
        { start: '2026-12-12T15:00', ticketUrl: other, ticketSale: 'soldOut', ownTickets: true },
        { start: '2026-12-12T19:00' },
      ],
    });
    const page = eventPageShows(sameLink, at('2026-12-01T12:00:00+01:00'));
    expect(page).toMatchObject({ buyUrl: url, tickets: [] });
    expect(page.lines.map((line) => [line.ticketInfo, line.ticketUrl])).toEqual([
      ['Utsolgt', null],
      [null, null],
    ]);
  });

  it('leaves out the prices when every show still to come is sold out', () => {
    const page = eventPageShows(run, at('2026-12-12T16:00:00+01:00'));
    expect(page.prices).toHaveLength(1);
    const soldOut = testEvent('s', { ticketSale: 'soldOut', prices: [{ group: null, amount: 100 }] });
    expect(eventPageShows(soldOut, at('2026-11-01T12:00:00+01:00')).prices).toEqual([]);
  });
});
