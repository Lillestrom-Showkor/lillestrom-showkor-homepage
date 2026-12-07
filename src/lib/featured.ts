import type PostType from 'src/types/post';
import { withTimeZoneOffset } from './structuredData';

/** How long a post without `expires` or events is featured on the main page. */
export const DEFAULT_FEATURED_DAYS = 90;

type FeaturedCandidate = Pick<PostType, 'date' | 'expires' | 'events'>;

function addDays(day: string, days: number): string {
  const date = new Date(`${day.slice(0, 10)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * The last day, `YYYY-MM-DD` in local time, a post can be featured: its `expires` if set, else the day of its
 * last show of its events after the day it was posted, else `DEFAULT_FEATURED_DAYS` after it was posted.
 *
 * Events on or before the day the post was posted don't count, so a post written after a concert (posts have
 * no time of day, so the same day counts as after) is featured like a post without events.
 */
export function lastFeaturedDay(post: FeaturedCandidate): string {
  if (post.expires) return post.expires;
  const postDay = post.date.slice(0, 10);
  const lastEventDay = post.events
    .flatMap((event) => event.shows.map((show) => (show.end ?? show.start).slice(0, 10)))
    .filter((day) => day > postDay)
    .reduce<string | null>((latest, day) => (latest === null || day > latest ? day : latest), null);
  return lastEventDay ?? addDays(post.date, DEFAULT_FEATURED_DAYS);
}

/** When the post stops being featured: midnight after its last featured day, in the site's time zone. */
export function featuredUntil(post: FeaturedCandidate): Date {
  return new Date(withTimeZoneOffset(`${addDays(lastFeaturedDay(post), 1)}T00:00`));
}

/** The newest post that is still featured at `now`, or null. */
export function selectFeaturedPost<T extends FeaturedCandidate>(posts: T[], now: Date): T | null {
  const newestFirst = [...posts].sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : 0));
  for (const post of newestFirst) {
    if (featuredUntil(post) > now) return post;
  }
  return null;
}
