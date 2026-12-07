import fs from 'fs';
import { join } from 'path';
import { parse } from 'yaml';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

import { type default as EventType, type TicketPrice, type TicketSale, ticketSales } from 'src/types/event';
import { withTimeZoneOffset } from './structuredData';

const LOCAL_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

// An unquoted time in YAML may be read as a Date. The CMS writes an empty string when a field is cleared.
function text(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString().slice(0, 16);
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

/** A web address that starts with http:// or https://, or null when empty. */
function webAddress(value: unknown, field: string, where: string): string | null {
  const address = text(value)?.trim() ?? null;
  if (address === null) return null;
  let protocol: string | null = null;
  try {
    protocol = new URL(address).protocol;
  } catch {
    // Not a web address: handled below.
  }
  if (protocol !== 'https:' && protocol !== 'http:') {
    throw new Error(`\`${field}\` ${where} must be a web address starting with https://`);
  }
  return address;
}

type MarkdownNode = { type: string; value?: string; children?: MarkdownNode[] };

function plainText(node: MarkdownNode): string {
  return node.value ?? (node.children ?? []).map(plainText).join('');
}

/** The text of the first paragraph of a Markdown text, without formatting, or null if it has none. */
export function firstParagraph(markdown: string | null): string | null {
  if (markdown === null) return null;
  const tree = unified().use(remarkParse).parse(markdown) as MarkdownNode;
  const paragraph = tree.children?.find((node) => node.type === 'paragraph');
  const result = paragraph ? plainText(paragraph).replace(/\s+/g, ' ').trim() : '';
  return result !== '' ? result : null;
}

/** The ticket prices of an event, from a list of `{ group, amount }`. */
function ticketPrices(value: unknown, where: string): TicketPrice[] {
  if (value == null || value === '') return [];
  if (!Array.isArray(value)) throw new Error(`\`prices\` ${where} must be a list of prices`);
  return value.map((item) => {
    const fields = (item ?? {}) as Record<string, unknown>;
    const amount =
      typeof fields.amount === 'string' && fields.amount.trim() !== '' ? Number(fields.amount) : fields.amount;
    if (typeof amount !== 'number' || !Number.isInteger(amount) || amount < 0) {
      throw new Error(`Each price in \`prices\` ${where} needs an \`amount\` in whole kroner, like 250`);
    }
    return { group: text(fields.group)?.trim() ?? null, amount };
  });
}

/** Checks the fields of the event in `data/events/<slug>.yml`. */
export function parseEvent(slug: string, data: unknown): EventType {
  const fields = (data ?? {}) as Record<string, unknown>;
  const where = `in event \`${slug}\``;
  const name = text(fields.name);
  const start = text(fields.start);
  const end = text(fields.end);
  const location = text(fields.location);
  if (name === null) throw new Error(`\`name\` ${where} is missing`);
  if (start === null || !LOCAL_TIME.test(start)) {
    throw new Error(`\`start\` ${where} must be a time like 2026-12-01T18:00`);
  }
  if (end !== null && (!LOCAL_TIME.test(end) || end < start)) {
    throw new Error(`\`end\` ${where} must be a time like 2026-12-01T19:30, after \`start\``);
  }
  if (location === null) throw new Error(`\`location\` ${where} is missing`);
  const timeUnknown = fields.timeUnknown === true;
  // Without quotes YAML reads a postal code as a number, and drops the leading zero of one in Oslo, like 0150.
  const postalCode =
    typeof fields.postalCode === 'number' ? String(fields.postalCode).padStart(4, '0') : text(fields.postalCode);
  if (postalCode !== null && !/^\d{4}$/.test(postalCode)) {
    throw new Error(`\`postalCode\` ${where} must be four digits, like 1473`);
  }
  const image = text(fields.image);
  if (image !== null && !image.startsWith('/')) {
    throw new Error(`\`image\` ${where} must be a path in public/, like /images/events/${slug}/plakat.jpg`);
  }
  const description = text(fields.description);
  const ticketUrl = webAddress(fields.ticketUrl, 'ticketUrl', where);
  const ticketSale = text(fields.ticketSale);
  if (ticketSale !== null && !(ticketSales as readonly string[]).includes(ticketSale)) {
    throw new Error(`\`ticketSale\` ${where} must be one of ${ticketSales.join(', ')}`);
  }
  const prices = ticketPrices(fields.prices, where);
  if ((ticketSale === 'free' || ticketSale === 'notSold') && (ticketUrl !== null || prices.length > 0)) {
    throw new Error(`Event \`${slug}\` has a \`ticketUrl\` or \`prices\`, but \`ticketSale\` says no tickets are sold`);
  }
  return {
    slug,
    name,
    start,
    end,
    timeUnknown,
    location,
    address: text(fields.address),
    postalCode,
    city: text(fields.city),
    image,
    imageAlt: image !== null ? text(fields.imageAlt) : null,
    description,
    excerpt: firstParagraph(description),
    ticketUrl,
    ticketSale: ticketSale as TicketSale | null,
    prices,
    facebookUrl: webAddress(fields.facebookUrl, 'facebookUrl', where),
  };
}

/**
 * Stops the build if two events have the same start time and place, which most likely means the same event was
 * added twice in the CMS. Events without a time are left out, as their time is only a placeholder.
 */
export function assertNoDuplicateEvents(events: EventType[]): void {
  const seen = new Map<string, string>();
  for (const event of events) {
    if (event.timeUnknown) continue;
    const key = `${event.start}|${event.location.trim().toLowerCase()}`;
    const other = seen.get(key);
    if (other !== undefined) {
      throw new Error(
        `Events \`${other}\` and \`${event.slug}\` have the same start and place. Delete one of them and link posts to the other.`,
      );
    }
    seen.set(key, event.slug);
  }
}

/** An event file: its name, like `2026-12-04-1900-julekonsert.yml`, and its text. */
export type EventFile = { name: string; text: string };

/**
 * The files in data/events/. Each path is written out from `process.cwd()` and the folder's name, so the build
 * can tell which files the server needs: with a path it can't follow, it copies the whole project into every page
 * that reads events.
 */
function readEventFiles(): EventFile[] {
  if (!fs.existsSync(join(process.cwd(), 'data', 'events'))) return [];
  return fs.readdirSync(join(process.cwd(), 'data', 'events')).map((name) => ({
    name,
    text: fs.readFileSync(join(process.cwd(), 'data', 'events', name), 'utf8'),
  }));
}

/** The events in `files`, keyed by slug, the file's name without `.yml`, oldest first. Other files are skipped. */
export function parseEventFiles(files: EventFile[]): Map<string, EventType> {
  const events = files
    .filter(({ name }) => /\.ya?ml$/.test(name))
    .map(({ name, text }) => parseEvent(name.replace(/\.ya?ml$/, ''), parse(text)))
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  assertNoDuplicateEvents(events);
  return new Map(events.map((event) => [event.slug, event]));
}

/** All events in data/events/, keyed by slug, oldest first. */
export function getAllEvents(): Map<string, EventType> {
  return parseEventFiles(readEventFiles());
}

/** The events a post links to in its `events` field, a list of event slugs. */
export function resolvePostEvents(postSlug: string, value: unknown, events: Map<string, EventType>): EventType[] {
  if (value == null || value === '') return [];
  if (!Array.isArray(value)) throw new Error(`\`events\` in post \`${postSlug}\` must be a list of event slugs`);
  const slugs = [...new Set(value)];
  return slugs.map((slug) => {
    const event = typeof slug === 'string' ? events.get(slug) : undefined;
    if (event === undefined) {
      throw new Error(`Post \`${postSlug}\` links to event \`${String(slug)}\`, which is not in data/events/`);
    }
    return event;
  });
}

/** The other direction of the links: the slugs of the posts that link to each event, newest post first. */
export function postsByEvent(posts: { slug: string; date: string; events: EventType[] }[]): Map<string, string[]> {
  const result = new Map<string, string[]>();
  const newestFirst = [...posts].sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : 0));
  for (const post of newestFirst) {
    for (const event of post.events) {
      result.set(event.slug, [...(result.get(event.slug) ?? []), post.slug]);
    }
  }
  return result;
}

