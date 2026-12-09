import fs from 'fs';
import { join } from 'path';
import { parse } from 'yaml';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

import {
  type default as EventType,
  type Place,
  type Show,
  type Supporter,
  type TicketPrice,
  type TicketSale,
  type Tickets,
  ticketSales,
} from 'src/types/event';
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

/** The supporters of an event, from a list of `{ name, logo, url }`. */
function parseSupporters(value: unknown, slug: string, where: string): Supporter[] {
  if (value == null || value === '') return [];
  if (!Array.isArray(value)) throw new Error(`\`supporters\` ${where} must be a list of supporters`);
  return value.map((item, i) => {
    const fields = (item ?? {}) as Record<string, unknown>;
    const at = `in supporter ${i + 1} ${where}`;
    const name = text(fields.name)?.trim() ?? null;
    if (name === null) throw new Error(`\`name\` ${at} is missing`);
    const logo = text(fields.logo)?.trim() ?? null;
    if (logo !== null && !logo.startsWith('/')) {
      throw new Error(`\`logo\` ${at} must be a path in public/, like /images/events/${slug}/logo.svg`);
    }
    return { name, logo, url: webAddress(fields.url, 'url', at) };
  });
}

/** The four fields of a place, from `fields`, or null when its location is empty. */
function parsePlace(fields: Record<string, unknown>, where: string): Place | null {
  const location = text(fields.location);
  // Without quotes YAML reads a postal code as a number, and drops the leading zero of one in Oslo, like 0150.
  const postalCode =
    typeof fields.postalCode === 'number' ? String(fields.postalCode).padStart(4, '0') : text(fields.postalCode);
  if (postalCode !== null && !/^\d{4}$/.test(postalCode)) {
    throw new Error(`\`postalCode\` ${where} must be four digits, like 1473`);
  }
  const address = text(fields.address);
  const city = text(fields.city);
  if (location === null) {
    if (address !== null || postalCode !== null || city !== null) throw new Error(`\`location\` ${where} is missing`);
    return null;
  }
  return { location, address, postalCode, city };
}

/** Whether no tickets are sold: none are needed, or none are sold at all. */
function sellsNoTickets(ticketSale: TicketSale | null): boolean {
  return ticketSale === 'free' || ticketSale === 'notSold';
}

/** A ticket sale, or null when empty. */
function parseTicketSale(value: unknown, where: string): TicketSale | null {
  const ticketSale = text(value);
  if (ticketSale !== null && !(ticketSales as readonly string[]).includes(ticketSale)) {
    throw new Error(`\`ticketSale\` ${where} must be one of ${ticketSales.join(', ')}`);
  }
  return ticketSale as TicketSale | null;
}

/**
 * One show of an event, from an item of its `shows`. A show takes the event's place unless it has a `place` of its
 * own, which is taken whole, so a show never mixes one venue's name with another's address. Its ticket link and
 * ticket sale each fall back to the event's.
 */
function parseShow(value: unknown, number: number, event: Place & Tickets, where: string): Show {
  const fields = (value ?? {}) as Record<string, unknown>;
  const at = `in show ${number} ${where}`;
  const start = text(fields.start);
  const end = text(fields.end);
  if (start === null || !LOCAL_TIME.test(start)) {
    throw new Error(`\`start\` ${at} must be a time like 2026-12-01T18:00`);
  }
  if (end !== null && (!LOCAL_TIME.test(end) || end < start)) {
    throw new Error(`\`end\` ${at} must be a time like 2026-12-01T19:30, after \`start\``);
  }
  const ownPlace = parsePlace(
    (fields.place ?? {}) as Record<string, unknown>,
    `in the place of show ${number} ${where}`,
  );
  const ticketUrl = webAddress(fields.ticketUrl, 'ticketUrl', at);
  const ticketSale = parseTicketSale(fields.ticketSale, at);
  if (sellsNoTickets(ticketSale) && ticketUrl !== null) {
    throw new Error(`Show ${number} ${where} has a \`ticketUrl\`, but its \`ticketSale\` says no tickets are sold`);
  }
  return {
    start,
    end,
    timeUnknown: fields.timeUnknown === true,
    ...(ownPlace ?? placeOf(event)),
    // A show that sells no tickets doesn't take the event's ticket link.
    ticketUrl: ticketUrl ?? (sellsNoTickets(ticketSale) ? null : event.ticketUrl),
    ticketSale: ticketSale ?? event.ticketSale,
    ownPlace: ownPlace !== null,
    ownTickets: ticketUrl !== null || ticketSale !== null,
  };
}

