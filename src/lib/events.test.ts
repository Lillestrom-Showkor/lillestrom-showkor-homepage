import fs from 'fs';
import os from 'os';
import { join } from 'path';
import { afterEach, describe, expect, it } from 'vitest';

import type EventType from 'src/interfaces/event';
import { getPostSlugs, getPostBySlug } from './api';
import {
  assertNoDuplicateEvents,
  eventOver,
  getAllEvents,
  groupShows,
  parseEvent,
  postEventRuns,
  postsByEvent,
  resolvePostEvents,
  runIndex,
  splitEvents,
  firstParagraph,
} from './events';
import parseMarkdown from './markdown';

const event = (slug: string, extra: Partial<EventType> = {}): EventType => ({
  slug,
  name: 'Julekonsert',
  start: '2026-12-01T18:00',
  end: null,
  timeUnknown: false,
  location: 'Lillestrøm Torv',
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
  ...extra,
});

describe('parseEvent', () => {
  it('reads the fields, with empty optional fields as null', () => {
    const data = {
      name: 'Julekonsert',
      start: '2026-12-01T18:00',
      end: '',
      location: 'Lillestrøm Torv',
      address: '',
    };
    expect(parseEvent('2026-12-01-julekonsert', data)).toEqual(event('2026-12-01-julekonsert'));
  });

  it('reads an unquoted YAML time', () => {
    const data = { name: 'Konsert', start: new Date('2026-12-01T18:00:00Z'), location: 'Torvet' };
    expect(parseEvent('e', data).start).toBe('2026-12-01T18:00');
  });

  it('requires a name, a start time and a place', () => {
    expect(() => parseEvent('e', { start: '2026-12-01T18:00', location: 'Torvet' })).toThrow('`name` in event `e`');
    expect(() => parseEvent('e', { name: 'Konsert', start: '1. desember', location: 'Torvet' })).toThrow(
      '`start` in event `e`',
    );
    expect(() => parseEvent('e', { name: 'Konsert', start: '2026-12-01T18:00' })).toThrow('`location` in event `e`');
  });

  it('reads a postal code, also one written without quotes', () => {
    const data = { name: 'Konsert', start: '2026-12-01T18:00', location: 'Torvet', postalCode: '1473' };
    expect(parseEvent('e', data).postalCode).toBe('1473');
    expect(parseEvent('e', { ...data, postalCode: 1473 }).postalCode).toBe('1473');
  });

  it('keeps the leading zero of a postal code read as a number', () => {
    const data = { name: 'Konsert', start: '2026-12-01T18:00', location: 'Torvet', postalCode: 150 };
    expect(parseEvent('e', data).postalCode).toBe('0150');
  });

  it('rejects a postal code that is not four digits', () => {
    const data = { name: 'Konsert', start: '2026-12-01T18:00', location: 'Torvet', postalCode: '1473 Lørenskog' };
    expect(() => parseEvent('e', data)).toThrow('`postalCode` in event `e` must be four digits');
  });

  it('reads whether the time is set', () => {
    const data = { name: 'Konsert', start: '2026-12-01T00:00', location: 'Torvet' };
    expect(parseEvent('e', data).timeUnknown).toBe(false);
    expect(parseEvent('e', { ...data, timeUnknown: true }).timeUnknown).toBe(true);
  });

  it('keeps an end while the time is not set', () => {
    // As saved by the CMS when the box is ticked on an event that has an end.
    const data = { name: 'Konsert', start: '2026-12-14T17:30', end: '2026-12-14T18:30', location: 'Torvet' };
    const parsed = parseEvent('e', { ...data, timeUnknown: true });
    expect(parsed).toMatchObject({ end: '2026-12-14T18:30', timeUnknown: true });
  });

  it('rejects an end before the start', () => {
    const data = { name: 'Konsert', start: '2026-12-01T18:00', end: '2026-12-01T17:00', location: 'Torvet' };
    expect(() => parseEvent('e', data)).toThrow('`end` in event `e`');
  });

  const base = { name: 'Konsert', start: '2026-12-01T18:00', location: 'Torvet' };

  it('reads the description and its first paragraph as plain text', () => {
    const description = 'Bli med på **årets** [julekonsert](https://example.com)!\n\nDørene åpner 18:30.';
    expect(parseEvent('e', { ...base, description })).toMatchObject({
      description,
      excerpt: 'Bli med på årets julekonsert!',
    });
  });

  it('reads the image and its description, and leaves out a description without an image', () => {
    const image = '/images/events/e/plakat.jpg';
    expect(parseEvent('e', { ...base, image, imageAlt: 'Plakaten' })).toMatchObject({ image, imageAlt: 'Plakaten' });
    expect(parseEvent('e', { ...base, image: '', imageAlt: 'Plakaten' })).toMatchObject({
      image: null,
      imageAlt: null,
    });
  });

  it('rejects an image that is not a path in public/', () => {
    expect(() => parseEvent('e', { ...base, image: 'plakat.jpg' })).toThrow('`image` in event `e`');
  });

  it('reads the ticket and Facebook links', () => {
    const data = {
      ...base,
      ticketUrl: ' https://www.hoopla.no/konsert ',
      facebookUrl: 'https://www.facebook.com/events/123',
    };
    expect(parseEvent('e', data)).toMatchObject({
      ticketUrl: 'https://www.hoopla.no/konsert',
      facebookUrl: 'https://www.facebook.com/events/123',
    });
  });

  it('reads how tickets are sold, also together with a ticket link', () => {
    expect(parseEvent('e', { ...base, ticketSale: 'venue' }).ticketSale).toBe('venue');
    for (const sale of ['free', 'soldOut', 'notSold']) {
      expect(parseEvent('e', { ...base, ticketSale: sale }).ticketSale).toBe(sale);
    }
    const soldOut = parseEvent('e', { ...base, ticketSale: 'soldOut', ticketUrl: 'https://www.hoopla.no/konsert' });
    expect(soldOut).toMatchObject({ ticketSale: 'soldOut', ticketUrl: 'https://www.hoopla.no/konsert' });
    expect(parseEvent('e', { ...base, ticketSale: '' }).ticketSale).toBeNull();
    const both = parseEvent('e', { ...base, ticketSale: 'venue', ticketUrl: 'https://www.hoopla.no/konsert' });
    expect(both).toMatchObject({ ticketSale: 'venue', ticketUrl: 'https://www.hoopla.no/konsert' });
  });

  it('rejects an unknown ticket sale, and a ticket link for an event that sells no tickets', () => {
    expect(() => parseEvent('e', { ...base, ticketSale: 'door' })).toThrow('`ticketSale` in event `e`');
    for (const sale of ['free', 'notSold']) {
      expect(() => parseEvent('e', { ...base, ticketSale: sale, ticketUrl: 'https://www.hoopla.no/konsert' })).toThrow(
        '`ticketSale` says no tickets are sold',
      );
    }
  });

  it('reads ticket prices, with or without a group', () => {
    const prices = [{ group: 'Voksne ', amount: 250 }, { group: '', amount: '100' }, { amount: 0 }];
    expect(parseEvent('e', { ...base, prices }).prices).toEqual([
      { group: 'Voksne', amount: 250 },
      { group: null, amount: 100 },
      { group: null, amount: 0 },
    ]);
    expect(parseEvent('e', base).prices).toEqual([]);
  });

  it('rejects a price that is not a whole number of kroner', () => {
    for (const amount of [undefined, -50, 99.5, '250 kr']) {
      expect(() => parseEvent('e', { ...base, prices: [{ group: 'Voksne', amount }] })).toThrow(
        '`amount` in whole kroner',
      );
    }
    expect(() => parseEvent('e', { ...base, prices: '250' })).toThrow('`prices` in event `e`');
  });

  it('rejects prices for an event that sells no tickets', () => {
    for (const sale of ['free', 'notSold']) {
      expect(() => parseEvent('e', { ...base, ticketSale: sale, prices: [{ amount: 250 }] })).toThrow(
        '`ticketSale` says no tickets are sold',
      );
    }
  });

  it('rejects links that are not web addresses', () => {
    expect(() => parseEvent('e', { ...base, ticketUrl: 'www.hoopla.no' })).toThrow('`ticketUrl` in event `e`');
    expect(() => parseEvent('e', { ...base, facebookUrl: 'javascript:alert(1)' })).toThrow(
      '`facebookUrl` in event `e`',
    );
  });
});

