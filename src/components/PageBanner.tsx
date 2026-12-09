import type { CSSProperties, ReactNode } from 'react';
import Image from 'next/image';
import cn from 'classnames';

import style from 'src/styles/components/PageBanner.module.scss';

type PageBannerProps = {
  /** The page's heading, shown on the faded bottom of the photo. */
  title: string;
  image: { src: string; width: number; height: number; alt: string };
};

/**
 * A photo across the whole window at the top of a page, with the page's heading on it. Use it in a `fullWidth`
 * Layout, with the content below in a PageContent.
 */
export default function PageBanner({ title, image }: PageBannerProps) {
  return (
    <header className={style.banner}>
      <Image
        alt={image.alt}
        src={image}
        className={style.image}
        // Never wider than the photo itself, which would make it blurry (see PageBanner.module.scss).
        style={{ '--photo-width': `${image.width}px` } as CSSProperties}
        // The first thing on the page, so load it first.
        loading="eager"
        fetchPriority="high"
        // At most 72rem wide: keep in step with $bannerMaxWidth in PageBanner.module.scss.
        sizes="(min-width: 72rem) 72rem, 100vw"
      />
      <h1>{title}</h1>
    </header>
  );
}

/** The content below a PageBanner, as wide and as far from the sides as on other pages. */
export function PageContent({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(style.content, className)}>{children}</div>;
}
