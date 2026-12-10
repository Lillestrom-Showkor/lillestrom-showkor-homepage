import type { ReactNode } from 'react';
import Image from 'next/image';
import cn from 'classnames';

import info from 'src/lib/info';
import { localImageSize } from 'src/lib/markdown';

import style from 'src/styles/components/PageBanner.module.scss';

/**
 * The photo of each page with a banner, from the CMS: Aktuelt's under «Aktuelt», the others' under «Toppbilder» in
 * «Innstillinger».
 */
const banners = { ...info.pageBanners, aktuelt: info.aktuelt.banner };

export type BannerPage = keyof typeof banners;

type PageBannerProps = {
  /** The page's heading, shown on the faded bottom of the photo, or under it on phones. */
  title: ReactNode;
  page: BannerPage;
};

/**
 * A wide, low photo at the top of a page, with the page's heading. Use it in a `fullWidth` Layout, with the
 * content below in a PageContent.
 */
export default async function PageBanner({ title, page }: PageBannerProps) {
  const photo = banners[page];
  const image = { ...photo, ...(await localImageSize(photo.src)) };
  return (
    <header className={style.banner}>
      <Image
        alt={image.alt}
        src={image}
        className={style.image}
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
