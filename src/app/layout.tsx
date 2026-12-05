import type { Metadata, Viewport } from 'next';
import cn from 'classnames';
import info from 'data/info.json';
import { BODY_FONT_ORIGINS, BODY_FONT_STYLESHEET, headingFont } from 'src/lib/fonts';

import 'src/styles/main.scss';

// Only used by not-found.tsx and sitemap.ts; the rest of the site lives in src/pages.
// Mirrors the tags in src/components/ThemeMeta.tsx, which can't be used here (next/head).
export const metadata: Metadata = {
  title: info.name,
  description: info.description,
  icons: {
    icon: [
      { url: '/favicon/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    shortcut: '/favicon/favicon.ico',
    apple: { url: '/favicon/apple-touch-icon.png', sizes: '180x180' },
  },
  manifest: '/favicon/site.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#d8efff',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={info.language}>
      <head>
        {BODY_FONT_ORIGINS.map((origin) => (
          <link key={origin} rel="preconnect" href={origin} crossOrigin="anonymous" />
        ))}
        <link rel="stylesheet" href={BODY_FONT_STYLESHEET} />
      </head>
      <body>
        <div className={cn('fontwrapper', headingFont.variable)}>{children}</div>
      </body>
    </html>
  );
}
