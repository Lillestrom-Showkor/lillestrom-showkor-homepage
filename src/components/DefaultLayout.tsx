import React from 'react';
import cn from 'classnames';

import Header from 'src/components/Header';
import SkipLink, { MAIN_ID } from 'src/components/SkipLink';
import Footer from 'src/components/footer';

import style from 'src/styles/components/DefaultLayout.module.scss';

type Props = {
  children: React.ReactNode;
  className?: string;
};

const Layout = ({ children, className }: Props) => {
  return (
    <section className={style.layout}>
      <SkipLink />
      <Header className={style.header} />
      {/* tabIndex -1 lets the skip link move focus here, not just scroll. */}
      <main id={MAIN_ID} tabIndex={-1} className={cn(className, style.main)}>
        {children}
      </main>
      <Footer className={style.footer} />
    </section>
  );
};

export default Layout;