describe('firstParagraph', () => {
  it('skips headings and returns null without a paragraph', () => {
    expect(firstParagraph('# Program\n\nSanger fra *musikaler*.')).toBe('Sanger fra musikaler.');
    expect(firstParagraph('# Bare en overskrift')).toBeNull();
    expect(firstParagraph(null)).toBeNull();
  });
});

describe('assertNoDuplicateEvents', () => {
  it('allows the same place at different times', () => {
    expect(() => assertNoDuplicateEvents([event('a'), event('b', { start: '2026-12-09T18:00' })])).not.toThrow();
  });

  it('allows two events without a time at the same placeholder time and place', () => {
    const noTime = { start: '2026-12-01T00:00', timeUnknown: true };
    expect(() => assertNoDuplicateEvents([event('a', noTime), event('b', noTime)])).not.toThrow();
  });

  it('stops on two events with the same start and place, ignoring case', () => {
    expect(() => assertNoDuplicateEvents([event('a'), event('b', { location: 'lillestrøm torv ' })])).toThrow(
      'Events `a` and `b` have the same start and place',
    );
  });
});

describe('getAllEvents', () => {
  let directory: string | null = null;
  afterEach(() => {
    if (directory) fs.rmSync(directory, { recursive: true, force: true });
    directory = null;
  });

  it('reads the YAML files, oldest first, keyed by file name', () => {
    directory = fs.mkdtempSync(join(os.tmpdir(), 'events-'));
    fs.writeFileSync(join(directory, '2026-12-09-b.yml'), "name: 'B'\nstart: '2026-12-09T18:00'\nlocation: 'Torvet'\n");
    fs.writeFileSync(join(directory, '2026-12-01-a.yml'), "name: 'A'\nstart: '2026-12-01T18:00'\nlocation: 'Kirken'\n");
    fs.writeFileSync(join(directory, 'README.txt'), 'not an event');
    expect([...getAllEvents(directory).keys()]).toEqual(['2026-12-01-a', '2026-12-09-b']);
  });

  it('is empty without the folder', () => {
    expect(getAllEvents(join(os.tmpdir(), 'no-such-events-folder')).size).toBe(0);
  });
});

