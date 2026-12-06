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
};

export default EventType;
