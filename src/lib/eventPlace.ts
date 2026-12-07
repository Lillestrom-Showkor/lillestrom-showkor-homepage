import info from 'data/info.json';
import type EventType from 'src/types/event';
import type { Place } from 'src/types/event';
import { samePlace } from './events';

/**
 * Where an event is, for people: «Skårer kirke, Løkenåsveien 35, 1473 Lørenskog». The postal code goes before
 * the city, as in a Norwegian address. Without a city or postal code the city is left out, as it is then
 * Lillestrøm; with only a postal code, Lillestrøm is written after it.
 */
export function formatPlace(event: Pick<EventType, 'location' | 'address' | 'postalCode' | 'city'>): string {
  const city = event.city ?? (event.postalCode !== null ? info.address.locality : null);
  const town = city !== null ? [event.postalCode, city].filter((part) => part !== null).join(' ') : null;
  return [event.location, event.address, town].filter((part) => part !== null).join(', ');
}

/** How many different places `formatPlaces` names before it says «Flere steder». */
export const MAX_PLACES_NAMED = 3;

/**
 * Where several shows are, on one line: the whole place when they're all at the same, else the names of the
 * places, like «Skårer kirke og Lillestrøm kultursenter», or «Flere steder» when there are more than
 * `MAX_PLACES_NAMED`.
 */
export function formatPlaces(shows: Place[]): string {
  if (samePlace(shows)) return formatPlace(shows[0]);
  const names = [...new Set(shows.map((show) => show.location))];
  if (names.length > MAX_PLACES_NAMED) return 'Flere steder';
  return new Intl.ListFormat('nb', { type: 'conjunction' }).format(names);
}
