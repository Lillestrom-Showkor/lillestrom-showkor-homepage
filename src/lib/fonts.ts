import { Dela_Gothic_One } from 'next/font/google';

/** Brand heading font. Open-licensed, so next/font downloads it at build time and serves it from this site. */
export const headingFont = Dela_Gothic_One({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-heading',
});

/**
 * Brand body font, Cabinet Grotesk (variable, weights 100–900), loaded from Fontshare.
 * Its licence (ITF Free Font License) forbids sharing the font files through a public repository,
 * which this is, so the files can't be committed and self-hosted. The family name is 'Cabinet Grotesk'.
 */
export const BODY_FONT_STYLESHEET = 'https://api.fontshare.com/v2/css?f%5B%5D=cabinet-grotesk%401&display=swap';
export const BODY_FONT_ORIGINS = ['https://api.fontshare.com', 'https://cdn.fontshare.com'];
