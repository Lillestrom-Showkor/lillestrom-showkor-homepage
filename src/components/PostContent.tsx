import React, { type ComponentProps } from 'react';
import Image from 'next/image';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { toJsxRuntime, type Components } from 'hast-util-to-jsx-runtime';
import type { Root } from 'hast';

type Props = {
  className?: string;
  content: Root;
};

/** Local images from the post body get width and height at build time, so they can go through next/image. */
const PostImage = ({ src, alt, title, width, height }: ComponentProps<'img'>) => {
  if (typeof src === 'string' && width && height) {
    return (
      <Image
        src={src}
        alt={alt ?? ''}
        title={title}
        width={Number(width)}
        height={Number(height)}
        sizes="(max-width: 40rem) 100vw, 64rem"
      />
    );
  }
  // Remote images have no known size and are not in images.remotePatterns, so they stay plain <img> tags.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt ?? ''} title={title} />;
};

const components: Partial<Components> = { img: PostImage };

const PostContent = ({ className, content }: Props) => (
  <div className={className}>{toJsxRuntime(content, { Fragment, jsx, jsxs, components })}</div>
);

export default PostContent;
