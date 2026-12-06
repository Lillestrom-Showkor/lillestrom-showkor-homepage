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
import { splitEvents } from 'src/lib/events';
import { revalidateSeconds } from 'src/lib/featured';
import { type EventPost, eventsPageJsonLd } from 'src/lib/structuredData';

import style from 'src/styles/pages/events.module.scss';

/** An event with the slugs of the posts that link to it, newest first, and the newest of them. */
type EventWithPosts = EventType & { posts: string[]; newestPost: EventPost | null; index: number };

type EventsProps = {
  /** Soonest first. */
  upcoming: EventWithPosts[];
  /** The newest past events, newest first. */
  past: EventWithPosts[];
};

/** How many past events the page lists. */
const PAST_EVENTS_SHOWN = 10;

const socialLinks = info.socialLinks.filter((link) => link.label === 'Instagram' || link.label === 'Facebook');

export default function EventsPage({ upcoming, past }: EventsProps) {
  return (
    <Layout className={style.events}>
      <ContentMeta
        title={'Arrangementer'}
        description={'Konserter, åpne øvelser og andre arrangementer med Lillestrøm Showkor.'}
        path={'/arrangementer'}
        jsonLd={upcoming.length > 0 ? eventsPageJsonLd(upcoming) : undefined}
      />
      <h1>Arrangementer</h1>

      <h2>Kommende arrangementer</h2>
      {upcoming.length > 0 ? (
        <ul className={style.upcoming}>
          {upcoming.map((event) => (
            // The id is the event's address in search engine data when no post is about it.
            <li key={event.slug} id={event.slug} className={style.event}>
              <EventArt index={event.index} className={style.art} />
              <div className={style.details}>
                <h3>{event.name}</h3>
                <p className={style.when}>
                  <time dateTime={event.start}>{formatEventTime(event.start, event.end)}</time>
                </p>
                <p className={style.where}>{formatPlace(event)}</p>
                {event.newestPost !== null && (
                  <Link as={`/posts/${event.newestPost.slug}`} href="/posts/[slug]">
                    {'Les mer'}
                    {/* Says which event, for screen readers; the visible words come first, for voice control. */}
                    <span className="visually-hidden">{` om ${event.name}`}</span>
                  </Link>
                )}
              </div>
            </li>
          ))}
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
                </time>{' '}
                {event.newestPost !== null ? (
                  <Link as={`/posts/${event.newestPost.slug}`} href="/posts/[slug]">
                    {event.name}
                  </Link>
                ) : (
                  event.name
                )}
                , {event.location}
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
  const { upcoming, past, nextChange } = splitEvents(
    (await getAllEventsWithPosts()).map((event, index) => ({ ...event, index })),
    now,
  );
  return {
    props: { upcoming, past: past.slice(0, PAST_EVENTS_SHOWN) },
    // Generates the page again when the next event is over, so it moves to the past without a new deploy.
    revalidate: revalidateSeconds(nextChange, now),
  };
};
