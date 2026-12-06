'use client';

import { useSyncExternalStore } from 'react';

import { copyrightYear } from 'src/lib/year';

const BUILD_YEAR = Number(process.env.BUILD_YEAR);

// The year doesn't need to change while the page is open, so there is nothing to subscribe to.
const subscribe = () => () => {};

/**
 * The year for the footer's copyright. The prerendered page has the year the site was built, which React also
 * uses while it hydrates, so the server and the browser agree. After that the browser shows the current year, in
 * case the site hasn't been built since New Year.
 */
export default function CopyrightYear() {
  const year = useSyncExternalStore(
    subscribe,
    () => copyrightYear(BUILD_YEAR, new Date()),
    () => BUILD_YEAR,
  );
  return <>{year}</>;
}
