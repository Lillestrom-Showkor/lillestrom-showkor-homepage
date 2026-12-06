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
  parseEvent,
  postsByEvent,
  resolvePostEvents,
  splitEvents,
} from './events';
import parseMarkdown from './markdown';

const event = (slug: string, extra: Partial<EventType> = {}): EventType => ({
  slug,
  name: 'Julekonsert',
  start: '2026-12-01T18:00',
  end: null,
  location: 'Lillestrøm Torv',
  address: null,
  postalCode: null,
  city: null,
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

  it('rejects an end before the start', () => {
    const data = { name: 'Konsert', start: '2026-12-01T18:00', end: '2026-12-01T17:00', location: 'Torvet' };
    expect(() => parseEvent('e', data)).toThrow('`end` in event `e`');
  });
});

describe('assertNoDuplicateEvents', () => {
  it('allows the same place at different times', () => {
    expect(() => assertNoDuplicateEvents([event('a'), event('b', { start: '2026-12-09T18:00' })])).not.toThrow();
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
