import { parseISO } from 'date-fns/parseISO';
import { format } from 'date-fns/format';
import { nb } from 'date-fns/locale/nb';

export function formatDate(dateString: string): string {
  const date = parseISO(dateString);
  return format(date, 'dd.MM.yyyy');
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
