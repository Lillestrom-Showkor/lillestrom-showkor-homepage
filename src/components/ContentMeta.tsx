import React from 'react';
import Head from 'next/head';

import info from 'data/info.json';
import { absoluteUrl } from 'src/lib/structuredData';

type ShareImage = { src: string; width?: number; height?: number; alt?: string };

type ContentMetaProps = {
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
  /** schema.org data, rendered as JSON-LD. */
  jsonLd?: object;
};

const ContentMeta = ({ description, title, path, image = info.shareImage, article, jsonLd }: ContentMetaProps) => {
  const compositeTitle = title ? `${info.name} | ${title}` : info.name;
  const desc = description ?? info.description;
  const url = path !== undefined ? absoluteUrl(path) : undefined;
  return (
    <Head>
      <title>{compositeTitle}</title>
      <meta name="description" content={desc} />
      {url && <link rel="canonical" href={url} />}
      <meta property="og:site_name" content={info.name} />
      <meta property="og:locale" content={info.locale} />
      <meta property="og:type" content={article ? 'article' : 'website'} />
      <meta property="og:title" content={compositeTitle} />
      <meta property="og:description" content={desc} />
      {url && <meta property="og:url" content={url} />}
      <meta property="og:image" content={absoluteUrl(image.src)} />
      {image.width && <meta property="og:image:width" content={String(image.width)} />}
      {image.height && <meta property="og:image:height" content={String(image.height)} />}
      {image.alt && <meta property="og:image:alt" content={image.alt} />}
      {article && <meta property="article:published_time" content={article.publishedTime} />}
      <meta name="twitter:card" content="summary_large_image" />
      {jsonLd && (
        <script
          type="application/ld+json"
          // `<` is escaped so text in the data can't close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
    </Head>
  );
};

export default ContentMeta;
