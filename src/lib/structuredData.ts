import info from 'data/info.json';
import type PostType from 'src/interfaces/post';

// schema.org data for search engines. Test changes with https://search.google.com/test/rich-results.
// The facts about the choir come from data/info.json.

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
    image: absoluteUrl(info.image),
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

export function postJsonLd(post: Omit<PostType, 'content'>) {
  const url = absoluteUrl(`/posts/${post.slug}`);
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
  const events = post.events.map((event) => ({
    '@type': 'Event',
    name: event.name ?? post.title,
    description: post.excerpt,
    image,
    url,
    startDate: withTimeZoneOffset(event.start),
    ...(event.end ? { endDate: withTimeZoneOffset(event.end) } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: event.location,
      address: {
        '@type': 'PostalAddress',
        ...(event.address ? { streetAddress: event.address } : {}),
        addressLocality: event.city ?? info.address.locality,
        addressCountry: info.address.country,
      },
    },
    organizer: { '@id': organizationId },
    performer: { '@id': organizationId },
  }));

  return {
    '@context': 'https://schema.org',
    '@graph': [organization(), article, ...events],
  };
}
