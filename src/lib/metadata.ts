import type { Metadata } from 'next';

import info from 'src/lib/info';
import { absoluteUrl } from 'src/lib/structuredData';

export type ShareImage = { src: string; width?: number; height?: number; alt?: string };

type PageMetadata = {
  title?: string;
  description?: string;
  path?: string;
  /**
   * The picture in link previews on Facebook, Messenger and similar apps. Give its size when it's known:
   * without it, Facebook leaves the picture out of the first shares of a page while it downloads it.
   */
  image?: ShareImage;
  /** `article` for posts, with the date they were published. */
  article?: { publishedTime: string };
};

/** A page's title, description, canonical address and link preview, for its `metadata` or `generateMetadata`. */
export function pageMetadata({
  title,
  description = info.description,
  path,
  image = info.shareImage,
  article,
}: PageMetadata): Metadata {
  // The page's own words first, as search results cut long titles short and give the first words most weight.
  const compositeTitle = title ? `${title} | ${info.name}` : info.name;
  const url = path !== undefined ? absoluteUrl(path) : undefined;
  const openGraph = {
    siteName: info.name,
    locale: info.locale,
    title: compositeTitle,
    description,
    url,
    images: [{ url: absoluteUrl(image.src), width: image.width, height: image.height, alt: image.alt }],
  };
  return {
    title: compositeTitle,
    description,
    alternates: url !== undefined ? { canonical: url } : undefined,
    openGraph: article
      ? { ...openGraph, type: 'article', publishedTime: article.publishedTime }
      : { ...openGraph, type: 'website' },
    twitter: { card: 'summary_large_image' },
  };
}