describe('resolvePostEvents', () => {
  const events = new Map([
    ['a', event('a')],
    ['b', event('b', { start: '2026-12-09T18:00' })],
  ]);

  it('returns the linked events in the order of the post, once each', () => {
    expect(resolvePostEvents('p', ['b', 'a', 'b'], events).map((e) => e.slug)).toEqual(['b', 'a']);
  });

  it('is empty without links', () => {
    expect(resolvePostEvents('p', undefined, events)).toEqual([]);
    expect(resolvePostEvents('p', '', events)).toEqual([]);
  });

  it('stops on a link to an event that does not exist', () => {
    expect(() => resolvePostEvents('p', ['c'], events)).toThrow('Post `p` links to event `c`');
  });

  it('stops on the old inline event details', () => {
    expect(() => resolvePostEvents('p', [{ start: '2026-12-01T18:00', location: 'Torvet' }], events)).toThrow(
      'Post `p` links to event',
    );
  });
});

describe('postsByEvent', () => {
  it('finds every post that links to each event, newest post first', () => {
    const a = event('a');
    const b = event('b', { start: '2026-12-09T18:00' });
    const posts = [
      { slug: 'invitasjon', date: '2026-11-01', events: [a, b] },
      { slug: 'takk', date: '2026-12-10', events: [a] },
      { slug: 'annet', date: '2026-10-01', events: [] },
    ];
    expect(postsByEvent(posts)).toEqual(
      new Map([
        ['a', ['takk', 'invitasjon']],
        ['b', ['invitasjon']],
      ]),
    );
  });
});

describe('parseMarkdown', () => {
  it('resolves the event links of a post', async () => {
    const markdown = "---\ntitle: 'Konsert'\ndate: '2026-11-01'\nevents:\n  - 'a'\n---\n\nTekst.\n";
    const post = await parseMarkdown('p', markdown, new Map([['a', event('a')]]));
    expect(post.events).toEqual([event('a')]);
  });
});

