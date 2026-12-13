import info from 'src/lib/info';
import type EventType from 'src/types/event';
import type { EventShow, Supporter } from 'src/types/event';
import { eventShows } from './events';
import type PostType from 'src/types/post';

// schema.org data for search engines. Test changes with https://search.google.com/test/rich-results.
// The facts about the choir come from data/info.json and the files the CMS writes (see src/lib/info.ts).

export function absoluteUrl(path: string): string {
  return new URL(path, info.url).href;
}

export const organizationId = `${info.url}/#organization`;

function organization() {
  return {
    '@type': 'MusicGroup',
    '@id': organizationId,
    name: info.name,
    url: info.url,
    logo: absoluteUrl(info.logo),
    image: absoluteUrl(info.forside.aboutImage.src),
    description: info.description,
    foundingDate: info.foundingDate,
    foundingLocation: { '@type': 'Place', name: info.address.locality },
    address: {
      '@type': 'PostalAddress',
      addressLocality: info.address.locality,
      addressRegion: info.address.region,
      addressCountry: info.address.country,
    },
    areaServed: info.areaServed,
    identifier: { '@type': 'PropertyValue', propertyID: 'Organisasjonsnummer', value: info.orgNumber },
    sameAs: info.socialLinks.map((link) => link.url),
  };
}

export function organizationJsonLd() {
  return { '@context': 'https://schema.org', ...organization() };
}

/**
 * Adds the UTC offset of `timeZone` in data/info.json to a local `YYYY-MM-DDTHH:mm` time, as Google wants
 * event times with a time zone.
 */
export function withTimeZoneOffset(local: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return local;
  const asUtc = new Date(`${local}:00Z`);
  const offsetName = new Intl.DateTimeFormat('en-US', { timeZone: info.timeZone, timeZoneName: 'longOffset' })
    .formatToParts(asUtc)
    .find((part) => part.type === 'timeZoneName')?.value;
  const offset = offsetName?.replace('GMT', '') || '+00:00';
  return `${local}:00${offset}`;
}

/** What an event's search engine data takes from a post about it. */
export type EventPost = Pick<PostType, 'slug' | 'excerpt' | 'image'>;

/** The address of an event's own page. */
export function eventPath(event: Pick<EventType, 'slug'>): string {
  return `/arrangementer/${event.slug}`;
}

/**
 * schema.org data for one show of an event: search engines get one `Event` for each show, all linking to the
 * event's page. Its description and picture are the event's own, or else those of `post`, the
 * newest post about it, or else the site's share picture.
 */
function eventJsonLd(event: Omit<EventShow, 'description'>, post: EventPost | null) {
  const description = event.excerpt ?? post?.excerpt;
  const offers = eventOffers(event);
  return {
    '@type': 'Event',
    name: event.name,
    ...(description ? { description } : {}),
    image: absoluteUrl(event.image ?? post?.image ?? info.shareImage.src),
    url: absoluteUrl(eventPath(event)),
    // Only the dates when the time isn't set, as the times are then placeholders.
    startDate: event.timeUnknown ? event.start.slice(0, 10) : withTimeZoneOffset(event.start),
    ...(event.end ? { endDate: event.timeUnknown ? event.end.slice(0, 10) : withTimeZoneOffset(event.end) } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: event.location,
      address: {
        '@type': 'PostalAddress',
        ...(event.address ? { streetAddress: event.address } : {}),
        ...(event.postalCode ? { postalCode: event.postalCode } : {}),
        addressLocality: event.city ?? info.address.locality,
        addressCountry: info.address.country,
      },
    },
    ...(offers ? { offers } : {}),
    ...(event.ticketSale === 'free' ? { isAccessibleForFree: true } : {}),
    organizer: { '@id': organizationId },
    performer: { '@id': organizationId },
    ...(event.supporters.length > 0 ? { funder: event.supporters.map(supporterJsonLd) } : {}),
  };
}

/** A supporter of an event, as the schema.org organization that funds it. */
function supporterJsonLd({ name, logo, url }: Supporter) {
  return {
    '@type': 'Organization',
    name,
    ...(url !== null ? { url } : {}),
    ...(logo !== null ? { logo: absoluteUrl(logo) } : {}),
  };
}

/**
 * How tickets are sold, as schema.org offers, one for each price: online at `ticketUrl`, only at the door, or sold
 * out. An event that needs no ticket has one offer with the price 0, as Google wants for free events. Null when the
 * event says nothing about tickets, or sells none.
 */
function eventOffers(event: Pick<EventType, 'ticketUrl' | 'ticketSale' | 'prices'>) {
  if (event.ticketSale === 'free') return { '@type': 'Offer', price: 0, priceCurrency: 'NOK' };
  const availability =
    event.ticketSale === 'soldOut'
      ? 'https://schema.org/SoldOut'
      : event.ticketSale === 'venue' && event.ticketUrl === null
        ? 'https://schema.org/InStoreOnly'
        : null;
  const offer = {
    '@type': 'Offer',
    ...(event.ticketUrl !== null ? { url: event.ticketUrl } : {}),
    ...(availability !== null ? { availability } : {}),
  };
  if (event.prices.length > 0) {
    return event.prices.map(({ group, amount }) => ({
      ...offer,
      ...(group !== null ? { name: group } : {}),
      price: amount,
      priceCurrency: 'NOK',
    }));
  }
  return Object.keys(offer).length > 1 ? offer : null;
}

/** schema.org data for an event's own page, one `Event` for each show, with the newest post about it if any. */
export function eventPageJsonLd(event: EventType, newestPost: EventPost | null) {
  return {
    '@context': 'https://schema.org',
    '@graph': [organization(), ...eventShows(event).map((show) => eventJsonLd(show, newestPost))],
  };
}

/**
 * schema.org data for the events page: each of `events` (the upcoming shows), with the newest post about its event
 * if any.
 */
export function eventsPageJsonLd(events: (Omit<EventShow, 'description'> & { newestPost: EventPost | null })[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': [organization(), ...events.map(({ newestPost, ...event }) => eventJsonLd(event, newestPost))],
  };
}

export function postJsonLd(post: Omit<PostType, 'content'>) {
  const url = absoluteUrl(`/aktuelt/${post.slug}`);
  const image = absoluteUrl(post.image);
  const article = {
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: post.title,
    description: post.excerpt,
    image,
    datePublished: post.date,
    inLanguage: info.language,
    url,
    mainEntityOfPage: url,
    author: { '@id': organizationId },
    publisher: { '@id': organizationId },
  };
  const events = post.events.flatMap((event) => eventShows(event).map((show) => eventJsonLd(show, post)));

  return {
    '@context': 'https://schema.org',
    '@graph': [organization(), article, ...events],
  };
}
