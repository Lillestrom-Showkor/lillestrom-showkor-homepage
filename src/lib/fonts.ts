import localFont from 'next/font/local';

/**
 * Brand heading font, Dela Gothic One (SIL Open Font License, see src/fonts/OFL.txt), served from this site.
 * The file is Google Fonts' Latin subset, which covers Norwegian. Loading the font through next/font/google
 * instead puts an @font-face rule for each of its 123 subsets, mostly Japanese, in the CSS every page waits for.
 */
export const headingFont = localFont({
  src: '../fonts/DelaGothicOne-Regular-latin.woff2',
  weight: '400',
  style: 'normal',
  display: 'swap',
  variable: '--font-heading',
});

/**
 * Brand body font, Cabinet Grotesk (variable, weights 100–900), loaded from Fontshare.
 * Its licence (ITF Free Font License) forbids sharing the font files through a public repository,
 * which this is, so the files can't be committed and self-hosted. The family name is 'Cabinet Grotesk'.
 */
export const BODY_FONT_STYLESHEET = 'https://api.fontshare.com/v2/css?f%5B%5D=cabinet-grotesk%401&display=swap';
export const BODY_FONT_ORIGINS = ['https://api.fontshare.com', 'https://cdn.fontshare.com'];
