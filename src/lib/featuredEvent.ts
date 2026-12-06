import type EventType from 'src/interfaces/event';
import { eventOver } from './events';
import { withTimeZoneOffset } from './structuredData';

/** How many days before an event it is shown on the main page. */
export const DAYS_BEFORE = 30;

/** How many days after an event it is still shown on the main page, unless another event takes its place. */
export const DAYS_AFTER = 7;

type Candidate = Pick<EventType, 'start' | 'end' | 'timeUnknown' | 'ticketSale'>;

/** Midnight at the start of `day` plus `days`, in the site's time zone. */
function localMidnight(day: string, days: number): Date {
  const date = new Date(`${day.slice(0, 10)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return new Date(withTimeZoneOffset(`${date.toISOString().slice(0, 10)}T00:00`));
}

/** When an event starts being shown on the main page: midnight `DAYS_BEFORE` days before the day it starts. */
export function featuredFrom(event: Pick<EventType, 'start'>): Date {
  return localMidnight(event.start, -DAYS_BEFORE);
}

/**
 * When an event stops being shown on the main page: midnight after the `DAYS_AFTER`th day after the day it ends
 * (or starts, without an end).
 */
export function featuredUntil(event: Pick<EventType, 'start' | 'end'>): Date {
  return localMidnight(event.end ?? event.start, DAYS_AFTER + 1);
}

/** An event shown on the main page, whether it is `over`, and how many `others` are coming up soon as well. */
export type FeaturedEvent<T> = { event: T; over: boolean; others: number };

/**
 * The event to show on the main page at `now`, and `nextChange`, when that may change, or null if no event will
 * ever be shown again.
 *
 * Shows the soonest event that isn't over and starts within `DAYS_BEFORE` days. Without one, the event that was
 * over most recently, for `DAYS_AFTER` days after it. Events where tickets aren't sold, like a closed visit, are
 * never shown, as the main page would read as an invitation.
 */
export function selectFeaturedEvent<T extends Candidate>(
  events: T[],
  now: Date,
): { featured: FeaturedEvent<T> | null; nextChange: Date | null } {
  const shown = events
    .filter((event) => event.ticketSale !== 'notSold')
    .map((event) => ({ event, from: featuredFrom(event), over: eventOver(event), until: featuredUntil(event) }));

  const nextChange = shown
    .flatMap(({ from, over, until }) => [from, over, until])
    .filter((time) => time > now)
    .reduce<Date | null>((first, time) => (first === null || time < first ? time : first), null);

  const soon = shown
    .filter(({ from, over }) => from <= now && now < over)
    .sort((a, b) => (a.event.start < b.event.start ? -1 : a.event.start > b.event.start ? 1 : 0));
  if (soon.length > 0) {
    return { featured: { event: soon[0].event, over: false, others: soon.length - 1 }, nextChange };
  }

  const recent = shown
    .filter(({ over, until }) => over <= now && now < until)
    .sort((a, b) => b.over.getTime() - a.over.getTime());
  if (recent.length > 0) {
    return { featured: { event: recent[0].event, over: true, others: 0 }, nextChange };
  }

  return { featured: null, nextChange };
}