describe('the events and posts in data/', () => {
  it('load, and every link from a post points to an event', async () => {
    const events = getAllEvents();
    for (const slug of getPostSlugs()) await getPostBySlug(slug, events);
  });
});

describe('eventOver', () => {
  it('is the end time, in the site time zone', () => {
    expect(eventOver(event('a', { end: '2026-12-01T19:30' }))).toEqual(new Date('2026-12-01T19:30:00+01:00'));
  });

  it('is midnight after the start day without an end', () => {
    expect(eventOver(event('a'))).toEqual(new Date('2026-12-02T00:00:00+01:00'));
  });

  it('is midnight after the start day without a time, whatever the placeholder time', () => {
    const noTime = event('a', { start: '2026-12-01T23:59', timeUnknown: true });
    expect(eventOver(noTime)).toEqual(new Date('2026-12-02T00:00:00+01:00'));
  });

  it('ignores the end time without a time, but not the end day', () => {
    const sameDay = event('a', { start: '2026-12-14T17:30', end: '2026-12-14T18:30', timeUnknown: true });
    expect(eventOver(sameDay)).toEqual(new Date('2026-12-15T00:00:00+01:00'));
    const laterDay = event('a', { start: '2026-12-12T00:00', end: '2026-12-14T00:00', timeUnknown: true });
    expect(eventOver(laterDay)).toEqual(new Date('2026-12-15T00:00:00+01:00'));
  });

  it('uses summer time in summer', () => {
    expect(eventOver(event('a', { start: '2026-08-18T18:30' }))).toEqual(new Date('2026-08-19T00:00:00+02:00'));
  });

  it('counts across months and years', () => {
    expect(eventOver(event('a', { start: '2026-12-31T22:00' }))).toEqual(new Date('2027-01-01T00:00:00+01:00'));
  });
});

describe('splitEvents', () => {
  const early = event('early', { start: '2026-12-01T18:00', end: '2026-12-01T19:30' });
  const middle = event('middle', { start: '2026-12-09T18:00' });
  const late = event('late', { start: '2026-12-20T18:00' });

  it('lists upcoming events soonest first and past events newest first', () => {
    const { upcoming, past } = splitEvents([late, early, middle], new Date('2026-12-10T12:00:00+01:00'));
    expect(upcoming.map((e) => e.slug)).toEqual(['late']);
    expect(past.map((e) => e.slug)).toEqual(['middle', 'early']);
  });

  it('keeps an event upcoming while it is going on, and moves it to the past when it ends', () => {
    expect(splitEvents([early], new Date('2026-12-01T19:29:00+01:00')).upcoming).toEqual([early]);
    expect(splitEvents([early], new Date('2026-12-01T19:30:00+01:00')).past).toEqual([early]);
  });

  it('keeps an event without an end upcoming for the rest of its day', () => {
    expect(splitEvents([middle], new Date('2026-12-09T23:59:00+01:00')).upcoming).toEqual([middle]);
    expect(splitEvents([middle], new Date('2026-12-10T00:00:00+01:00')).past).toEqual([middle]);
  });

  it('gives when the first upcoming event is over as the next change', () => {
    const { nextChange } = splitEvents([late, middle, early], new Date('2026-12-05T12:00:00+01:00'));
    expect(nextChange).toEqual(new Date('2026-12-10T00:00:00+01:00'));
  });

  it('has no next change without upcoming events', () => {
    expect(splitEvents([early], new Date('2027-01-01T00:00:00+01:00')).nextChange).toBeNull();
  });
});

