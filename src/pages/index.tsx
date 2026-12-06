import React from 'react';
import Image from 'next/image';
import cn from 'classnames';

import Layout, { IndexLayoutSection } from 'src/components/IndexLayout';

import coverImg from 'public/images/cover.jpg';
import heroImg from 'public/images/cover_julekonsert_2026.jpg';
import bookingImg from 'public/images/connect-white-winter-hymnal.jpg';
import joinImg from 'public/images/korsang-farger.jpg';

import style from 'src/styles/pages/index.module.scss';
import ContentMeta from 'src/components/ContentMeta';
import { eventFlower } from 'src/components/EventArt';
import { getAllPosts } from 'src/lib/api';
import { formatEventTime } from 'src/lib/date';
import { formatPlace } from 'src/lib/eventPlace';
import { getAllEvents, groupShows } from 'src/lib/events';
import { revalidateSeconds, selectFeaturedPost } from 'src/lib/featured';
import { selectFeaturedEvent } from 'src/lib/featuredEvent';
import { localImageSize } from 'src/lib/markdown';
import { ticketLink, ticketSummary } from 'src/lib/tickets';
import type EventType from 'src/interfaces/event';
import PostType from 'src/interfaces/post';
import Link from 'next/link';
import NewTabLink from 'src/components/NewTabLink';
import { eventPath, organizationJsonLd } from 'src/lib/structuredData';

type ImageWithSize = { src: string; width: number; height: number };

/** The event shown on the main page (see selectFeaturedEvent), with what its section needs. */
type FeaturedEventProps = {
  event: Omit<EventType, 'description'>;
  /** The event is over, and shown for the week after it. */
  over: boolean;
  /** How many other events are coming up soon as well. */
  others: number;
  /** The featured post when it is about this event: the section then links to it, in place of its own. */
  post: Pick<PostType, 'slug' | 'title' | 'excerpt'> | null;
  /** The event's image, else the post's, else null for the event's flower. */
  image: (ImageWithSize & { alt: string }) | null;
  /** The event's place among all runs of shows, for the colour of its flower, as on the events page. */
  index: number;
};

type IndexProps = {
  featuredEvent: FeaturedEventProps | null;
  /** The newest post that hasn't expired, or null if all have or it is shown with `featuredEvent`. */
  featuredPost: Omit<PostType, 'content'> | null;
};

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

/** The `dateTime` of an event's start: only the date when the time isn't set. */
function timeAttribute(event: Pick<EventType, 'start' | 'timeUnknown'>): string {
  return event.timeUnknown ? event.start.slice(0, 10) : event.start;
}

function FeaturedEventSection({
  id,
  featured: { event, over, others, post, image, index },
  imageLeft,
  className,
}: {
  id?: string;
  featured: FeaturedEventProps;
  imageLeft: boolean;
  className: string;
}) {
  const tickets = over ? null : ticketSummary(event);
  const buy = over ? null : ticketLink(event);
  const excerpt = post?.excerpt ?? event.excerpt;
  const more = post !== null ? `/posts/${post.slug}` : eventPath(event);
  const title = post?.title ?? event.name;
  return (
    <IndexLayoutSection
      id={id}
      className={cn(style.featuredEvent, className)}
      imageSrc={image ?? eventFlower(index)}
      imageAlt={image?.alt ?? ''}
      imageLeft={imageLeft}
      title={<Link href={eventPath(event)}>{event.name}</Link>}
    >
      <p className={style.when}>
        <time dateTime={timeAttribute(event)}>{formatEventTime(event.start, event.end, event.timeUnknown)}</time>
      </p>
      <p className={style.where}>{formatPlace(event)}</p>
      {over && <p className={style.thanks}>Takk til alle som kom!</p>}
      {tickets !== null && <p className={style.tickets}>{tickets}</p>}
      {excerpt !== null && <p>{excerpt}</p>}
      <p className={style.eventLinks}>
        <Link href={more}>
          {'Les mer'}
          {/* Says about what, for screen readers; the visible words come first, for voice control. */}
          <span className="visually-hidden">{` om ${title}`}</span>
        </Link>
        {buy !== null && <NewTabLink href={buy}>{'Kjøp billett'}</NewTabLink>}
        {others > 0 && <Link href="/arrangementer">{'Flere arrangementer'}</Link>}
      </p>
    </IndexLayoutSection>
  );
}

