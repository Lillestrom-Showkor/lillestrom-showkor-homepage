import { cache } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import cn from 'classnames';

import Layout from 'src/components/Layout';
import JsonLd from 'src/components/JsonLd';
import { eventColor } from 'src/components/EventArt';
import NewTabLink from 'src/components/NewTabLink';
import PostContent from 'src/components/PostContent';
import PostPreview from 'src/components/PostPreview';
import WinkingFlower from 'src/components/WinkingFlower';
import type EventType from 'src/types/event';
import { getEventPage as loadEventPage } from 'src/lib/api';
import { formatEventTime } from 'src/lib/date';
import { formatPlace } from 'src/lib/eventPlace';
import { eventOver, getAllEvents } from 'src/lib/events';
import { type ShareImage, pageMetadata } from 'src/lib/metadata';
import { formatPrice, ticketInfo, ticketLink } from 'src/lib/tickets';
import { eventPageJsonLd, eventPath } from 'src/lib/structuredData';

import style from 'src/styles/pages/event.module.scss';
import markdownStyles from 'src/styles/components/markdown-styles.module.scss';

// Only the events in data/events/ exist; any other address is a 404.
export const dynamicParams = false;

// Generated again once a day, so the page stops offering tickets after the event without a new deploy.
export const revalidate = 86400;

export function generateStaticParams() {
  return [...getAllEvents().keys()].map((slug) => ({ slug }));
}

// The metadata and the page both need it: this reads the posts and events once for both. `slug` comes from
// the address, so a letter like ø in it would still be percent-encoded.
const getEventPage = cache((slug: string) => loadEventPage(decodeURIComponent(slug)));

type PageData = Awaited<ReturnType<typeof getEventPage>>;

/** The picture in link previews: the event's own, else the newest post's about it. */
function shareImage({ event, imageSize, posts }: PageData): ShareImage | undefined {
  const newestPost = posts[0] ?? null;
  if (event.image !== null) return { src: event.image, ...imageSize, alt: event.imageAlt ?? event.name };
  if (newestPost !== null) {
    return { src: newestPost.image, ...newestPost.imageSize, alt: newestPost.imageAlt ?? newestPost.title };
  }
  return undefined;
}

export async function generateMetadata({ params }: PageProps<'/arrangementer/[slug]'>) {
  const page = await getEventPage((await params).slug);
  const { event } = page;
  return pageMetadata({
    title: event.name,
    description:
      event.excerpt ??
      page.posts[0]?.excerpt ??
      `${formatEventTime(event.start, event.end, event.timeUnknown)}, ${formatPlace(event)}.`,
    path: eventPath(event),
    image: shareImage(page),
  });
}

/** The `dateTime` of an event's start: only the date when the time isn't set. */
function timeAttribute(event: EventType): string {
  return event.timeUnknown ? event.start.slice(0, 10) : event.start;
}

function EventTime({ event }: { event: EventType }) {
  return <time dateTime={timeAttribute(event)}>{formatEventTime(event.start, event.end, event.timeUnknown)}</time>;
}

export default async function EventPage({ params }: PageProps<'/arrangementer/[slug]'>) {
  const { event, shows, index, imageSize, description, posts } = await getEventPage((await params).slug);
  // Tickets are no longer sold once the event is over.
  const isOver = eventOver(event) <= new Date();
  const newestPost = posts[0] ?? null;
  const place = formatPlace(event);
  // Once the event is over, the card says so and nothing about tickets.
  const tickets = isOver ? null : ticketInfo(event);
  const buyUrl = isOver ? null : ticketLink(event);
  // Prices don't matter when there are no tickets left.
  const prices = isOver || event.ticketSale === 'soldOut' ? [] : event.prices;
  return (
    <Layout className={style.eventPage}>
      <JsonLd
        data={eventPageJsonLd(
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
