import EventCard, { type EventCardShow } from 'src/components/EventCard';
import type EventType from 'src/types/event';

import style from 'src/styles/components/PostEvents.module.scss';

/**
 * What a card shows of an event a post links to: all its shows, as the post isn't built again when one is over,
 * and its place among all events, for its colour.
 */
export type PostEventCard = { index: number; event: Pick<EventType, 'slug' | 'name'> & { shows: EventCardShow[] } };

/** A small card for each event a post links to, with its name, times and place, linking to the event's page. */
const PostEvents = ({ events }: { events: PostEventCard[] }) => {
  if (events.length === 0) return null;
  return (
    <aside aria-label={events.length > 1 ? 'Arrangementer' : 'Arrangement'} className={style.postEvents}>
      <ul>
        {events.map(({ index, event }) => (
          <li key={event.slug}>
            <EventCard index={index} event={event} shows={event.shows} size="small" nameAs="p" />
          </li>
        ))}
      </ul>
    </aside>
  );
};

export default PostEvents;
