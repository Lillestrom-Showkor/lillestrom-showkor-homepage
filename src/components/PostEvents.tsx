import EventCard, { type EventCardShow } from 'src/components/EventCard';

import style from 'src/styles/components/PostEvents.module.scss';

/** What a card shows of an event. Nothing that changes when the event is over, as the post isn't built again then. */
export type PostEventShow = EventCardShow;

/** The shows of one event that a post links to, and the event's place among all runs, for its colour. */
export type PostEventRun = { index: number; shows: PostEventShow[] };

/** A small card for each event a post links to, with its name, time and place, linking to the event's page. */
const PostEvents = ({ runs }: { runs: PostEventRun[] }) => {
  if (runs.length === 0) return null;
  return (
    <aside aria-label={runs.length > 1 ? 'Arrangementer' : 'Arrangement'} className={style.postEvents}>
      <ul>
        {runs.map(({ index, shows }) => (
          <li key={shows[0].slug}>
            <EventCard index={index} shows={shows} size="small" nameAs="p" />
          </li>
        ))}
      </ul>
    </aside>
  );
};

export default PostEvents;
