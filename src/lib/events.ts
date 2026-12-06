import fs from 'fs';
import { join } from 'path';
import { parse } from 'yaml';

import type EventType from 'src/interfaces/event';

const eventsDirectory = join(process.cwd(), 'data/events');

const LOCAL_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

// An unquoted time in YAML may be read as a Date. The CMS writes an empty string when a field is cleared.
function text(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString().slice(0, 16);
  return typeof value === 'string' && value.trim() !== '' ? value : null;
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
  return { slug, name, start, end, location, address: text(fields.address), city: text(fields.city) };
}

/**
 * Stops the build if two events have the same start time and place, which most likely means the same event was
 * added twice in the CMS.
 */
export function assertNoDuplicateEvents(events: EventType[]): void {
  const seen = new Map<string, string>();
  for (const event of events) {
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

/** All events in data/events/, keyed by slug, oldest first. */
export function getAllEvents(directory = eventsDirectory): Map<string, EventType> {
  const files = fs.existsSync(directory) ? fs.readdirSync(directory).filter((file) => /\.ya?ml$/.test(file)) : [];
  const events = files
    .map((file) => parseEvent(file.replace(/\.ya?ml$/, ''), parse(fs.readFileSync(join(directory, file), 'utf8'))))
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  assertNoDuplicateEvents(events);
  return new Map(events.map((event) => [event.slug, event]));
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
