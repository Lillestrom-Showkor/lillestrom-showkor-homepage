import { describe, expect, it } from 'vitest';

import type EventType from 'src/interfaces/event';
import { eventsPageJsonLd } from './structuredData';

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
};

const events = (page: ReturnType<typeof eventsPageJsonLd>) =>
  page['@graph'].filter((node) => node['@type'] === 'Event');

describe('eventsPageJsonLd', () => {
  it('takes the address, description and picture of an event from its newest post', () => {
    const post = { slug: 'varkonsert', excerpt: 'Velkommen!', image: '/images/konsert.jpg' };
    expect(events(eventsPageJsonLd([{ ...event, newestPost: post }]))[0]).toMatchObject({
      name: 'Vårkonsert',
      description: 'Velkommen!',
      image: 'https://lillestromshowkor.no/images/konsert.jpg',
      url: 'https://lillestromshowkor.no/posts/varkonsert',
      startDate: '2027-03-14T18:00:00+01:00',
      endDate: '2027-03-14T19:30:00+01:00',
      location: {
        name: 'Kulturhuset',
        address: { streetAddress: 'Eksempelgata 1', postalCode: '2000', addressLocality: 'Lillestrøm' },
      },
    });
  });

  it('links an event without a post to its place on the events page, with the share picture', () => {
    const [node] = events(eventsPageJsonLd([{ ...event, newestPost: null }]));
    expect(node).toMatchObject({
      url: 'https://lillestromshowkor.no/arrangementer#2027-03-14-varkonsert',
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
