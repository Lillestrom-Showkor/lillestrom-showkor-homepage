import React from 'react';
import Link from 'next/link';

import EventArt from 'src/components/EventArt';
import type EventType from 'src/interfaces/event';
import { formatEventTime } from 'src/lib/date';
import { formatPlace } from 'src/lib/eventPlace';
import { eventPath } from 'src/lib/structuredData';

import style from 'src/styles/components/PostEvents.module.scss';

/** What a card shows of an event. Nothing that changes when the event is over, as the post isn't built again then. */
export type PostEventShow = Pick<
  EventType,
  'slug' | 'name' | 'start' | 'end' | 'timeUnknown' | 'location' | 'address' | 'postalCode' | 'city'
>;

/** The shows of one event that a post links to, and the event's place among all runs, for its colour. */
export type PostEventRun = { index: number; shows: PostEventShow[] };

/** The `dateTime` of an event's start: only the date when the time isn't set. */
function timeAttribute(event: Pick<EventType, 'start' | 'timeUnknown'>): string {
  return event.timeUnknown ? event.start.slice(0, 10) : event.start;
}

/** A small card for each event a post links to, with its name, time and place, linking to the event's page. */
const PostEvents = ({ runs }: { runs: PostEventRun[] }) => {
  if (runs.length === 0) return null;
  return (
    <aside aria-label={runs.length > 1 ? 'Arrangementer' : 'Arrangement'} className={style.postEvents}>
      <ul>
        {runs.map(({ index, shows }) => {
          const [first] = shows;
          return (
            <li key={first.slug} className={style.card}>
              <EventArt index={index} className={style.art} />
              <div>
                <p className={style.name}>
                  <Link href={eventPath(first)} className={style.cardLink}>
                    {first.name}
                  </Link>
                </p>
                {shows.length === 1 ? (
                  <p className={style.when}>
                    <time dateTime={timeAttribute(first)}>
                      {formatEventTime(first.start, first.end, first.timeUnknown)}
                    </time>
                  </p>
                ) : (
                  <ul className={style.shows} aria-label={'Forestillinger'}>
                    {shows.map((show) => (
                      <li key={show.slug} className={style.when}>
                        <Link href={eventPath(show)} className={style.showLink}>
                          <time dateTime={timeAttribute(show)}>
                            {formatEventTime(show.start, show.end, show.timeUnknown)}
                          </time>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <p className={style.where}>{formatPlace(first)}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
};

export default PostEvents;
