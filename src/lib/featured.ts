import type PostType from 'src/interfaces/post';
import { withTimeZoneOffset } from './structuredData';

/** How long a post without `expires` or events is featured on the main page. */
export const DEFAULT_FEATURED_DAYS = 90;

/** The longest the main page waits before it is generated again, as a safety net. */
const MAX_REVALIDATE_SECONDS = 24 * 60 * 60;
const MIN_REVALIDATE_SECONDS = 60;

type FeaturedCandidate = Pick<PostType, 'date' | 'expires' | 'events'>;

function addDays(day: string, days: number): string {
  const date = new Date(`${day.slice(0, 10)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * The last day, `YYYY-MM-DD` in local time, a post can be featured: its `expires` if set, else the day of its
 * last event after the day it was posted, else `DEFAULT_FEATURED_DAYS` after it was posted.
 *
 * Events on or before the day the post was posted don't count, so a post written after a concert (posts have
 * no time of day, so the same day counts as after) is featured like a post without events.
 */
export function lastFeaturedDay(post: FeaturedCandidate): string {
  if (post.expires) return post.expires;
  const postDay = post.date.slice(0, 10);
  const lastEventDay = post.events
    .map((event) => (event.end ?? event.start).slice(0, 10))
    .filter((day) => day > postDay)
    .reduce<string | null>((latest, day) => (latest === null || day > latest ? day : latest), null);
  return lastEventDay ?? addDays(post.date, DEFAULT_FEATURED_DAYS);
}

/** When the post stops being featured: midnight after its last featured day, in the site's time zone. */
export function featuredUntil(post: FeaturedCandidate): Date {
  return new Date(withTimeZoneOffset(`${addDays(lastFeaturedDay(post), 1)}T00:00`));
}

/** The newest post that is still featured at `now`, and when it stops being featured. */
export function selectFeaturedPost<T extends FeaturedCandidate>(
  posts: T[],
  now: Date,
): { post: T; until: Date } | null {
  const newestFirst = [...posts].sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : 0));
  for (const post of newestFirst) {
    const until = featuredUntil(post);
    if (until > now) return { post, until };
  }
  return null;
}

/**
 * Seconds until a page should be generated again, for `revalidate` in getStaticProps: at `until` (when the
 * featured post expires, or the next event is over), but at least once a day. Without `until` nothing changes
 * until the next deploy (new posts and events are deployed), so the page doesn't need to be generated again.
 */
export function revalidateSeconds(until: Date | null, now: Date): number | false {
  if (until === null) return false;
  const seconds = Math.ceil((until.getTime() - now.getTime()) / 1000);
  return Math.min(Math.max(seconds, MIN_REVALIDATE_SECONDS), MAX_REVALIDATE_SECONDS);
}
