import type { Metadata, Viewport } from 'next';
import cn from 'classnames';
import { Roboto_Condensed as GoogleFont } from 'next/font/google';

import info from 'data/info.json';

import 'src/styles/main.scss';

const font = GoogleFont({ subsets: ['latin'] });

// Only used by not-found.tsx and sitemap.ts; the rest of the site lives in src/pages.
// Mirrors the tags in src/components/ThemeMeta.tsx, which can't be used here (next/head).
export const metadata: Metadata = {
  title: info.name,
  description: info.description,
  icons: {
    icon: [
      { url: '/favicon/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    shortcut: '/favicon/favicon.ico',
    apple: { url: '/favicon/apple-touch-icon.png', sizes: '180x180' },
    other: { rel: 'mask-icon', url: '/favicon/safari-pinned-tab.svg', color: '#ffffff' },
  },
  manifest: '/favicon/site.webmanifest',
  other: {
    'msapplication-TileColor': '#ffffff',
    'msapplication-config': '/favicon/browserconfig.xml',
  },
};

export const viewport: Viewport = {
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nb">
      <body>
        <div className={cn('fontwrapper', font.className)}>{children}</div>
      </body>
    </html>
  );
}
