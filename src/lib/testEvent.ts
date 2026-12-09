import type EventType from 'src/types/event';
import type { Show } from 'src/types/event';

type TestEventFields = Partial<Omit<EventType, 'shows'>> &
  Partial<Pick<Show, 'start' | 'end' | 'timeUnknown'>> & { shows?: (Partial<Show> & Pick<Show, 'start'>)[] };

/**
 * An event for tests. It has one show, from `start`, `end` and `timeUnknown`, unless `shows` lists them. Each show
 * has the event's place and tickets unless it sets its own.
 */
export function testEvent(
  slug: string,
  { start = '2026-12-01T18:00', end = null, timeUnknown = false, shows, ...fields }: TestEventFields = {},
): EventType {
  const event = {
    slug,
    name: 'Julekonsert',
    location: 'Lillestrøm Torv',
    address: null,
    postalCode: null,
    city: null,
    image: null,
    imageAlt: null,
    description: null,
    excerpt: null,
    ticketUrl: null,
    ticketSale: null,
    prices: [],
    facebookUrl: null,
    supporters: [],
    ...fields,
  };
  return {
    ...event,
    shows: (shows ?? [{ start, end, timeUnknown }]).map((show) => ({
      end: null,
      timeUnknown: false,
      location: event.location,
      address: event.address,
      postalCode: event.postalCode,
      city: event.city,
      ticketUrl: event.ticketUrl,
      ticketSale: event.ticketSale,
      ownPlace: false,
      ownTickets: false,
      ...show,
    })),
  };
}
