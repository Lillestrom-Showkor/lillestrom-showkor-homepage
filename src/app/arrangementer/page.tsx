import { Fragment } from 'react';
import Link from 'next/link';

import info from 'src/lib/info';
import Layout from 'src/components/Layout';
import PageBanner, { PageContent } from 'src/components/PageBanner';
import JsonLd from 'src/components/JsonLd';
import EventCard from 'src/components/EventCard';
import NewTabLink from 'src/components/NewTabLink';
import type EventType from 'src/types/event';
import type { Show } from 'src/types/event';
import { getAllEventsWithPosts } from 'src/lib/api';
import { formatDate } from 'src/lib/date';
import { eventIndex, eventShows, lastShow, splitEvents, upcomingShows } from 'src/lib/events';
import { pageMetadata } from 'src/lib/metadata';
import { showsTicketSummary } from 'src/lib/tickets';
import { eventSocialLinks } from 'src/lib/socialLinks';
import { type EventPost, eventPath, eventsPageJsonLd } from 'src/lib/structuredData';

import style from './page.module.scss';

/**
 * An upcoming event with the newest post that links to it, for its search engine data. Without the description,
 * which only its own page shows: the search engine data uses the excerpt.
 */
type UpcomingEvent = Omit<EventType, 'description'> & { newestPost: EventPost | null };

/** An upcoming event, the shows of it that aren't over, and its place among all events, for its colour. */
type UpcomingItem = { index: number; event: UpcomingEvent; shows: Show[] };

/** What the list shows of a past event: its name and when its last show was. */
type PastEvent = Pick<EventType, 'slug' | 'name'> & { start: string };

// Generated again once a day, so an event that is over moves to the past without a new deploy.
export const revalidate = 86400;

export const metadata = pageMetadata({
  title: 'Konserter og arrangementer',
  description: info.arrangementer.description,
  path: '/arrangementer',
});

/** How many past events the page lists. */
const PAST_EVENTS_SHOWN = 10;

const socialLinks = eventSocialLinks(info.socialLinks);

/**
 * The upcoming events at `now`, by their next show, with the shows that aren't over, and the newest past events,
 * by their last show.
 */
async function getEvents(now: Date): Promise<{ upcoming: UpcomingItem[]; past: PastEvent[] }> {
  const events = await getAllEventsWithPosts();
  const { upcoming, past } = splitEvents(events, now);
  return {
    // The place among all events, past ones included, so an event keeps its colour as time passes.
    upcoming: upcoming.map(({ description, ...event }) => ({
      index: eventIndex(events, event.slug),
      event,
      shows: upcomingShows(event, now),
    })),
    past: past
      .slice(0, PAST_EVENTS_SHOWN)
      .map((event): PastEvent => ({ slug: event.slug, name: event.name, start: lastShow(event).start })),
  };
}

export default async function EventsPage() {
  const { upcoming, past } = await getEvents(new Date());
  // One `Event` for each upcoming show, for search engines.
  const shows = upcoming.flatMap(({ event, shows }) =>
    eventShows({ ...event, shows }).map((show) => ({ ...show, newestPost: event.newestPost })),
  );
  return (
    <Layout fullWidth>
      {shows.length > 0 && <JsonLd data={eventsPageJsonLd(shows)} />}
      <PageBanner title="Arrangementer" photo={info.arrangementer.banner} />
      <PageContent className={style.events}>
        <h2>Kommende</h2>
        {upcoming.length > 0 ? (
          <ul className={style.upcoming}>
            {upcoming.map(({ index, event, shows }) => (
              <li key={event.slug}>
                <EventCard
                  index={index}
                  event={event}
                  shows={shows}
                  size="large"
                  nameAs="h3"
                  // «Utsolgt» only when every upcoming show is.
                  tickets={showsTicketSummary(eventShows({ ...event, shows }))}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className={style.empty}>
            Ingen planlagte arrangementer akkurat nå.{' '}
            {socialLinks.length > 0 && (
              <>
                Følg oss på{' '}
                {socialLinks.map((link, i) => (
                  <Fragment key={link.url}>
                    {i > 0 && ' eller '}
                    <NewTabLink href={link.url}>{link.label}</NewTabLink>
                  </Fragment>
                ))}
                , eller{' '}
              </>
            )}
            <Link href="/kontakt">{socialLinks.length > 0 ? 'kontakt oss' : 'Kontakt oss'}</Link> for spørsmål om
            Booking eller Opptak.
          </p>
        )}

        {past.length > 0 && (
          <>
            <h2>Tidligere</h2>
            <ul className={style.past}>
              {past.map((event) => (
                <li key={event.slug}>
                  <time dateTime={event.start.slice(0, 10)} className={style.date}>
                    {formatDate(event.start)}
                  </time>
                  <span>
                    <Link href={eventPath(event)}>{event.name}</Link>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </PageContent>
    </Layout>
  );
}
