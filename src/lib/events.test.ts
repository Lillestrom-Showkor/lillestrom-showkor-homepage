import fs from 'fs';
import path from 'path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parse } from 'yaml';

import { getPostSlugs, getPostBySlug } from './api';
import {
  assertNoDuplicateEvents,
  eventIndex,
  eventOver,
  eventShows,
  getAllEvents,
  parseEventFiles,
  parseEvent,
  postEventCards,
  postsByEvent,
  resolvePostEvents,
  samePlace,
  showOver,
  splitEvents,
  upcomingShows,
  firstParagraph,
} from './events';
import parseMarkdown from './markdown';
import { testEvent as event } from './testEvent';

describe('parseEvent', () => {
  const base = { name: 'Konsert', location: 'Torvet', shows: [{ start: '2026-12-01T18:00' }] };
  const withShow = (show: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({
    ...base,
    ...extra,
    shows: [{ start: '2026-12-01T18:00', ...show }],
  });

  it('reads the fields, with empty optional fields as null', () => {
    const data = {
      name: 'Julekonsert',
      shows: [{ start: '2026-12-01T18:00', end: '' }],
      location: 'Lillestrøm Torv',
      address: '',
    };
    expect(parseEvent('2026-12-01-julekonsert', data)).toEqual(event('2026-12-01-julekonsert'));
  });

  it('reads an unquoted YAML time', () => {
    const data = withShow({ start: new Date('2026-12-01T18:00:00Z') });
    expect(parseEvent('e', data).shows[0].start).toBe('2026-12-01T18:00');
  });

  it('requires a name, a place and at least one show with a start time', () => {
    expect(() => parseEvent('e', { ...base, name: '' })).toThrow('`name` in event `e`');
    expect(() => parseEvent('e', { ...base, location: '' })).toThrow('`location` in event `e`');
    expect(() => parseEvent('e', withShow({ start: '1. desember' }))).toThrow('`start` in show 1 in event `e`');
    for (const shows of [undefined, [], '']) {
      expect(() => parseEvent('e', { ...base, shows })).toThrow('Event `e` has no shows');
    }
  });

  it('stops on an event in the old format, with its start outside the shows', () => {
    expect(() => parseEvent('e', { ...base, start: '2026-12-01T18:00' })).toThrow('`start` of its own');
  });

  it('reads the shows, earliest first', () => {
    const data = { ...base, shows: [{ start: '2026-12-02T18:00' }, { start: '2026-12-01T15:00' }] };
    expect(parseEvent('e', data).shows.map((show) => show.start)).toEqual(['2026-12-01T15:00', '2026-12-02T18:00']);
  });

  it('reads a postal code, also one written without quotes', () => {
    expect(parseEvent('e', { ...base, postalCode: '1473' }).postalCode).toBe('1473');
    expect(parseEvent('e', { ...base, postalCode: 1473 }).postalCode).toBe('1473');
  });

  it('keeps the leading zero of a postal code read as a number', () => {
    expect(parseEvent('e', { ...base, postalCode: 150 }).postalCode).toBe('0150');
  });

  it('rejects a postal code that is not four digits', () => {
    expect(() => parseEvent('e', { ...base, postalCode: '1473 Lørenskog' })).toThrow(
      '`postalCode` in event `e` must be four digits',
    );
  });

  it('reads whether the time is set', () => {
    expect(parseEvent('e', withShow({})).shows[0].timeUnknown).toBe(false);
    expect(parseEvent('e', withShow({ timeUnknown: true })).shows[0].timeUnknown).toBe(true);
  });

  it('keeps an end while the time is not set', () => {
    // As saved by the CMS when the box is ticked on a show that has an end.
    const parsed = parseEvent('e', withShow({ start: '2026-12-14T17:30', end: '2026-12-14T18:30', timeUnknown: true }));
    expect(parsed.shows[0]).toMatchObject({ end: '2026-12-14T18:30', timeUnknown: true });
  });

  it('rejects an end before the start', () => {
    expect(() => parseEvent('e', withShow({ end: '2026-12-01T17:00' }))).toThrow('`end` in show 1 in event `e`');
  });

  it('gives each show the place of the event, unless it has its own', () => {
    const own = { location: 'Kulturhuset', address: 'Eksempelgata 1', postalCode: '2000', city: '' };
    const parsed = parseEvent('e', {
      ...base,
      address: 'Torggata 1',
      city: 'Lillestrøm',
      shows: [{ start: '2026-12-01T18:00' }, { start: '2026-12-02T18:00', place: own }],
    });
    expect(parsed.shows[0]).toMatchObject({
      location: 'Torvet',
      address: 'Torggata 1',
      postalCode: null,
      city: 'Lillestrøm',
      ownPlace: false,
    });
    // Taken whole: the empty city is not filled in from the event's.
    expect(parsed.shows[1]).toMatchObject({ ...own, city: null, ownPlace: true });
  });

  it('treats an empty place of a show as none, and stops on one without a location', () => {
    const empty = { location: '', address: '', postalCode: '', city: '' };
    expect(parseEvent('e', withShow({ place: empty })).shows[0]).toMatchObject({ location: 'Torvet', ownPlace: false });
    expect(() => parseEvent('e', withShow({ place: { ...empty, address: 'Eksempelgata 1' } }))).toThrow(
      '`location` in the place of show 1 in event `e`',
    );
  });

  it("gives each show the event's ticket link and sale, unless it sets its own", () => {
    const parsed = parseEvent('e', {
      ...base,
      ticketUrl: 'https://www.hoopla.no/konsert',
      ticketSale: 'venue',
      shows: [
        { start: '2026-12-01T15:00' },
        { start: '2026-12-01T19:00', ticketSale: 'soldOut' },
        { start: '2026-12-02T19:00', ticketUrl: 'https://www.hoopla.no/annen' },
      ],
    });
    expect(
      parsed.shows.map(({ ticketUrl, ticketSale, ownTickets }) => ({ ticketUrl, ticketSale, ownTickets })),
    ).toEqual([
      { ticketUrl: 'https://www.hoopla.no/konsert', ticketSale: 'venue', ownTickets: false },
      { ticketUrl: 'https://www.hoopla.no/konsert', ticketSale: 'soldOut', ownTickets: true },
      { ticketUrl: 'https://www.hoopla.no/annen', ticketSale: 'venue', ownTickets: true },
    ]);
  });

  it("does not give the event's ticket link to a show that sells no tickets", () => {
    const parsed = parseEvent('e', withShow({ ticketSale: 'free' }, { ticketUrl: 'https://www.hoopla.no/konsert' }));
    expect(parsed.shows[0]).toMatchObject({ ticketUrl: null, ticketSale: 'free' });
  });

  it('rejects a ticket link for a show that sells no tickets, and an unknown ticket sale for a show', () => {
    expect(() =>
      parseEvent('e', withShow({ ticketSale: 'notSold', ticketUrl: 'https://www.hoopla.no/konsert' })),
    ).toThrow('Show 1 in event `e` has a `ticketUrl`');
    expect(() => parseEvent('e', withShow({ ticketSale: 'door' }))).toThrow('`ticketSale` in show 1 in event `e`');
  });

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
    expect(() => parseEvent('e', withShow({ ticketUrl: 'www.hoopla.no' }))).toThrow('`ticketUrl` in show 1');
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

  it('keeps a date at the start of the paragraph, which Markdown reads as a numbered list', () => {
    expect(firstParagraph('4. desember synger vi julen inn.')).toBe('4. desember synger vi julen inn.');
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
      'Events `a` and `b` have shows with the same start and place',
    );
  });

  it('compares every show, also two of the same event', () => {
    const twoShows = event('a', { shows: [{ start: '2026-12-01T15:00' }, { start: '2026-12-09T18:00' }] });
    expect(() => assertNoDuplicateEvents([twoShows, event('b', { start: '2026-12-09T18:00' })])).toThrow(
      'Events `a` and `b`',
    );
    const same = event('a', { shows: [{ start: '2026-12-01T15:00' }, { start: '2026-12-01T15:00' }] });
    expect(() => assertNoDuplicateEvents([same])).toThrow('Event `a` has two shows with the same start and place');
  });

  it("compares a show's own place", () => {
    const elsewhere = event('b', { shows: [{ start: '2026-12-01T18:00', location: 'Kulturhuset', ownPlace: true }] });
    expect(() => assertNoDuplicateEvents([event('a'), elsewhere])).not.toThrow();
  });
});