/** Only the place of an event or a show. */
export function placeOf({ location, address, postalCode, city }: Place): Place {
  return { location, address, postalCode, city };
}

/** Checks the fields of the event in `data/events/<slug>.yml`. */
export function parseEvent(slug: string, data: unknown): EventType {
  const fields = (data ?? {}) as Record<string, unknown>;
  const where = `in event \`${slug}\``;
  const name = text(fields.name);
  if (name === null) throw new Error(`\`name\` ${where} is missing`);
  const place = parsePlace(fields, where);
  if (place === null) throw new Error(`\`location\` ${where} is missing`);
  const image = text(fields.image);
  if (image !== null && !image.startsWith('/')) {
    throw new Error(`\`image\` ${where} must be a path in public/, like /images/events/${slug}/plakat.jpg`);
  }
  const description = text(fields.description);
  const tickets: Tickets = {
    ticketUrl: webAddress(fields.ticketUrl, 'ticketUrl', where),
    ticketSale: parseTicketSale(fields.ticketSale, where),
  };
  const prices = ticketPrices(fields.prices, where);
  if (fields.start !== undefined) {
    throw new Error(`Event \`${slug}\` has a \`start\` of its own: its times go in \`shows\`, one item for each show`);
  }
  if (!Array.isArray(fields.shows) || fields.shows.length === 0) {
    throw new Error(`Event \`${slug}\` has no shows: \`shows\` must list at least one, with its \`start\``);
  }
  const shows = fields.shows
    .map((show, i) => parseShow(show, i + 1, { ...place, ...tickets }, where))
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  if (sellsNoTickets(tickets.ticketSale) && (tickets.ticketUrl !== null || prices.length > 0)) {
    throw new Error(`Event \`${slug}\` has a \`ticketUrl\` or \`prices\`, but \`ticketSale\` says no tickets are sold`);
  }
  return {
    slug,
    name,
    ...place,
    shows,
    image,
    imageAlt: image !== null ? text(fields.imageAlt) : null,
    description,
    excerpt: firstParagraph(description),
    ...tickets,
    prices,
    facebookUrl: webAddress(fields.facebookUrl, 'facebookUrl', where),
    supporters: parseSupporters(fields.supporters, slug, where),
  };
}

/** The first show of an event. */
export function firstShow(event: Pick<EventType, 'shows'>): Show {
  return event.shows[0];
}

/** The last show of an event, by start. */
export function lastShow(event: Pick<EventType, 'shows'>): Show {
  return event.shows[event.shows.length - 1];
}

/**
 * Each show of an event as an event of its own, with the event's name, description and prices. A show that sells
 * no tickets has no prices.
 */
export function eventShows<T extends Pick<EventType, 'shows' | 'prices'>>({
  shows,
  ...event
}: T): (Omit<T, 'shows'> & Show)[] {
  return shows.map((show) => ({ ...event, ...show, prices: sellsNoTickets(show.ticketSale) ? [] : event.prices }));
}

/** Whether all `shows` are at the same place, so it can be said once for all of them. */
export function samePlace(shows: Place[]): boolean {
  const key = (place: Place) => JSON.stringify(placeOf(place));
  return shows.every((show) => key(show) === key(shows[0]));
}

