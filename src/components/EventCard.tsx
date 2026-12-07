import Link from 'next/link';
import cn from 'classnames';

import EventArt from 'src/components/EventArt';
import type EventType from 'src/types/event';
import type { Show } from 'src/types/event';
import { eventDateTime, formatEventTime, formatShowsSummary } from 'src/lib/date';
import { formatPlaces } from 'src/lib/eventPlace';
import { eventPath } from 'src/lib/structuredData';

import style from 'src/styles/components/EventCard.module.scss';

/** What a card shows of one show of an event. */
export type EventCardShow = Pick<
  Show,
  'start' | 'end' | 'timeUnknown' | 'location' | 'address' | 'postalCode' | 'city'
>;

type Props = {
  /** The event's place among all events, for its colour (see EventArt). */
  index: number;
  event: Pick<EventType, 'slug' | 'name'>;
  /** The shows to sum up, earliest first: on the events page only the upcoming ones. */
  shows: EventCardShow[];
  /** Small under a post's header image, large where the events are the page's content. */
  size: 'small' | 'large';
  /** The element for the name: a heading where the cards are a section's content, else a paragraph. */
  nameAs: 'h3' | 'p';
  /** A line about tickets, or null for none. */
  tickets?: string | null;
};

/**
 * A card for an event, with its flower, name, when its shows are and where. Several shows are summed up on one
 * line, like «3 forestillinger fra 5. desember 2026 til 16. januar 2027», and the event's page lists them. The whole
 * card links to the event's page.
 */
const EventCard = ({ index, event, shows, size, nameAs: Name, tickets = null }: Props) => {
  const [first] = shows;
  return (
    <div className={cn(style.card, style[size])}>
      <EventArt index={index} className={style.art} />
      <div>
        <Name className={style.name}>
          <Link href={eventPath(event)} className={style.cardLink}>
            {event.name}
          </Link>
        </Name>
        <p className={style.when}>
          {shows.length === 1 ? (
            <time dateTime={eventDateTime(first)}>{formatEventTime(first.start, first.end, first.timeUnknown)}</time>
          ) : (
            formatShowsSummary(shows)
          )}
        </p>
        <p className={style.where}>{formatPlaces(shows)}</p>
        {tickets !== null && <p className={style.tickets}>{tickets}</p>}
      </div>
    </div>
  );
};

export default EventCard;
