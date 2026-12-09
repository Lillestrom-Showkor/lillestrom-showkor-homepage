import { parseISO } from 'date-fns/parseISO';
import { format } from 'date-fns/format';
import { nb } from 'date-fns/locale/nb';

export function formatDate(dateString: string): string {
  const date = parseISO(dateString);
  return format(date, 'dd.MM.yyyy');
}

/** A post's date, written out in Norwegian like the events' dates: «6. desember 2026». */
export function formatPostDate(dateString: string): string {
  return format(parseISO(dateString), 'd. MMMM yyyy', { locale: nb });
}

/**
 * When an event happens, in Norwegian, from local `YYYY-MM-DDTHH:mm` times: «tirsdag 18. august 2026 kl. 18:30»,
 * with «–20:00» added for an end the same day, or the whole end date for an end on a later day. Without a time
 * yet, only the dates: «tirsdag 18. august 2026, klokkeslett kommer», or «fredag 12. juni 2027 – søndag 14. juni
 * 2027, klokkeslett kommer» for an end on a later day.
 */
export function formatEventTime(start: string, end: string | null, timeUnknown = false): string {
  const startDate = parseISO(start);
  if (timeUnknown) {
    const day = (date: Date) => format(date, 'EEEE d. MMMM yyyy', { locale: nb });
    const endsLater = end !== null && end.slice(0, 10) !== start.slice(0, 10);
    return `${day(startDate)}${endsLater ? ` – ${day(parseISO(end))}` : ''}, klokkeslett kommer`;
  }
  const text = format(startDate, "EEEE d. MMMM yyyy 'kl.' HH:mm", { locale: nb });
  if (end === null) return text;
  const endDate = parseISO(end);
  if (start.slice(0, 10) === end.slice(0, 10)) return `${text}–${format(endDate, 'HH:mm')}`;
  return `${text} – ${format(endDate, "EEEE d. MMMM yyyy 'kl.' HH:mm", { locale: nb })}`;
}

/**
 * The `dateTime` of an event's `<time>`: its start, `YYYY-MM-DDTHH:mm`, or only the date when the time isn't set
 * yet, so search engines and screen readers aren't told a time that is only a placeholder.
 */
export function eventDateTime(event: { start: string; timeUnknown: boolean }): string {
  return event.timeUnknown ? event.start.slice(0, 10) : event.start;
}

/**
 * When several shows are, on one line, for the events list and the main page. One show is given as by
 * `formatEventTime`. Shows the same day, all with a time, are «lørdag 12. desember 2026 kl. 15:00 og 19:00».
 * Otherwise the number of shows and the first and last day: «3 forestillinger fra 5. desember 2026 til 16. januar
 * 2027», shortened to «fra 5. til 12. desember 2026» within a month.
 */
export function formatShowsSummary(shows: { start: string; end: string | null; timeUnknown: boolean }[]): string {
  if (shows.length === 1) return formatEventTime(shows[0].start, shows[0].end, shows[0].timeUnknown);
  const first = shows[0].start;
  const last = shows[shows.length - 1].start;
  const day = (time: string, pattern: string) => format(parseISO(time), pattern, { locale: nb });
  if (first.slice(0, 10) === last.slice(0, 10) && shows.every((show) => !show.timeUnknown)) {
    const times = new Intl.ListFormat('nb', { type: 'conjunction' }).format(shows.map((show) => show.start.slice(11)));
    return `${day(first, 'EEEE d. MMMM yyyy')} kl. ${times}`;
  }
  const from =
    first.slice(0, 7) === last.slice(0, 7)
      ? day(first, 'd.')
      : first.slice(0, 4) === last.slice(0, 4)
        ? day(first, 'd. MMMM')
        : day(first, 'd. MMMM yyyy');
  return `${shows.length} forestillinger fra ${from} til ${day(last, 'd. MMMM yyyy')}`;
}
