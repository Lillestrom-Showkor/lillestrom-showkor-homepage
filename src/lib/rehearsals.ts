import info from 'src/lib/info';

export type Rehearsals = {
  /** The weekday, in Norwegian and lower case: «tirsdag». */
  weekday: string;
  /** `HH:mm`. */
  start: string;
  /** `HH:mm`. */
  end: string;
  location: string;
  city: string;
};

/**
 * When and where the choir rehearses each week, from `rehearsals` in data/settings.json, to go after «Vi øver»:
 * «tirsdager kl. 18:30–21:00 på Sagdalen skole i Lillestrøm».
 */
export function rehearsalTimeAndPlace({ weekday, start, end, location, city }: Rehearsals = info.rehearsals): string {
  // Every Norwegian weekday takes -er for «every Tuesday»: tirsdager, lørdager, søndager.
  return `${weekday}er kl. ${start}–${end} på ${location} i ${city}`;
}
