import type { ReactNode } from 'react';
import cn from 'classnames';

import Header from 'src/components/Header';
import SkipLink, { MAIN_ID } from 'src/components/SkipLink';
import Footer from 'src/components/Footer';

import style from 'src/styles/components/Layout.module.scss';

type Props = {
  children: ReactNode;
  /** Styles the page's content. It goes on <main>, so it doesn't reach the header and footer. */
  className?: string;
  /** The id the skip link jumps to, when the page's content starts further down than <main>. */
  skipTo?: string;
  /**
   * Lets the content fill the window's width, as the main page's cover photo and coloured sections do. Without it,
   * the content is kept in a column no wider than `$maxWidth`.
   */
  fullWidth?: boolean;
};

/** Every page's frame: the skip link, header, the page's content and the footer. */
const Layout = ({ children, className, skipTo, fullWidth = false }: Props) => {
  return (
    <section className={cn(style.layout, fullWidth && style.fullWidth)}>
      <SkipLink target={skipTo} />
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
