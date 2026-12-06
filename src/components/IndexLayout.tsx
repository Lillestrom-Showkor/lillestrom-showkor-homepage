import React from 'react';
import Image, { StaticImageData } from 'next/image';
import cn from 'classnames';

import Header from 'src/components/Header';
import SkipLink, { MAIN_ID } from 'src/components/SkipLink';
import Footer from 'src/components/footer';
import { coverSizes } from 'src/lib/imageSizes';

import style from 'src/styles/components/IndexLayout.module.scss';

type Props = {
  children: React.ReactNode;
  className?: string;
  /** The id the skip link jumps to, when the page's content starts further down than <main>. */
  skipTo?: string;
};

const IndexLayout = ({ children, className, skipTo }: Props) => {
  return (
    <section className={cn(className, style.layout)}>
      <SkipLink target={skipTo} />
      <Header className={style.header} />
      {/* tabIndex -1 lets the skip link move focus here, not just scroll. */}
      <main id={MAIN_ID} tabIndex={-1} className={style.main}>
        {children}
      </main>
      <Footer className={style.footer} />
    </section>
  );
};

/** The largest the section image's box gets, in rem. Keep in step with `.img` in IndexLayout.module.scss. */
const IMAGE_BOX_REM = 16;

type SectionProps = {
  /** Give one to let the skip link jump here (see IndexLayout's skipTo). */
  id?: string;
  children: React.ReactNode;
  className?: string;
  title: string | React.ReactNode;
  imageLeft?: boolean;
  imageSrc?: StaticImageData;
  imageAlt?: string;
};

export const IndexLayoutSection = ({
  id,
  children,
  className,
  title,
  imageSrc,
  imageAlt = '',
  imageLeft = false,
}: SectionProps) => {
  return (
    // tabIndex -1 lets the skip link move focus here, not just scroll.
    <section id={id} tabIndex={id ? -1 : undefined} className={cn(className, style.layoutSection)}>
      <article className={cn(style.innerSection, imageLeft && style.imgLeft)}>
        <h2>{title}</h2>
        <div className={style.content}>{children}</div>
        {imageSrc !== undefined ? (
          <Image
            alt={imageAlt}
            src={imageSrc}
            className={style.img}
            // Shown in a box at most 16rem wide and tall (see IndexLayout.module.scss).
            sizes={coverSizes(imageSrc, IMAGE_BOX_REM)}
          />
        ) : null}
      </article>
    </section>
  );
};

export default IndexLayout;
