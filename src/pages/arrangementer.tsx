import React from 'react';
import Link from 'next/link';

import info from 'data/info.json';
import Layout from 'src/components/DefaultLayout';
import ContentMeta from 'src/components/ContentMeta';
import EventArt from 'src/components/EventArt';
import NewTabLink from 'src/components/NewTabLink';
import type EventType from 'src/interfaces/event';
import { getAllEventsWithPosts } from 'src/lib/api';
import { formatDate, formatEventTime } from 'src/lib/date';
import { formatPlace } from 'src/lib/eventPlace';
import { groupShows, splitEvents } from 'src/lib/events';
import { revalidateSeconds } from 'src/lib/featured';
import { type EventPost, eventsPageJsonLd } from 'src/lib/structuredData';

import style from 'src/styles/pages/events.module.scss';

/** An event with the slugs of the posts that link to it, newest first, and the newest of them. */
type EventWithPosts = EventType & { posts: string[]; newestPost: EventPost | null };

/** The upcoming shows of one event (see groupShows), and its place among all groups, for its colour. */
type ShowGroup = { index: number; shows: EventWithPosts[] };

type EventsProps = {
  /** Soonest first. */
  upcoming: ShowGroup[];
  /** The newest past events, newest first. */
  past: EventWithPosts[];
};

/** The `dateTime` of an event's start: only the date when the time isn't set. */
function timeAttribute(event: EventType): string {
  return event.timeUnknown ? event.start.slice(0, 10) : event.start;
}

/** How many past events the page lists. */
const PAST_EVENTS_SHOWN = 10;

const socialLinks = info.socialLinks.filter((link) => link.label === 'Instagram' || link.label === 'Facebook');

export default function EventsPage({ upcoming, past }: EventsProps) {
  const upcomingShows = upcoming.flatMap((group) => group.shows);
  return (
    <Layout className={style.events}>
      <ContentMeta
        title={'Arrangementer'}
        description={'Konserter, åpne øvelser og andre arrangementer med Lillestrøm Showkor.'}
        path={'/arrangementer'}
        jsonLd={upcomingShows.length > 0 ? eventsPageJsonLd(upcomingShows) : undefined}
      />
      <h1>Arrangementer</h1>

      <h2>Kommende arrangementer</h2>
      {upcoming.length > 0 ? (
        <ul className={style.upcoming}>
          {upcoming.map(({ index, shows }) => {
            const [first] = shows;
            const newestPost = shows.find((show) => show.newestPost !== null)?.newestPost ?? null;
            return (
              // The ids are the shows' addresses in search engine data when no post is about them.
              <li key={first.slug} id={shows.length === 1 ? first.slug : undefined} className={style.event}>
                <EventArt index={index} className={style.art} />
                <div className={style.details}>
                  <h3>{first.name}</h3>
                  {shows.length === 1 ? (
                    <p className={style.when}>
                      <time dateTime={timeAttribute(first)}>
                        {formatEventTime(first.start, first.end, first.timeUnknown)}
                      </time>
                    </p>
                  ) : (
                    <ul className={style.shows} aria-label={'Forestillinger'}>
                      {shows.map((show) => (
                        <li key={show.slug} id={show.slug} className={style.when}>
                          <time dateTime={timeAttribute(show)}>
                            {formatEventTime(show.start, show.end, show.timeUnknown)}
                          </time>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className={style.where}>{formatPlace(first)}</p>
                  {newestPost !== null && (
                    <Link as={`/posts/${newestPost.slug}`} href="/posts/[slug]">
                      {'Les mer'}
                      {/* Says which event, for screen readers; the visible words come first, for voice control. */}
                      <span className="visually-hidden">{` om ${first.name}`}</span>
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={style.empty}>
          Ingen planlagte arrangementer akkurat nå. Følg oss på{' '}
          {socialLinks.map((link, i) => (
            <React.Fragment key={link.url}>
              {i > 0 && ' eller '}
              <NewTabLink href={link.url}>{link.label}</NewTabLink>
            </React.Fragment>
          ))}
          , eller <Link href="/kontakt">kontakt oss</Link> for spørsmål om Booking eller Opptak.
        </p>
      )}

      {past.length > 0 && (
        <>
          <h2>Tidligere arrangementer</h2>
          <ul className={style.past}>
            {past.map((event) => (
              <li key={event.slug}>
                <time dateTime={event.start.slice(0, 10)} className={style.date}>
                  {formatDate(event.start)}
                </time>
                <span>
                  {event.newestPost !== null ? (
                    <Link as={`/posts/${event.newestPost.slug}`} href="/posts/[slug]">
                      {event.name}
                    </Link>
                  ) : (
                    event.name
                  )}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Layout>
  );
}

export const getStaticProps = async () => {
  const now = new Date();
  const events = await getAllEventsWithPosts();
  const { upcoming, past, nextChange } = splitEvents(events, now);
  const isUpcoming = new Set(upcoming.map((event) => event.slug));
  // Groups are made from all events, past ones included, so a group keeps its colour as time passes and a run
  // that has started still counts as one.
  const groups: ShowGroup[] = groupShows(events)
    .map((shows, index) => ({ index, shows: shows.filter((show) => isUpcoming.has(show.slug)) }))
    .filter((group) => group.shows.length > 0)
    .sort((a, b) => (a.shows[0].start < b.shows[0].start ? -1 : a.shows[0].start > b.shows[0].start ? 1 : 0));
  return {
    props: { upcoming: groups, past: past.slice(0, PAST_EVENTS_SHOWN) },
    // Generates the page again when the next event is over, so it moves to the past without a new deploy.
    revalidate: revalidateSeconds(nextChange, now),
  };
};