describe('parseEventFiles', () => {
  it('reads the YAML files, by their first show, keyed by file name', () => {
    const events = parseEventFiles([
      { name: '2026-12-09-b.yml', text: "name: 'B'\nshows:\n  - start: '2026-12-09T18:00'\nlocation: 'Torvet'\n" },
      { name: '2026-12-01-a.yml', text: "name: 'A'\nshows:\n  - start: '2026-12-01T18:00'\nlocation: 'Kirken'\n" },
      { name: 'README.txt', text: 'not an event' },
    ]);
    expect([...events.keys()]).toEqual(['2026-12-01-a', '2026-12-09-b']);
  });
});

describe('getAllEvents', () => {
  afterEach(() => vi.restoreAllMocks());

  it('reads the events in data/events/', () => {
    expect(getAllEvents().size).toBeGreaterThan(0);
  });

  it('is empty without the folder', () => {
    vi.spyOn(fs, 'existsSync').mockReturnValue(false);
    expect(getAllEvents().size).toBe(0);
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

  // The CMS sorts, groups and filters events by `shows.0.start`, the first show as it is in the file. The site sorts
  // the shows itself, so only the CMS list would be wrong.
  const eventFolder = path.join(process.cwd(), 'data', 'events');
  it.each(fs.readdirSync(eventFolder))('%s lists its shows in order', (name) => {
    const { shows } = parse(fs.readFileSync(path.join(eventFolder, name), 'utf8')) as { shows: { start: string }[] };
    const starts = shows.map((show) => show.start);
    expect(starts).toEqual([...starts].sort());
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
});

describe('eventOver with several shows', () => {
  it('is when the last show is over', () => {
    const run = event('a', {
      shows: [{ start: '2026-12-01T18:00' }, { start: '2026-12-09T18:00', end: '2026-12-09T20:00' }],
    });
    expect(eventOver(run)).toEqual(new Date('2026-12-09T20:00:00+01:00'));
  });
});

describe('showOver', () => {
  it('is the end of the show, or midnight after its day', () => {
    expect(showOver({ start: '2026-12-01T18:00', end: '2026-12-01T19:30', timeUnknown: false })).toEqual(
      new Date('2026-12-01T19:30:00+01:00'),
    );
    expect(showOver({ start: '2026-12-01T18:00', end: null, timeUnknown: false })).toEqual(
      new Date('2026-12-02T00:00:00+01:00'),
    );
  });
});

describe('several shows', () => {
  const run = event('run', {
    shows: [
      { start: '2026-12-05T18:00', end: '2026-12-05T19:30' },
      { start: '2026-12-12T15:00' },
      { start: '2027-01-16T18:00' },
    ],
  });
  const other = event('other', { start: '2026-12-10T18:00' });
  const done = event('done', { start: '2026-11-20T18:00' });

  it('keeps an event upcoming until its last show is over', () => {
    expect(splitEvents([run], new Date('2027-01-16T23:59:00+01:00')).upcoming).toEqual([run]);
    expect(splitEvents([run], new Date('2027-01-17T00:00:00+01:00')).past).toEqual([run]);
  });

  it('orders upcoming events by their next show, and past ones by their last', () => {
    // On 6 December the run's next show is the 12th, after the other event on the 10th.
    const { upcoming } = splitEvents([run, other, done], new Date('2026-12-06T12:00:00+01:00'));
    expect(upcoming.map((e) => e.slug)).toEqual(['other', 'run']);
    const { past } = splitEvents([run, other, done], new Date('2027-02-01T12:00:00+01:00'));
    expect(past.map((e) => e.slug)).toEqual(['run', 'other', 'done']);
  });

  it('lists the shows that are not over', () => {
    expect(upcomingShows(run, new Date('2026-12-05T19:30:00+01:00')).map((show) => show.start)).toEqual([
      '2026-12-12T15:00',
      '2027-01-16T18:00',
    ]);
  });

  it('gives each show as an event of its own, without prices where no tickets are sold', () => {
    const free = event('f', {
      prices: [{ group: null, amount: 100 }],
      shows: [{ start: '2026-12-01T18:00' }, { start: '2026-12-02T18:00', ticketSale: 'free', ownTickets: true }],
    });
    const shows = eventShows(free);
    expect(shows.map(({ slug, name, start }) => ({ slug, name, start }))).toEqual([
      { slug: 'f', name: 'Julekonsert', start: '2026-12-01T18:00' },
      { slug: 'f', name: 'Julekonsert', start: '2026-12-02T18:00' },
    ]);
    expect(shows.map((show) => show.prices.length)).toEqual([1, 0]);
  });

  it('tells whether the shows are at the same place', () => {
    expect(samePlace(run.shows)).toBe(true);
    const elsewhere = { ...run.shows[2], location: 'Kulturhuset', ownPlace: true };
    expect(samePlace([...run.shows.slice(0, 2), elsewhere])).toBe(false);
  });
});

describe('eventIndex', () => {
  const events = [
    event('c', { start: '2026-12-20T18:00' }),
    event('a', { shows: [{ start: '2026-12-01T18:00' }, { start: '2026-12-25T18:00' }] }),
    event('b', { start: '2026-12-09T18:00' }),
  ];

  it('gives the place of the event among all events, by first show', () => {
    expect(['a', 'b', 'c'].map((slug) => eventIndex(events, slug))).toEqual([0, 1, 2]);
  });

  it('gives -1 for an event that is not among them', () => {
    expect(eventIndex(events, 'x')).toBe(-1);
  });
});

describe('postEventCards', () => {
  const events = [
    event('a', { start: '2026-12-01T18:00' }),
    event('b', { start: '2026-12-09T18:00' }),
    event('c', { shows: [{ start: '2026-12-05T18:00' }, { start: '2026-12-20T18:00' }] }),
  ];

  it('orders the linked events by first show, with their place among all events, for their colour', () => {
    const cards = postEventCards([events[1], events[2]], events);
    expect(cards.map(({ index, event }) => [event.slug, index])).toEqual([
      ['c', 1],
      ['b', 2],
    ]);
  });

  it('is empty for a post without events', () => {
    expect(postEventCards([], events)).toEqual([]);
  });
});