/**
 * Stops the build if two shows have the same start time and place, which most likely means the same event was
 * added twice in the CMS. Shows without a time are left out, as their time is only a placeholder.
 */
export function assertNoDuplicateEvents(events: Pick<EventType, 'slug' | 'shows'>[]): void {
  const seen = new Map<string, string>();
  for (const event of events) {
    for (const show of event.shows) {
      if (show.timeUnknown) continue;
      const key = `${show.start}|${show.location.trim().toLowerCase()}`;
      const other = seen.get(key);
      if (other !== undefined) {
        throw new Error(
          other === event.slug
            ? `Event \`${event.slug}\` has two shows with the same start and place. Delete one of them.`
            : `Events \`${other}\` and \`${event.slug}\` have shows with the same start and place. Delete one of them and link posts to the other.`,
        );
      }
      seen.set(key, event.slug);
    }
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
    .sort(byFirstShow);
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

/** Orders events by the start of their first show. */
function byFirstShow(a: Pick<EventType, 'shows'>, b: Pick<EventType, 'shows'>): number {
  const [x, y] = [firstShow(a).start, firstShow(b).start];
  return x < y ? -1 : x > y ? 1 : 0;
}

/**
 * When a show is over, in the site's time zone: its `end`, or midnight after the day it starts if it has no end.
 * Without a time yet, midnight after the day it ends (or starts, without an end), as the times are placeholders.
 */
export function showOver(show: Pick<Show, 'start' | 'end' | 'timeUnknown'>): Date {
  if (show.end !== null && !show.timeUnknown) return new Date(withTimeZoneOffset(show.end));
  const nextDay = new Date(`${(show.end ?? show.start).slice(0, 10)}T00:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  return new Date(withTimeZoneOffset(`${nextDay.toISOString().slice(0, 10)}T00:00`));
}

/** When an event is over: when the last of its shows to finish is over. */
export function eventOver(event: Pick<EventType, 'shows'>): Date {
  return new Date(Math.max(...event.shows.map((show) => showOver(show).getTime())));
}

/** The shows of an event that aren't over at `now`, earliest first. */
export function upcomingShows<T extends Pick<Show, 'start' | 'end' | 'timeUnknown'>>(
  event: { shows: T[] },
  now: Date,
): T[] {
  return event.shows.filter((show) => showOver(show) > now);
}

/**
 * Splits events into those with shows not over at `now`, by their next show, and those that are over, newest
 * first by their last show.
 */
export function splitEvents<T extends Pick<EventType, 'shows'>>(events: T[], now: Date): { upcoming: T[]; past: T[] } {
  const upcoming = events
    .filter((event) => eventOver(event) > now)
    .map((event) => ({ event, next: upcomingShows(event, now)[0].start }))
    .sort((a, b) => (a.next < b.next ? -1 : a.next > b.next ? 1 : 0))
    .map(({ event }) => event);
  const past = events
    .filter((event) => eventOver(event) <= now)
    .sort((a, b) => (lastShow(a).start > lastShow(b).start ? -1 : lastShow(a).start < lastShow(b).start ? 1 : 0));
  return { upcoming, past };
}

/**
 * The place of the event `slug` among all `events` by their first show, past ones included, which picks its
 * colour, so an event has the same colour everywhere. -1 when `slug` isn't among `events`.
 */
export function eventIndex(events: Pick<EventType, 'slug' | 'shows'>[], slug: string): number {
  return [...events].sort(byFirstShow).findIndex((event) => event.slug === slug);
}

/**
 * The events a post links to, by their first show, each with its place among all `events`, for its colour.
 */
export function postEventCards<T extends Pick<EventType, 'slug' | 'shows'>>(
  linked: T[],
  events: Pick<EventType, 'slug' | 'shows'>[],
): { index: number; event: T }[] {
  return [...linked].sort(byFirstShow).map((event) => ({ index: eventIndex(events, event.slug), event }));
}
