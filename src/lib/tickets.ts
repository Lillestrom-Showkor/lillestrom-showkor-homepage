import type EventType from 'src/interfaces/event';
import type { TicketPrice } from 'src/interfaces/event';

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
