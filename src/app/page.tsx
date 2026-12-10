import Image from 'next/image';
import cn from 'classnames';

import Layout from 'src/components/Layout';
import IndexSection from 'src/components/IndexSection';
import PostContent from 'src/components/PostContent';

import style from './page.module.scss';
import JsonLd from 'src/components/JsonLd';
import { eventFlower } from 'src/components/EventArt';
import { getAllPosts } from 'src/lib/api';
import { eventDateTime, formatEventTime, formatShowsSummary } from 'src/lib/date';
import { formatPlaces } from 'src/lib/eventPlace';
import { eventIndex, eventShows, getAllEvents, upcomingShows } from 'src/lib/events';
import { selectFeaturedPost } from 'src/lib/featured';
import { selectFeaturedEvent } from 'src/lib/featuredEvent';
import { localImageSize, parsePageText } from 'src/lib/markdown';
import info from 'src/lib/info';
import { pageMetadata } from 'src/lib/metadata';
import { rehearsalTimeAndPlace } from 'src/lib/rehearsals';
import { getConductor } from 'src/lib/conductor';
import { sharedTicketLink, showsTicketSummary } from 'src/lib/tickets';
import type { EventShow, Show } from 'src/types/event';
import PostType from 'src/types/post';
import Link from 'next/link';
import NewTabLink from 'src/components/NewTabLink';
import { eventPath, organizationJsonLd } from 'src/lib/structuredData';

type ImageWithSize = { src: string; width: number; height: number };

/** The event shown on the main page (see selectFeaturedEvent), with what its section needs. */
type FeaturedEventProps = {
  /** The event as the show to tell about: its next show, or its last once it is over. */
  event: Omit<EventShow, 'description'>;
  /** The shows to tell about, as on the event's card: those still to come, or all once it is over. */
  shows: Show[];
  /** The event is over, and shown for the week after its last show. */
  over: boolean;
  /** How many other events are coming up soon as well. */
  others: number;
  /** The featured post when it is about this event: the section then links to it, in place of its own. */
  post: Pick<PostType, 'slug' | 'title' | 'excerpt'> | null;
  /** The event's image, else the post's, else null for the event's flower. */
  image: (ImageWithSize & { alt: string }) | null;
  /** The event's place among all events, for the colour of its flower, as on the events page. */
  index: number;
};

// Generated again once a day, so the featured post and event follow the calendar without a new deploy.
export const revalidate = 86400;

export const metadata = pageMetadata({
  title: 'Blandakor i Lillestrøm på Romerike',
  description: info.forside.description,
  path: '/',
});

// The skip link jumps past the cover photo, which fills most of the first screen, to the first section.
const ABOUT_ID = 'hvem-er-vi';
const EVENT_ID = 'arrangement';

/**
 * Which side the image goes on and the background of each section shown, by its place on the page, so they
 * alternate whichever sections are shown. The last section, «Bli med i koret?», keeps its blue background.
 */
function alternating<K extends string>(keys: (K | false)[]): Record<K, { imageLeft: boolean; tint: string }> {
  const shown = keys.filter((key): key is K => key !== false);
  return Object.fromEntries(
    shown.map((key, position) => [
      key,
      { imageLeft: position % 2 === 1, tint: position % 2 === 1 ? style.cream : style.white },
    ]),
  ) as Record<K, { imageLeft: boolean; tint: string }>;
}

