import Link from 'next/link';
import cn from 'classnames';

import EventArt from 'src/components/EventArt';
import type EventType from 'src/types/event';
import { eventDateTime, formatEventTime } from 'src/lib/date';
import { formatPlace } from 'src/lib/eventPlace';
import { eventPath } from 'src/lib/structuredData';

import style from 'src/styles/components/EventCard.module.scss';

/** What a card shows of one show of an event. */
export type EventCardShow = Pick<
  EventType,
  'slug' | 'name' | 'start' | 'end' | 'timeUnknown' | 'location' | 'address' | 'postalCode' | 'city'
>;

type Props = {
  /** The event's place among all runs of shows, for its colour (see EventArt). */
  index: number;
  /** The shows of the event, soonest first. The first one gives the name and the place. */
  shows: EventCardShow[];
  /** Small under a post's header image, large where the events are the page's content. */
  size: 'small' | 'large';
  /** The element for the name: a heading where the cards are a section's content, else a paragraph. */
  nameAs: 'h3' | 'p';
  /** A line about tickets, or null for none. */
  tickets?: string | null;
};

/**
 * A card for an event, with its flower, name, time and place. The whole card links to the event's page, and each
 * show of a run links to its own.
 */
const EventCard = ({ index, shows, size, nameAs: Name, tickets = null }: Props) => {
  const [first] = shows;
  return (
    <div className={cn(style.card, style[size])}>
      <EventArt index={index} className={style.art} />
      <div>
        <Name className={style.name}>
          <Link href={eventPath(first)} className={style.cardLink}>
            {first.name}
          </Link>
        </Name>
        {shows.length === 1 ? (
          <p className={style.when}>
            <time dateTime={eventDateTime(first)}>{formatEventTime(first.start, first.end, first.timeUnknown)}</time>
          </p>
        ) : (
          <ul className={style.shows} aria-label={'Forestillinger'}>
            {shows.map((show) => (
              <li key={show.slug} className={style.when}>
                <Link href={eventPath(show)} className={style.showLink}>
                  <time dateTime={eventDateTime(show)}>{formatEventTime(show.start, show.end, show.timeUnknown)}</time>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className={style.where}>{formatPlace(first)}</p>
        {tickets !== null && <p className={style.tickets}>{tickets}</p>}
      </div>
    </div>
  );
};

export default EventCard;
