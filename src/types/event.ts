export const ticketSales = ['venue', 'free', 'soldOut', 'notSold'] as const;

export type TicketSale = (typeof ticketSales)[number];

/** A ticket price in whole Norwegian kroner, 0 for free, for `group`, like «Barn under 16», or for everyone. */
export type TicketPrice = { group: string | null; amount: number };

/** Where an event or a show is. */
export type Place = {
  location: string;
  /** The street and number only, like `Eksempelgata 1`. */
  address: string | null;
  /** Four digits, like `1473`. */
  postalCode: string | null;
  city: string | null;
};

/** How tickets are sold for an event or a show. */
export type Tickets = {
  /** Where to buy tickets online. */
  ticketUrl: string | null;
  /**
   * More about tickets: `venue` when they can be bought at the door, with or without `ticketUrl`; `free` when no
   * ticket is needed; `soldOut` when they're all sold, which hides the link to `ticketUrl`; `notSold` when
   * tickets aren't sold at all, as for a closed event. Null when nothing more is said.
   */
  ticketSale: TicketSale | null;
};

/** Someone who supports an event, like a funder giving a grant or a sponsor, credited on the event's page. */
export type Supporter = {
  name: string;
  /** Their logo, like `/images/events/<slug>/logo.svg`. Without one the name is shown as text. */
  logo: string | null;
  /** Their website. */
  url: string | null;
};

/**
 * One show of an event, with the event's place and tickets filled in where the show doesn't set its own. Times are
 * local time in the `timeZone` of data/info.json, `YYYY-MM-DDTHH:mm`.
 */
export type Show = Place &
  Tickets & {
    /** When `timeUnknown`, only the date counts: the time is whatever was picked in the CMS. */
    start: string;
    /** When `timeUnknown`, only the date counts, as with `start`. */
    end: string | null;
    /** The date is set but the time isn't yet. */
    timeUnknown: boolean;
    /** The show has a place of its own, not the event's. */
    ownPlace: boolean;
    /** The show has its own ticket link or ticket sale, not the event's. */
    ownTickets: boolean;
  };

/**
 * A concert, open rehearsal or other activity, from `data/events/<slug>.yml`, with one or more shows. Posts link
 * to events by slug. The place and tickets are the event's, used by every show that doesn't set its own.
 */
type EventType = Place &
  Tickets & {
    slug: string;
    name: string;
    /** At least one, earliest first. */
    shows: Show[];
    /** A picture for the event page, like `/images/events/<slug>/poster.jpg`. */
    image: string | null;
    /** Describes `image` for those who can't see it. */
    imageAlt: string | null;
    /** What the event is about, in Markdown, for the event page. */
    description: string | null;
    /** The text of the first paragraph of `description`, for link previews and search engines. */
    excerpt: string | null;
    /** In the order they were entered, for every show. Empty when no price is given. */
    prices: TicketPrice[];
    /** The event on Facebook. */
    facebookUrl: string | null;
    /** Those who support the event, in the order they were entered. Empty when there are none. */
    supporters: Supporter[];
  };

/**
 * An event as one of its shows: the event's name, description and prices with the show's time, place and tickets.
 * Search engines get one of these for each show.
 */
export type EventShow = Omit<EventType, 'shows'> & Show;

export default EventType;