function FeaturedEventSection({
  id,
  featured: { event, shows, over, others, post, image, index },
  imageLeft,
  className,
}: {
  id?: string;
  featured: FeaturedEventProps;
  imageLeft: boolean;
  className: string;
}) {
  const showTickets = eventShows({ ...event, shows });
  // «Utsolgt» only when every show is, and a button only when every show sells tickets in the same place.
  const tickets = over ? null : showsTicketSummary(showTickets);
  const buy = over ? null : sharedTicketLink(showTickets);
  const excerpt = post?.excerpt ?? event.excerpt;
  const more = post !== null ? `/aktuelt/${post.slug}` : eventPath(event);
  const title = post?.title ?? event.name;
  return (
    <IndexSection
      id={id}
      className={cn(style.featuredEvent, className)}
      imageSrc={image ?? eventFlower(index)}
      imageAlt={image?.alt ?? ''}
      imageLeft={imageLeft}
      title={<Link href={eventPath(event)}>{event.name}</Link>}
    >
      <p className={style.when}>
        {shows.length === 1 ? (
          <time dateTime={eventDateTime(shows[0])}>
            {formatEventTime(shows[0].start, shows[0].end, shows[0].timeUnknown)}
          </time>
        ) : (
          formatShowsSummary(shows)
        )}
      </p>
      <p className={style.where}>{formatPlaces(shows)}</p>
      {over && <p className={style.thanks}>Takk til alle som kom!</p>}
      {tickets !== null && <p className={style.tickets}>{tickets}</p>}
      {excerpt !== null && <p>{excerpt}</p>}
      <p className={style.eventLinks}>
        <Link href={more}>
          {'Les mer'}
          {/* Says about what, for screen readers; the visible words come first, for voice control. */}
          <span className="visually-hidden">{` om ${title}`}</span>
        </Link>
        {buy !== null && <NewTabLink href={buy}>{'Kjøp billetter'}</NewTabLink>}
        {others > 0 && <Link href="/arrangementer">{'Flere arrangementer'}</Link>}
      </p>
    </IndexSection>
  );
}

export default async function Index() {
  const { featuredEvent, featuredPost } = await getFeatured(new Date());
  // The «Hvem er vi?» text is under «Om koret», the photos and other texts under «Forside».
  const { aboutText } = info;
  const { heroImage, aboutImage, bookingImage, bookingText, joinImage, joinText } = info.forside;
  const hero = { ...heroImage, ...(await localImageSize(heroImage.src)) };
  const about = { ...aboutImage, ...(await localImageSize(aboutImage.src)) };
  const booking = { ...bookingImage, ...(await localImageSize(bookingImage.src)) };
  const join = { ...joinImage, ...(await localImageSize(joinImage.src)) };
  const conductor = getConductor();
  // An event coming up goes first, as that's what most visitors look for then. In the week after it, the
  // introduction comes first again.
  const eventFirst = featuredEvent !== null && !featuredEvent.over;
  const sections = alternating([
    eventFirst && 'event',
    'about',
    featuredEvent !== null && !eventFirst && 'event',
    featuredPost !== null && 'post',
    'booking',
    'join',
  ]);
  return (
    <Layout fullWidth className={style.index} skipTo={eventFirst ? EVENT_ID : ABOUT_ID}>
      <JsonLd data={organizationJsonLd()} />
      <section className={style.title}>
        {/* The logo in the header already shows the name, so the heading is only for screen readers. */}
        <h1 className="visually-hidden">Lillestrøm Showkor – blandakor i Lillestrøm på Romerike</h1>
        <Image
          alt={hero.alt}
          src={hero}
          className={style.coverImg}
          loading="eager"
          fetchPriority="high"
          // Fills the screen's width. Without this, phones get the photo at its full 2048px.
          sizes="100vw"
        />
      </section>
      {featuredEvent && eventFirst && (
        <FeaturedEventSection
          id={EVENT_ID}
          featured={featuredEvent}
          imageLeft={sections.event.imageLeft}
          className={sections.event.tint}
        />
      )}
      <IndexSection
        id={ABOUT_ID}
        className={sections.about.tint}
        imageSrc={about}
        imageAlt={about.alt}
        imageLeft={sections.about.imageLeft}
        title={'Hvem er vi?'}
      >
        <PostContent content={parsePageText(aboutText)} newTabLinks />
        {conductor.bio !== null && (
          <p>
            {conductor.bio}
            {conductor.postPath !== null && (
              <>
                {' '}
                <Link href={conductor.postPath}>{'Les mer om dirigenten'}</Link>
              </>
            )}
          </p>
        )}
      </IndexSection>
      {featuredEvent && !eventFirst && (
        <FeaturedEventSection
          featured={featuredEvent}
          imageLeft={sections.event.imageLeft}
          className={sections.event.tint}
        />
      )}
      {featuredPost && (
        <IndexSection
          className={sections.post.tint}
          imageSrc={{ src: featuredPost.image, ...(featuredPost.imageSize ?? { width: 256, height: 256 }) }}
          imageAlt={featuredPost.imageAlt ?? featuredPost.title}
          imageLeft={sections.post.imageLeft}
          title={<Link href={`/aktuelt/${featuredPost.slug}`}>{featuredPost.title}</Link>}
        >
          <p>{featuredPost.excerpt}</p>
          <Link href={`/aktuelt/${featuredPost.slug}`}>
            {'Les mer...'}
            {/* Says which post, for screen readers; the visible words come first, for voice control. */}
            <span className="visually-hidden">{` om ${featuredPost.title}`}</span>
          </Link>
        </IndexSection>
      )}
      <IndexSection
        className={cn(style.booking, sections.booking.tint)}
        imageSrc={booking}
        imageAlt={booking.alt}
        imageLeft={sections.booking.imageLeft}
        title={'Konserter og opptredener'}
      >
        <PostContent content={parsePageText(bookingText)} newTabLinks />
        <Link href="/kontakt" className={style.bookLink}>
          {'Booking'}
        </Link>
      </IndexSection>
      {/* Always blue, whatever its place: only its image side alternates. */}
      <IndexSection
        className={style.join}
        imageSrc={join}
        imageAlt={join.alt}
        imageLeft={sections.join.imageLeft}
        title={'Bli med i koret?'}
      >
        <PostContent content={parsePageText(joinText)} newTabLinks />
        <p>Vi øver {rehearsalTimeAndPlace()}, som er kort vei med tog fra Oslo og store deler av Akershus.</p>
        <p>Gå til opptakssiden vår og registrer deg, så kontakter vi deg for mulig prøvesang eller åpen øvelse!</p>
        <Link href="/opptak" className={style.joinLink}>
          {'Opptak'}
        </Link>
      </IndexSection>
    </Layout>
  );
}

