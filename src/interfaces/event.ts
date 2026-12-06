/**
 * A concert, open rehearsal or other activity, from `data/events/<slug>.yml`. Posts link to events by slug.
 * Times are local time in the `timeZone` of data/info.json, `YYYY-MM-DDTHH:mm`.
 */
type EventType = {
  slug: string;
  name: string;
  start: string;
  end: string | null;
  location: string;
  address: string | null;
  city: string | null;
};

export default EventType;
