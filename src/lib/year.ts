import info from 'data/info.json';

/** The year at `now` in the site's time zone (`timeZone` in data/info.json). */
export function yearInSiteTimeZone(now: Date): number {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: info.timeZone, year: 'numeric' }).format(now));
}

/**
 * The year to show in the footer's copyright: the current year, or the build year if the visitor's clock is
 * behind it.
 */
export function copyrightYear(buildYear: number, now: Date): number {
  return Math.max(buildYear, yearInSiteTimeZone(now));
}
