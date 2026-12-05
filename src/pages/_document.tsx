import React from 'react';
import { Html, Head, Main, NextScript } from 'next/document';

import info from 'data/info.json';
import { BODY_FONT_ORIGINS, BODY_FONT_STYLESHEET } from 'src/lib/fonts';

export default function Document() {
  return (
    <Html lang={info.language}>
      <Head>
        {BODY_FONT_ORIGINS.map((origin) => (
          <link key={origin} rel="preconnect" href={origin} crossOrigin="anonymous" />
        ))}
        <link rel="stylesheet" href={BODY_FONT_STYLESHEET} />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
