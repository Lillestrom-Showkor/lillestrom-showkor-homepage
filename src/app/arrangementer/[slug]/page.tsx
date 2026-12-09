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
import Supporters from 'src/components/Supporters';
import WinkingFlower from 'src/components/WinkingFlower';
import type { Show } from 'src/types/event';
import { getEventPage as loadEventPage } from 'src/lib/api';
import { eventDateTime, formatEventTime } from 'src/lib/date';
import { formatPlace } from 'src/lib/eventPlace';
import { eventPageShows } from 'src/lib/eventPage';
import { firstShow, getAllEvents } from 'src/lib/events';
import { type ShareImage, pageMetadata } from 'src/lib/metadata';
import { formatPrice } from 'src/lib/tickets';
import { eventPageJsonLd, eventPath } from 'src/lib/structuredData';

import style from './page.module.scss';
import markdownStyles from 'src/styles/components/markdown-styles.module.scss';

// Only the events in data/events/ exist; any other address is a 404.
export const dynamicParams = false;

// Generated again once a day, so the page stops offering tickets for each show after it is over without a new
// deploy.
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
      `${formatEventTime(firstShow(event).start, firstShow(event).end, firstShow(event).timeUnknown)}, ${formatPlace(firstShow(event))}.`,
    path: eventPath(event),
    image: shareImage(page),
  });
}

function EventTime({ show }: { show: Show }) {
  // «kl.» and the time kept together, so a long date on a phone wraps before them rather than between them.
  const text = formatEventTime(show.start, show.end, show.timeUnknown).replaceAll(' kl. ', ' kl.\u00a0');
  return <time dateTime={eventDateTime(show)}>{text}</time>;
}

export default async function EventPage({ params }: PageProps<'/arrangementer/[slug]'>) {
  const { event, index, imageSize, description, posts } = await getEventPage((await params).slug);
  const { lines, over: isOver, place, tickets, buyUrl, prices } = eventPageShows(event, new Date());
  const newestPost = posts[0] ?? null;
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
              <dt>{lines.length > 1 ? 'Forestillinger' : 'Når'}</dt>
              <dd>
                <ul className={style.shows}>
                  {lines.map((line) => (
                    <li
                      key={`${line.show.start}|${line.show.location}`}
                      // A block for each show when there are several, so they're easy to count.
                      className={cn(style.show, lines.length > 1 && style.showBlock, line.over && style.showPast)}
                    >
                      <span className={style.when}>
                        <EventTime show={line.show} />
                      </span>
                      {line.over && lines.length > 1 && <span className={style.pastLabel}>Er over</span>}
                      {line.place !== null && <span className={style.showDetail}>{line.place}</span>}
                      {(line.ticketInfo !== null || line.ticketUrl !== null) && (
                        <span className={cn(style.showDetail, style.showTickets)}>
                          {line.ticketInfo}
                          {line.ticketInfo !== null && line.ticketUrl !== null && ' · '}
                          {line.ticketUrl !== null && <NewTabLink href={line.ticketUrl}>Kjøp billetter</NewTabLink>}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
            {place !== null && (
              <div>
                <dt>Hvor</dt>
                <dd>{place}</dd>
              </div>
            )}
            {prices.length > 0 && (
              <div>
                <dt>Pris</dt>
                {prices.map((price) => (
                  <dd key={`${price.group}-${price.amount}`}>{formatPrice(price)}</dd>
                ))}
              </div>
            )}
            {tickets.length > 0 && (
              <div>
                <dt>Billetter</dt>
                {tickets.map((line) => (
                  <dd key={line}>{line}</dd>
                ))}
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
          <Supporters supporters={event.supporters} />
        </div>
        {event.image !== null && imageSize !== null ? (
          <Image
            className={style.image}
            src={event.image}
            width={imageSize.width}
            height={imageSize.height}
            alt={event.imageAlt ?? event.name}
            // Full width of the card on phones, then about 40% of the content column (see src/app/arrangementer/[slug]/page.module.scss).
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
