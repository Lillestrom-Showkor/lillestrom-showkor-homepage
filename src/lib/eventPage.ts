import type EventType from 'src/types/event';
import type { Place, Show, TicketPrice, Tickets } from 'src/types/event';
import { formatPlace } from './eventPlace';
import { eventShows, placeOf, samePlace, showOver } from './events';
import { sharedTicketLink, ticketInfo, ticketLink } from './tickets';

/** One show on its event's page, with only what differs from what the page says for the whole event. */
export type ShowLine = {
  show: Show;
  /** The show is over. */
  over: boolean;
  /**
   * The show is marked as over, set apart from the event's other shows: only while some of them are still to come.
   * Once every show is over, as with a single show, none is: «Arrangementet er over» says it for the whole event.
   */
  markedOver: boolean;
  /** Only the date is worth giving: the show is over, while others are still to come. */
  brief: boolean;
  /** The show's place, where it isn't the one given for the event. */
  place: string | null;
  /** About the show's tickets, where they're sold another way than said for the event, like «Utsolgt». */
  ticketInfo: string | null;
  /** Where to buy tickets for the show, when the shows sell tickets in different places. */
  ticketUrl: string | null;
};

/** What an event's page says about its shows, place and tickets at a given time. */
export type EventPageShows = {
  lines: ShowLine[];
  /** Every show is over. */
  over: boolean;
  /** The place given once for the event, or null when the shows are at different places and each gives its own. */
  place: string | null;
  /** What is said about tickets for the event, a line each. Empty when there is nothing to say or it is over. */
  tickets: string[];
  /** The event's button to buy tickets: only when every show that isn't sold out sells them in the same place. */
  buyUrl: string | null;
  /** The prices, or none when no tickets are left. */
  prices: TicketPrice[];
};

const sameTickets = (a: Tickets, b: Tickets) => a.ticketUrl === b.ticketUrl && a.ticketSale === b.ticketSale;

/** Said under «Billetter» when the shows sell tickets in different places, so each has its own link. */
export const LINKS_PER_SHOW = 'Kjøp billetter med lenkene over';

/**
 * What the page of `event` says at `now`. The place is said once when every show is at the same, else on each
 * show's line. The tickets are said once, and on a show's line only where the show differs: those said once are
 * what every show has in common, else the event's own. Only the shows still to
 * come count, unless all are over. Tickets aren't mentioned once the event is over, and a show that is over while
 * others are still to come is given only by its date.
 *
 * When the shows still to come sell tickets in different places, a single button would be wrong for some of them:
 * each show then has its own link instead, and the event says so.
 */
export function eventPageShows(event: EventType, now: Date): EventPageShows {
  const shows = eventShows(event);
  const upcoming = shows.filter((show) => showOver(show) > now);
  const over = upcoming.length === 0;
  const counted = over ? shows : upcoming;

  // Said once only when every show counted is at the same place: else each show gives its own, so no show seems to
  // be at a place said for the event.
  const place: Place | null = samePlace(counted) ? placeOf(counted[0]) : null;

  const common: Tickets | null = over
    ? null
    : upcoming.every((show) => sameTickets(show, upcoming[0]))
      ? upcoming[0]
      : event;
  const commonShown = common !== null && upcoming.some((show) => sameTickets(show, common));
  const buyUrl = sharedTicketLink(upcoming);
  const linksPerShow = buyUrl === null && upcoming.some((show) => ticketLink(show) !== null);

  const lines = shows.map((show): ShowLine => {
    const showIsOver = showOver(show) <= now;
    const brief = showIsOver && !over;
    const ownPlace = !brief && (place === null || !samePlace([show, place]));
    const ownTickets = !showIsOver && common !== null && !sameTickets(show, common);
    return {
      show,
      over: showIsOver,
      markedOver: brief,
      brief,
      place: ownPlace ? formatPlace(show) : null,
      ticketInfo: ownTickets && show.ticketSale !== common.ticketSale ? ticketInfo(show) : null,
      ticketUrl: linksPerShow && !showIsOver ? ticketLink(show) : null,
    };
  });

  return {
    lines,
    over,
    place: place !== null ? formatPlace(place) : null,
    tickets: [commonShown ? ticketInfo(common) : null, linksPerShow ? LINKS_PER_SHOW : null].filter(
      (line) => line !== null,
    ),
    buyUrl,
    prices: upcoming.some((show) => show.prices.length > 0 && show.ticketSale !== 'soldOut') ? event.prices : [],
  };
}
