import type EventType from 'src/types/event';
import type { Show } from 'src/types/event';
import { showOver } from './events';
import { withTimeZoneOffset } from './structuredData';

/** How many days before an event's next show it is shown on the main page. */
export const DAYS_BEFORE = 30;

/** How many days after an event's last show it is still shown on the main page, unless another takes its place. */
export const DAYS_AFTER = 7;

type Candidate = Pick<EventType, 'shows'>;

/** Midnight at the start of `day` plus `days`, in the site's time zone. */
function localMidnight(day: string, days: number): Date {
  const date = new Date(`${day.slice(0, 10)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return new Date(withTimeZoneOffset(`${date.toISOString().slice(0, 10)}T00:00`));
}

/** When a show makes its event shown on the main page: midnight `DAYS_BEFORE` days before the day it starts. */
export function featuredFrom(show: Pick<Show, 'start'>): Date {
  return localMidnight(show.start, -DAYS_BEFORE);
}

/**
 * When an event stops being shown on the main page after its last show: midnight after the `DAYS_AFTER`th day
 * after the day that show ends (or starts, without an end).
 */
export function featuredUntil(show: Pick<Show, 'start' | 'end'>): Date {
  return localMidnight(show.end ?? show.start, DAYS_AFTER + 1);
}

/**
 * An event shown on the main page, the show to tell about, whether the event is `over`, and how many `others` are
 * coming up soon as well.
 */
export type FeaturedEvent<T> = { event: T; show: Show; over: boolean; others: number };

/**
 * The event to show on the main page at `now`, or null.
 *
 * Shows the event whose next show is soonest, if that show starts within `DAYS_BEFORE` days, with that show. Without
 * one, the event whose last show was over most recently, for `DAYS_AFTER` days after it. Shows where tickets
 * aren't sold, like a closed visit, never count, as the main page would read as an invitation.
 */
export function selectFeaturedEvent<T extends Candidate>(events: T[], now: Date): FeaturedEvent<T> | null {
  const shown = events
    .map((event) => ({ event, shows: event.shows.filter((show) => show.ticketSale !== 'notSold') }))
    .filter(({ shows }) => shows.length > 0);

  const soon = shown
    .map(({ event, shows }) => ({ event, show: shows.find((show) => showOver(show) > now) }))
    .filter((item): item is { event: T; show: Show } => item.show !== undefined && featuredFrom(item.show) <= now)
    .sort((a, b) => (a.show.start < b.show.start ? -1 : a.show.start > b.show.start ? 1 : 0));
  if (soon.length > 0) {
    return { event: soon[0].event, show: soon[0].show, over: false, others: soon.length - 1 };
  }

  const recent = shown
    .map(({ event, shows }) => {
      const last = shows.reduce((a, b) => (showOver(b) > showOver(a) ? b : a));
      return { event, show: last, over: showOver(last) };
    })
    .filter(({ show, over }) => over <= now && now < featuredUntil(show))
    .sort((a, b) => b.over.getTime() - a.over.getTime());
  if (recent.length > 0) {
    return { event: recent[0].event, show: recent[0].show, over: true, others: 0 };
  }

  return null;
}
