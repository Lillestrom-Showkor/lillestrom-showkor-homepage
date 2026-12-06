import info from 'data/info.json';
import type EventType from 'src/interfaces/event';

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
