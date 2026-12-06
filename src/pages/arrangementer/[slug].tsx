import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import cn from 'classnames';
import type { Root } from 'hast';

import Layout from 'src/components/DefaultLayout';
import ContentMeta from 'src/components/ContentMeta';
import { eventColor } from 'src/components/EventArt';
import NewTabLink from 'src/components/NewTabLink';
import PostContent from 'src/components/PostContent';
import PostPreview from 'src/components/PostPreview';
import WinkingFlower from 'src/components/WinkingFlower';
import type EventType from 'src/interfaces/event';
import type PostType from 'src/interfaces/post';
import { getEventPage } from 'src/lib/api';
import { formatEventTime } from 'src/lib/date';
import { formatPlace } from 'src/lib/eventPlace';
import { eventOver, getAllEvents } from 'src/lib/events';
import { revalidateSeconds } from 'src/lib/featured';
import { formatPrice, ticketInfo, ticketLink } from 'src/lib/tickets';
import { eventPageJsonLd, eventPath } from 'src/lib/structuredData';

import style from 'src/styles/pages/event.module.scss';
import markdownStyles from 'src/styles/components/markdown-styles.module.scss';

type Props = {
  event: EventType;
  /** All shows of the run the event belongs to, this one included, by start. */
  shows: EventType[];
  /** The run's place among all runs, for its colour, as on the events page. */
  index: number;
  /** The size of the event's image, when it has one. */
  imageSize: { width: number; height: number } | null;
  description: Root | null;
  /** Newest first. */
  posts: Omit<PostType, 'content'>[];
  /** The event is over, so tickets are no longer sold. */
  isOver: boolean;
};

/** The `dateTime` of an event's start: only the date when the time isn't set. */
function timeAttribute(event: EventType): string {
  return event.timeUnknown ? event.start.slice(0, 10) : event.start;
}

function EventTime({ event }: { event: EventType }) {
  return <time dateTime={timeAttribute(event)}>{formatEventTime(event.start, event.end, event.timeUnknown)}</time>;
}

export default function EventPage({ event, shows, index, imageSize, description, posts, isOver }: Props) {
  const newestPost = posts[0] ?? null;
  const place = formatPlace(event);
  // Once the event is over, the card says so and nothing about tickets.
  const tickets = isOver ? null : ticketInfo(event);
  const buyUrl = isOver ? null : ticketLink(event);
  // Prices don't matter when there are no tickets left.
  const prices = isOver || event.ticketSale === 'soldOut' ? [] : event.prices;
  const shareImage =
    event.image !== null
      ? { src: event.image, ...imageSize, alt: event.imageAlt ?? event.name }
      : newestPost !== null
        ? { src: newestPost.image, ...newestPost.imageSize, alt: newestPost.imageAlt ?? newestPost.title }
        : undefined;
  return (
    <Layout className={style.eventPage}>
      <ContentMeta
        title={event.name}
        description={
          event.excerpt ??
          newestPost?.excerpt ??
          `${formatEventTime(event.start, event.end, event.timeUnknown)}, ${place}.`
        }
        path={eventPath(event)}
        image={shareImage}
        jsonLd={eventPageJsonLd(
          event,
          newestPost && { slug: newestPost.slug, excerpt: newestPost.excerpt, image: newestPost.image },
        )}
      />

      <p className={style.backTop}>
        <Link href="/arrangementer">← Alle arrangementer</Link>
      </p>

      <section className={cn(style.card, style[eventColor(index)])} aria-labelledby="event-name">
        <div className={style.facts}>
          <h1 id="event-name" className={style.name}>
            {event.name}
          </h1>
          <dl className={style.list}>
            <div>
              <dt>{shows.length > 1 ? 'Forestillinger' : 'Når'}</dt>
              {shows.length > 1 ? (
                shows.map((show) => (
                  <dd key={show.slug} className={style.when}>
                    {show.slug === event.slug ? (
                      <span aria-current="page">
                        <EventTime event={show} />
                      </span>
                    ) : (
                      <Link href={eventPath(show)}>
                        <EventTime event={show} />
                      </Link>
                    )}
                  </dd>
                ))
              ) : (
                <dd className={style.when}>
                  <EventTime event={event} />
                </dd>
              )}
            </div>
            <div>
              <dt>Hvor</dt>
              <dd>{place}</dd>
            </div>
            {prices.length > 0 && (
              <div>
                <dt>Pris</dt>
                {prices.map((price) => (
                  <dd key={`${price.group}-${price.amount}`}>{formatPrice(price)}</dd>
                ))}
              </div>
            )}
            {tickets !== null && (
              <div>
                <dt>Billetter</dt>
                <dd>{tickets}</dd>
              </div>
            )}
          </dl>
          {(buyUrl !== null || event.facebookUrl !== null) && (
            <p className={style.actions}>
              {buyUrl !== null && (
                <NewTabLink className={style.tickets} href={buyUrl}>
                  Kjøp billetter
                </NewTabLink>
              )}
              {event.facebookUrl !== null && (
                <NewTabLink className={style.facebook} href={event.facebookUrl}>
                  Se arrangementet på Facebook
                </NewTabLink>
              )}
            </p>
          )}
          {isOver && <p className={style.over}>Arrangementet er over.</p>}
        </div>
        {event.image !== null && imageSize !== null ? (
          <Image
            className={style.image}
            src={event.image}
            width={imageSize.width}
            height={imageSize.height}
            alt={event.imageAlt ?? event.name}
            // Full width of the card on phones, then about 40% of the content column (see event.module.scss).
            sizes={'(min-width: 68rem) 26rem, (min-width: 48rem) 40vw, 100vw'}
            loading="eager"
            fetchPriority="high"
          />
        ) : (
          // The logo's flower, in brown so it shows on the card's colour, with eyes in the card's colour.
          <WinkingFlower className={style.flower} />
        )}
      </section>

      {description !== null && (
        <section className={style.description} aria-labelledby="about">
          <h2 id="about">Om arrangementet</h2>
          <PostContent className={markdownStyles.markdown} content={description} />
        </section>
      )}

      {posts.length > 0 && (
        <section className={style.posts} aria-labelledby="posts">
          <h2 id="posts">Aktuelt</h2>
          {posts.map((post) => (
            <PostPreview
              className={style.postPrev}
              key={post.slug}
              title={post.title}
              coverImage={post.image}
              date={post.date}
              slug={post.slug}
              excerpt={post.excerpt}
              imageAlt={post.imageAlt}
              headingLevel={3}
            />
          ))}
        </section>
      )}

      {/* Again at the end of a long page, where the link at the top is out of sight. */}
      {(description !== null || posts.length > 0) && (
        <p className={style.back}>
          <Link href="/arrangementer">← Alle arrangementer</Link>
        </p>
      )}
    </Layout>
  );
}

type Params = { params: { slug: string } };

export async function getStaticProps({ params }: Params) {
  const now = new Date();
  const page = await getEventPage(params.slug);
  const over = eventOver(page.event);
  const isOver = over <= now;
  const props: Props = { ...page, isOver };
  return {
    props,
    // Generates the page again when the event is over, so it stops offering tickets without a new deploy.
    revalidate: revalidateSeconds(isOver ? null : over, now),
  };
}

export async function getStaticPaths() {
  return {
    paths: [...getAllEvents().keys()].map((slug) => ({ params: { slug } })),
    fallback: false,
  };
}
