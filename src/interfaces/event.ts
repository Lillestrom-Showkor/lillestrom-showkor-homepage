export const ticketSales = ['venue', 'free', 'soldOut', 'notSold'] as const;

export type TicketSale = (typeof ticketSales)[number];

/** A ticket price in whole Norwegian kroner, 0 for free, for `group`, like «Barn under 16», or for everyone. */
export type TicketPrice = { group: string | null; amount: number };

/**
 * A concert, open rehearsal or other activity, from `data/events/<slug>.yml`. Posts link to events by slug.
 * Times are local time in the `timeZone` of data/info.json, `YYYY-MM-DDTHH:mm`.
 */
type EventType = {
  slug: string;
  name: string;
  /** When `timeUnknown`, only the date counts: the time is whatever was picked in the CMS. */
  start: string;
  /** When `timeUnknown`, only the date counts, as with `start`. */
  end: string | null;
  /** The date is set but the time isn't yet. */
  timeUnknown: boolean;
  location: string;
  /** The street and number only, like `Eksempelgata 1`. */
  address: string | null;
  /** Four digits, like `1473`. */
  postalCode: string | null;
  city: string | null;
  /** A picture for the event page, like `/images/events/<slug>/poster.jpg`. */
  image: string | null;
  /** Describes `image` for those who can't see it. */
  imageAlt: string | null;
  /** What the event is about, in Markdown, for the event page. */
  description: string | null;
  /** The text of the first paragraph of `description`, for link previews and search engines. */
  excerpt: string | null;
  /** Where to buy tickets online. */
  ticketUrl: string | null;
  /**
   * More about tickets: `venue` when they can be bought at the door, with or without `ticketUrl`; `free` when no
   * ticket is needed; `soldOut` when they're all sold, which hides the link to `ticketUrl`; `notSold` when
   * tickets aren't sold for the event at all, as for a closed event. Null when nothing more is said.
   */
  ticketSale: TicketSale | null;
  /** In the order they were entered. Empty when no price is given. */
  prices: TicketPrice[];
  /** The event on Facebook. */
  facebookUrl: string | null;
};

export default EventType;
