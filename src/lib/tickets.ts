import type EventType from 'src/types/event';
import type { TicketPrice } from 'src/types/event';

type Tickets = Pick<EventType, 'ticketUrl' | 'ticketSale'>;

/** Where the event page's button sends people to buy tickets: `ticketUrl`, unless the event is sold out. */
export function ticketLink(event: Tickets): string | null {
  return event.ticketSale === 'soldOut' ? null : event.ticketUrl;
}

/** A price as the event page shows it: «250 kr», «Voksne 250 kr», «Barn under 16 gratis» or «Gratis». */
export function formatPrice({ group, amount }: TicketPrice): string {
  const price = amount === 0 ? 'gratis' : `${amount.toLocaleString('nb-NO')} kr`;
  if (group !== null) return `${group} ${price}`;
  return price.charAt(0).toUpperCase() + price.slice(1);
}

/**
 * The prices on one line for the events list: «Gratis» when every price is 0, «100 kr» when they're all the same,
 * or the range from the lowest to the highest, like «0–100 kr». Null when no price is given.
 */
export function priceSummary(prices: TicketPrice[]): string | null {
  if (prices.length === 0) return null;
  const amounts = prices.map((price) => price.amount);
  const lowest = Math.min(...amounts);
  const highest = Math.max(...amounts);
  if (highest === 0) return 'Gratis';
  const kroner = (amount: number) => amount.toLocaleString('nb-NO');
  return lowest === highest ? `${kroner(highest)} kr` : `${kroner(lowest)}–${kroner(highest)} kr`;
}

/**
 * Prices and tickets on one line for an upcoming event on the events list, like «100 kr · Kjøpes på stedet» or
 * «Utsolgt». Null when there is nothing to say, or tickets aren't sold, as for a closed event: the list then
 * says nothing rather than turning people away.
 */
export function ticketSummary(event: Tickets & Pick<EventType, 'prices'>): string | null {
  switch (event.ticketSale) {
    case 'soldOut':
      return 'Utsolgt';
    case 'notSold':
      return null;
    default: {
      const sale = ticketInfo(event) ?? (event.ticketUrl !== null ? 'Kjøpes på nett' : null);
      const parts = [priceSummary(event.prices), sale].filter((part) => part !== null);
      return parts.length > 0 ? parts.join(' · ') : null;
    }
  }
}

/**
 * What an event's page says about tickets beside the button to buy them online, or null when there is nothing to
 * add: when only `ticketUrl` is set, the button says it all.
 */
export function ticketInfo(event: Tickets): string | null {
  switch (event.ticketSale) {
    case 'venue':
      return event.ticketUrl !== null ? 'Kjøpes på nett eller på stedet' : 'Kjøpes på stedet';
    case 'free':
      return 'Ingen billett nødvendig';
    case 'soldOut':
      return 'Utsolgt';
    case 'notSold':
      return 'Selges ikke til dette arrangementet';
    default:
      return null;
  }
}

/** Shows with their tickets and the event's prices, as `eventShows` in src/lib/events.ts gives them. */
type ShowTickets = Tickets & Pick<EventType, 'prices'>;

/**
 * The ticket line for several shows of an event, as `ticketSummary` gives it for one: «Utsolgt» only when every
 * show is sold out, else about the first show that isn't.
 */
export function showsTicketSummary(shows: ShowTickets[]): string | null {
  const available = shows.find((show) => show.ticketSale !== 'soldOut');
  if (available === undefined) return shows.length > 0 ? 'Utsolgt' : null;
  return ticketSummary(available);
}

/**
 * Where to buy tickets for all of `shows` that aren't sold out, when it is the same place for all of them. Null when
 * they differ, so a single button wouldn't be right for every show, or when there is none.
 */
export function sharedTicketLink(shows: Tickets[]): string | null {
  const links = new Set(shows.filter((show) => show.ticketSale !== 'soldOut').map(ticketLink));
  return links.size === 1 ? [...links][0] : null;
}