/**
 * The event and the post the main page shows at `now`. The post is null if all have expired, or it is shown
 * with the event.
 */
async function getFeatured(now: Date): Promise<{
  featuredEvent: FeaturedEventProps | null;
  featuredPost: Omit<PostType, 'content'> | null;
}> {
  const posts = await getAllPosts();
  const events = [...getAllEvents().values()];
  const featured = selectFeaturedPost(posts, now);
  const shown = selectFeaturedEvent(events, now);

  // A featured post about the featured event is shown in the event's section, not as a section of its own.
  const postAboutEvent =
    shown !== null && featured !== null && featured.events.some((event) => event.slug === shown.event.slug);

  let featuredEvent: FeaturedEventProps | null = null;
  if (shown !== null) {
    // The show to tell about, with the event's name, image and prices.
    const { description, ...event } = eventShows({ ...shown.event, shows: [shown.show] })[0];
    const post = postAboutEvent ? featured! : null;
    let image: FeaturedEventProps['image'] = null;
    if (event.image !== null) {
      image = { src: event.image, ...(await localImageSize(event.image)), alt: event.imageAlt ?? '' };
    } else if (post !== null && post.imageSize !== null) {
      image = { src: post.image, ...post.imageSize, alt: post.imageAlt ?? post.title };
    }
    featuredEvent = {
      event,
      shows: shown.over ? shown.event.shows : upcomingShows(shown.event, now),
      over: shown.over,
      others: shown.others,
      post: post !== null ? { slug: post.slug, title: post.title, excerpt: post.excerpt } : null,
      image,
      index: eventIndex(events, event.slug),
    };
  }

  let featuredPost: Omit<PostType, 'content'> | null = null;
  if (featured && !postAboutEvent) {
    const { content, ...post } = featured;
    featuredPost = post;
  }

  return { featuredEvent, featuredPost };
}