export default function Index({ featuredEvent, featuredPost }: IndexProps) {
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
    <Layout className={style.index} skipTo={eventFirst ? EVENT_ID : ABOUT_ID}>
      <ContentMeta title={'Show, sang og glede på Romerike'} path={'/'} jsonLd={organizationJsonLd()} />
      <section className={cn(style.title, style.collage)}>
        <div className={style.content}>
          <h1>Lillestrøm Showkor</h1>
        </div>
        {/* Faded background behind the title, so it is left out for screen readers. */}
        <Image
          alt=""
          src={heroImg}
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
      <IndexLayoutSection
        id={ABOUT_ID}
        className={sections.about.tint}
        imageSrc={coverImg}
        imageAlt={'Korister i Lillestrøm Showkor som smiler og vinker til kameraet'}
        imageLeft={sections.about.imageLeft}
        title={'Hvem er vi?'}
      >
        <p>
          Lillestrøm Showkor er et dynamisk kor i Lillestrøm, etablert i januar 2019. Vi har sangere fra store deler av
          Nedre Romerike og elsker å utforske rytmisk musikk innen et bredt spekter av sjangre.
        </p>
        <p>
          Vårt mål er å underholde på ulike eventer og konserter, og med vår musikalske lekenhet og lidenskap blir hver
          fremføring en minneverdig opplevelse. Fra klassiske slagere til moderne hits, sørger Lillestrøm Showkor for at
          det alltid svinger. Ser du etter et kor i Lillestrøm eller ellers på Romerike, er vi et kor som garanterer
          musikkglede!
        </p>
      </IndexLayoutSection>
      {featuredEvent && !eventFirst && (
        <FeaturedEventSection
          featured={featuredEvent}
          imageLeft={sections.event.imageLeft}
          className={sections.event.tint}
        />
      )}
      {featuredPost && (
        <IndexLayoutSection
          className={sections.post.tint}
          imageSrc={{ src: featuredPost.image, ...(featuredPost.imageSize ?? { width: 256, height: 256 }) }}
          imageAlt={featuredPost.imageAlt ?? featuredPost.title}
          imageLeft={sections.post.imageLeft}
          title={
            <Link as={`/posts/${featuredPost.slug}`} href="/posts/[slug]">
              {featuredPost.title}
            </Link>
          }
        >
          <p>{featuredPost.excerpt}</p>
          <Link as={`/posts/${featuredPost.slug}`} href="/posts/[slug]">
            {'Les mer...'}
            {/* Says which post, for screen readers; the visible words come first, for voice control. */}
            <span className="visually-hidden">{` om ${featuredPost.title}`}</span>
          </Link>
        </IndexLayoutSection>
      )}
      <IndexLayoutSection
        className={cn(style.booking, sections.booking.tint)}
        imageSrc={bookingImg}
        imageAlt={'Lillestrøm Showkor synger på scenen i fargerike jakker'}
        imageLeft={sections.booking.imageLeft}
        title={'Konserter og Opptredener'}
      >
        <p>
          Vi opptrer på både små og store arenaer. Vi har årlig vært på sykehjem og Lysvandring og langs Sagelva med
          rolige fremføringer for å glede unge og gamle. I tillegg har vi regelmessig større konserter. Blant annet har
          vi hatt flere konserter på Lillestrøm Kultursenter, samt på{' '}
          <NewTabLink href={'https://www.byfesten.no/'}>Byfesten i Lillestrøm</NewTabLink>.
        </p>
        <p>
          Er du interessert i å leie oss inn til en tilstelning eller konsert? Vi kan stille enten som hele eller deler
          av koret, gitt at repertoaret vårt passer. Ta kontakt, så forsøker vi å finne noe som passer!
        </p>
        <Link as={`/kontakt`} href="/kontakt" className={style.bookLink}>
          {'Booking'}
        </Link>
      </IndexLayoutSection>
      {/* Always blue, whatever its place: only its image side alternates. */}
      <IndexLayoutSection
        className={style.join}
        imageSrc={joinImg}
        imageAlt={'Illustrasjon av fargerike, dansende silhuetter under svevende noter'}
        imageLeft={sections.join.imageLeft}
        title={'Bli med i koret?'}
      >
        <p>
          Bor du i Lillestrøm eller et annet sted på Nedre Romerike og lurer på å bli med i et kor? Vi er et energisk og
          talentfullt kor som holder til i Lillestrøm. Hos oss kombineres sangglede med show og underholdning, og passer
          for alle som ønsker å synge i et sosialt og kreativt miljø.
        </p>
        <p>Gå til opptakssiden vår og registrer deg, så kontakter vi deg for mulig prøvesang eller åpen øvelse!</p>
        <Link as={`/opptak`} href="/opptak" className={style.joinLink}>
          {'Opptak'}
        </Link>
      </IndexLayoutSection>
    </Layout>
  );
}

export const getStaticProps = async () => {
  const now = new Date();
  const posts = await getAllPosts();
  const events = [...getAllEvents().values()];
  const featured = selectFeaturedPost(posts, now);
  const { featured: shown, nextChange } = selectFeaturedEvent(events, now);

  // A featured post about the featured event is shown in the event's section, not as a section of its own.
  const postAboutEvent =
    shown !== null && featured !== null && featured.post.events.some((event) => event.slug === shown.event.slug);

  let featuredEvent: FeaturedEventProps | null = null;
  if (shown !== null) {
    const { description, ...event } = shown.event;
    const post = postAboutEvent ? featured!.post : null;
    let image: FeaturedEventProps['image'] = null;
    if (event.image !== null) {
      image = { src: event.image, ...(await localImageSize(event.image)), alt: event.imageAlt ?? '' };
    } else if (post !== null && post.imageSize !== null) {
      image = { src: post.image, ...post.imageSize, alt: post.imageAlt ?? post.title };
    }
    featuredEvent = {
      event,
      over: shown.over,
      others: shown.others,
      post: post !== null ? { slug: post.slug, title: post.title, excerpt: post.excerpt } : null,
      image,
      index: groupShows(events).findIndex((shows) => shows.some((show) => show.slug === event.slug)),
    };
  }

  let featuredPost: IndexProps['featuredPost'] = null;
  if (featured && !postAboutEvent) {
    const { content, ...post } = featured.post;
    featuredPost = post;
  }

  // Generates the page again when the featured post expires, or the featured event changes, without a new deploy.
  const changes = [featured?.until ?? null, nextChange].filter((time) => time !== null);
  const nextUpdate = changes.length > 0 ? new Date(Math.min(...changes.map((time) => time.getTime()))) : null;
  return {
    props: { featuredEvent, featuredPost },
    revalidate: revalidateSeconds(nextUpdate, now),
  };
};
