import { describe, expect, it } from 'vitest';

import type EventType from 'src/interfaces/event';
import { eventPageJsonLd, eventsPageJsonLd, postJsonLd } from './structuredData';

const event: EventType = {
  slug: '2027-03-14-varkonsert',
  name: 'Vårkonsert',
  start: '2027-03-14T18:00',
  end: '2027-03-14T19:30',
  timeUnknown: false,
  location: 'Kulturhuset',
  address: 'Eksempelgata 1',
  postalCode: '2000',
  city: null,
  image: null,
  imageAlt: null,
  description: null,
  excerpt: null,
  ticketUrl: null,
  ticketSale: null,
  prices: [],
  facebookUrl: null,
};

const events = (page: ReturnType<typeof eventsPageJsonLd>) =>
  page['@graph'].filter((node) => node['@type'] === 'Event');

describe('eventsPageJsonLd', () => {
  it('takes the description and picture of an event without its own from its newest post', () => {
    const post = { slug: 'varkonsert', excerpt: 'Velkommen!', image: '/images/konsert.jpg' };
    expect(events(eventsPageJsonLd([{ ...event, newestPost: post }]))[0]).toMatchObject({
      name: 'Vårkonsert',
      description: 'Velkommen!',
      image: 'https://lillestromshowkor.no/images/konsert.jpg',
      url: 'https://lillestromshowkor.no/arrangementer/2027-03-14-varkonsert',
      startDate: '2027-03-14T18:00:00+01:00',
      endDate: '2027-03-14T19:30:00+01:00',
      location: {
        name: 'Kulturhuset',
        address: { streetAddress: 'Eksempelgata 1', postalCode: '2000', addressLocality: 'Lillestrøm' },
      },
    });
  });

  it('links an event without a post to its own page, with the share picture', () => {
    const [node] = events(eventsPageJsonLd([{ ...event, newestPost: null }]));
    expect(node).toMatchObject({
      url: 'https://lillestromshowkor.no/arrangementer/2027-03-14-varkonsert',
      image: 'https://lillestromshowkor.no/images/logo/share.png',
    });
    expect(node).not.toHaveProperty('description');
  });

  it('includes the choir, which the events refer to as organizer', () => {
    const page = eventsPageJsonLd([{ ...event, newestPost: null }]);
    expect(page['@graph'][0]).toMatchObject({ '@type': 'MusicGroup' });
    expect(events(page)).toHaveLength(1);
  });

  it('gives only the date when the time is not set', () => {
    const [node] = events(eventsPageJsonLd([{ ...event, end: null, timeUnknown: true, newestPost: null }]));
    expect(node).toMatchObject({ startDate: '2027-03-14' });
    expect(node).not.toHaveProperty('endDate');
  });

  it('gives only the end date when the time is not set', () => {
    const [node] = events(eventsPageJsonLd([{ ...event, timeUnknown: true, newestPost: null }]));
    expect(node).toMatchObject({ startDate: '2027-03-14', endDate: '2027-03-14' });
  });
});

describe('eventPageJsonLd', () => {
  const details = {
    ...event,
    image: '/images/events/varkonsert/plakat.jpg',
    excerpt: 'Vårens store konsert.',
    ticketUrl: 'https://www.hoopla.no/varkonsert',
  };

  it('prefers the description and picture of the event to those of its newest post', () => {
    const post = { slug: 'varkonsert', excerpt: 'Velkommen!', image: '/images/konsert.jpg' };
    const [node] = events(eventPageJsonLd(details, post));
    expect(node).toMatchObject({
      description: 'Vårens store konsert.',
      image: 'https://lillestromshowkor.no/images/events/varkonsert/plakat.jpg',
      url: 'https://lillestromshowkor.no/arrangementer/2027-03-14-varkonsert',
    });
  });

  it('links to where tickets are sold, and leaves the offer out without a ticket link', () => {
    expect(events(eventPageJsonLd(details, null))[0]).toMatchObject({
      offers: { '@type': 'Offer', url: 'https://www.hoopla.no/varkonsert' },
    });
    expect(events(eventPageJsonLd(event, null))[0]).not.toHaveProperty('offers');
  });

  it('says when tickets are sold only at the door, and gives no offer when none are sold', () => {
    expect(events(eventPageJsonLd({ ...event, ticketSale: 'venue' }, null))[0]).toMatchObject({
      offers: { '@type': 'Offer', availability: 'https://schema.org/InStoreOnly' },
    });
    expect(events(eventPageJsonLd({ ...details, ticketSale: 'venue' }, null))[0]).toHaveProperty('offers', {
      '@type': 'Offer',
      url: 'https://www.hoopla.no/varkonsert',
    });
    expect(events(eventPageJsonLd({ ...event, ticketSale: 'notSold' }, null))[0]).not.toHaveProperty('offers');
  });

  it('gives an offer for each price, in Norwegian kroner', () => {
    const prices = [
      { group: 'Voksne', amount: 250 },
      { group: null, amount: 100 },
    ];
    expect(events(eventPageJsonLd({ ...details, prices }, null))[0]).toHaveProperty('offers', [
      { '@type': 'Offer', url: 'https://www.hoopla.no/varkonsert', name: 'Voksne', price: 250, priceCurrency: 'NOK' },
      { '@type': 'Offer', url: 'https://www.hoopla.no/varkonsert', price: 100, priceCurrency: 'NOK' },
    ]);
    expect(
      events(eventPageJsonLd({ ...event, ticketSale: 'venue', prices: [{ group: null, amount: 200 }] }, null))[0],
    ).toHaveProperty('offers', [
      { '@type': 'Offer', availability: 'https://schema.org/InStoreOnly', price: 200, priceCurrency: 'NOK' },
    ]);
  });

  it('marks a sold out event, and one that needs no ticket as free', () => {
    expect(events(eventPageJsonLd({ ...details, ticketSale: 'soldOut' }, null))[0]).toHaveProperty('offers', {
      '@type': 'Offer',
      url: 'https://www.hoopla.no/varkonsert',
      availability: 'https://schema.org/SoldOut',
    });
    const free = events(eventPageJsonLd({ ...event, ticketSale: 'free' }, null))[0];
    expect(free).toHaveProperty('isAccessibleForFree', true);
    expect(free).not.toHaveProperty('offers');
  });
});

describe('postJsonLd', () => {
  it("links a post's events to their own pages", () => {
    const post = {
      slug: 'varkonsert',
      title: 'Vårkonsert',
      date: '2027-02-01',
      image: '/images/konsert.jpg',
      imageSize: null,
      headerImage: null,
      imageAlt: null,
      excerpt: 'Velkommen!',
      events: [event],
      expires: null,
    };
    const [node] = postJsonLd(post)['@graph'].filter((node) => node['@type'] === 'Event');
    expect(node).toMatchObject({ url: 'https://lillestromshowkor.no/arrangementer/2027-03-14-varkonsert' });
  });
});
