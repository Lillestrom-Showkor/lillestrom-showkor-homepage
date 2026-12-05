import React from 'react';
import { Html, Head, Main, NextScript } from 'next/document';

import info from 'data/info.json';

export default function Document() {
  return (
    <Html lang={info.language}>
      <Head />
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