/**
 * When an event is over, in the site's time zone: its `end`, or midnight after the day it starts if it has no
 * end. Without a time yet, midnight after the day it ends (or starts, without an end), as the times are
 * placeholders.
 */
export function eventOver(event: Pick<EventType, 'start' | 'end' | 'timeUnknown'>): Date {
  if (event.end !== null && !event.timeUnknown) return new Date(withTimeZoneOffset(event.end));
  const nextDay = new Date(`${(event.end ?? event.start).slice(0, 10)}T00:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  return new Date(withTimeZoneOffset(`${nextDay.toISOString().slice(0, 10)}T00:00`));
}

/** Splits events into those not over at `now`, soonest first, and those that are, newest first. */
export function splitEvents<T extends Pick<EventType, 'start' | 'end' | 'timeUnknown'>>(
  events: T[],
  now: Date,
): { upcoming: T[]; past: T[] } {
  const byStart = [...events].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  const upcoming = byStart.filter((event) => eventOver(event) > now);
  const past = byStart.filter((event) => eventOver(event) <= now).reverse();
  return { upcoming, past };
}

/** How long after a show the next one can start and still belong to the same run. */
const SHOW_RUN_MS = 7 * 24 * 60 * 60 * 1000;

function startMs(event: Pick<EventType, 'start'>): number {
  // Both are local times, so reading them as UTC gives the right difference.
  return new Date(`${event.start}:00Z`).getTime();
}

/**
 * Groups shows of the same event, so the events page can list them as one: events with the same name and place
 * (ignoring case and spaces at the ends), each starting at most a week after the one before. A yearly event with
 * the same name, like the open rehearsal, is its own group each year. The groups are ordered by their first
 * show, and the shows in each by start.
 */
export function groupShows<T extends Pick<EventType, 'name' | 'location' | 'start'>>(events: T[]): T[][] {
  const byStart = [...events].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  const groups: T[][] = [];
  const open = new Map<string, T[]>();
  for (const event of byStart) {
    const key = `${event.name.trim().toLowerCase()}|${event.location.trim().toLowerCase()}`;
    const group = open.get(key);
    const previous = group?.[group.length - 1];
    if (group !== undefined && previous !== undefined && startMs(event) - startMs(previous) <= SHOW_RUN_MS) {
      group.push(event);
    } else {
      const created = [event];
      groups.push(created);
      open.set(key, created);
    }
  }
  return groups;
}

/**
 * The place among all runs (see groupShows) of the run with the event `slug`, which picks its colour, so an event
 * has the same colour everywhere. -1 when `slug` isn't among `events`.
 */
export function runIndex(events: Pick<EventType, 'slug' | 'name' | 'location' | 'start'>[], slug: string): number {
  return groupShows(events).findIndex((shows) => shows.some((show) => show.slug === slug));
}

/**
 * The events a post links to, as runs (see groupShows) with their place among the runs of all `events`, for their
 * colour. Each run has only the shows the post links to, by start, and the runs are ordered by their first show.
 */
export function postEventRuns<T extends Pick<EventType, 'slug' | 'name' | 'location' | 'start'>>(
  linked: Pick<EventType, 'slug'>[],
  events: T[],
): { index: number; shows: T[] }[] {
  const slugs = new Set(linked.map((event) => event.slug));
  return groupShows(events)
    .map((shows, index) => ({ index, shows: shows.filter((show) => slugs.has(show.slug)) }))
    .filter((run) => run.shows.length > 0);
}
