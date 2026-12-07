import type { ReactNode } from 'react';
import Image, { StaticImageData } from 'next/image';
import cn from 'classnames';

import { coverSizes } from 'src/lib/imageSizes';

import style from 'src/styles/components/IndexSection.module.scss';

/** The largest the section image's box gets, in rem. Keep in step with `.img` in IndexSection.module.scss. */
const IMAGE_BOX_REM = 16;

type SectionProps = {
  /** Give one to let the skip link jump here (see Layout's skipTo). */
  id?: string;
  children: ReactNode;
  className?: string;
  title: string | ReactNode;
  imageLeft?: boolean;
  imageSrc?: StaticImageData;
  imageAlt?: string;
};

/** A section of the main page: a heading, text and a picture beside it, in the shape of the logo's flower. */
const IndexSection = ({ id, children, className, title, imageSrc, imageAlt = '', imageLeft = false }: SectionProps) => {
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
            // Shown in a box at most 16rem wide and tall (see IndexSection.module.scss).
            sizes={coverSizes(imageSrc, IMAGE_BOX_REM)}
          />
        ) : null}
      </article>
    </section>
  );
};

export default IndexSection;