describe('groupShows', () => {
  const show = (slug: string, start: string, extra: Partial<EventType> = {}) => event(slug, { start, ...extra });
  const slugs = (groups: EventType[][]) => groups.map((group) => group.map((e) => e.slug));

  it('groups shows with the same name and place, in order of start', () => {
    const groups = groupShows([
      show('sat-evening', '2027-03-13T19:00'),
      show('fri', '2027-03-12T19:00'),
      show('sat-day', '2027-03-13T15:00'),
    ]);
    expect(slugs(groups)).toEqual([['fri', 'sat-day', 'sat-evening']]);
  });

  it('ignores case and spaces at the ends of the name and place', () => {
    const groups = groupShows([
      show('a', '2027-03-12T19:00'),
      show('b', '2027-03-13T19:00', { name: ' julekonsert', location: 'LILLESTRØM TORV ' }),
    ]);
    expect(slugs(groups)).toEqual([['a', 'b']]);
  });

  it('keeps events with another name or place apart', () => {
    const groups = groupShows([
      show('a', '2027-03-12T19:00'),
      show('b', '2027-03-13T19:00', { name: 'Vårkonsert' }),
      show('c', '2027-03-14T19:00', { location: 'Kulturhuset' }),
    ]);
    expect(slugs(groups)).toEqual([['a'], ['b'], ['c']]);
  });

  it('starts a new group when the next show is more than a week later', () => {
    const groups = groupShows([
      show('2026', '2026-08-18T18:30'),
      show('2027', '2027-08-17T18:30'),
      show('week-later', '2027-08-24T18:30'),
      show('too-late', '2027-08-31T18:31'),
    ]);
    expect(slugs(groups)).toEqual([['2026'], ['2027', 'week-later'], ['too-late']]);
  });

  it('orders groups by their first show, with other events in between', () => {
    const groups = groupShows([
      show('run-2', '2027-03-14T19:00'),
      show('other', '2027-03-13T12:00', { name: 'Vårkonsert' }),
      show('run-1', '2027-03-12T19:00'),
    ]);
    expect(slugs(groups)).toEqual([['run-1', 'run-2'], ['other']]);
  });
});

describe('runIndex', () => {
  const events = [
    event('vaar', { name: 'Vårkonsert', start: '2026-04-10T19:00' }),
    event('jul-fre', { start: '2026-12-04T19:00' }),
    event('jul-lor', { start: '2026-12-05T19:00' }),
    event('apen', { name: 'Åpen korøvelse', start: '2026-08-18T18:30' }),
  ];

  it('gives the place of the run among all runs, by first show', () => {
    expect(runIndex(events, 'vaar')).toBe(0);
    expect(runIndex(events, 'apen')).toBe(1);
  });

  it('gives every show of a run the same place', () => {
    expect(runIndex(events, 'jul-fre')).toBe(2);
    expect(runIndex(events, 'jul-lor')).toBe(2);
  });

  it('gives -1 for an event that is not among them', () => {
    expect(runIndex(events, 'missing')).toBe(-1);
  });
});

describe('postEventRuns', () => {
  const vaar = event('vaar', { name: 'Vårkonsert', start: '2026-04-10T19:00' });
  const apen = event('apen', { name: 'Åpen korøvelse', start: '2026-08-18T18:30' });
  const julFre = event('jul-fre', { start: '2026-12-04T19:00' });
  const julLor = event('jul-lor', { start: '2026-12-05T19:00' });
  const all = [julLor, apen, vaar, julFre];
  const shape = (runs: { index: number; shows: EventType[] }[]) =>
    runs.map(({ index, shows }) => ({ index, shows: shows.map((show) => show.slug) }));

  it('has the same place, and so colour, as among all events, not only the linked ones', () => {
    expect(shape(postEventRuns([apen], all))).toEqual([{ index: 1, shows: ['apen'] }]);
  });

  it('puts shows of the same event in one run, by start', () => {
    expect(shape(postEventRuns([julLor, julFre], all))).toEqual([{ index: 2, shows: ['jul-fre', 'jul-lor'] }]);
  });

  it('leaves out the shows of a run the post does not link to', () => {
    expect(shape(postEventRuns([julLor], all))).toEqual([{ index: 2, shows: ['jul-lor'] }]);
  });

  it('gives a run for each event, ordered by first show', () => {
    expect(shape(postEventRuns([julFre, vaar], all))).toEqual([
      { index: 0, shows: ['vaar'] },
      { index: 2, shows: ['jul-fre'] },
    ]);
  });

  it('is empty for a post without events', () => {
    expect(postEventRuns([], all)).toEqual([]);
  });
});
