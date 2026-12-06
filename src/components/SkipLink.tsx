import React from 'react';

/** The id of each layout's <main>, which the skip link jumps to unless the page names another target. */
export const MAIN_ID = 'main';

/**
 * Lets keyboard users jump past the logo and menu to the page's content. Hidden until it has focus
 * (see .skip-link in main.scss), so it's the first thing Tab reaches.
 */
const SkipLink = ({ target = MAIN_ID }: { target?: string }) => (
  <a className="skip-link" href={`#${target}`}>
    Hopp til innholdet
  </a>
);

export default SkipLink;
