import React from 'react';
import { AppProps } from 'next/app';
import cn from 'classnames';

import 'src/styles/main.scss';
import ThemeMeta from 'src/components/ThemeMeta';
import { headingFont } from 'src/lib/fonts';

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <div className={cn('fontwrapper', headingFont.variable)}>
      <ThemeMeta />
      <Component {...pageProps} />
    </div>
  );
}
