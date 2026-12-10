import { Children, isValidElement, type ComponentProps } from 'react';
import Image from 'next/image';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { toJsxRuntime, type Components } from 'hast-util-to-jsx-runtime';
import type { Root } from 'hast';

import Gallery, { type GalleryImage } from 'src/components/Gallery';
import NewTabLink from 'src/components/NewTabLink';

type Props = {
  className?: string;
  content: Root;
  /** Opens links to other sites in a new tab, and says so to screen readers, as the site's own links in code do. */
  newTabLinks?: boolean;
};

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
  // Remote images
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt ?? ''} title={title} />;
};

/** A `:::galleri` block (src/lib/directives/gallery.ts), which holds only images, becomes a gallery. */
const PostDiv = ({ children, ...props }: ComponentProps<'div'> & { 'data-gallery'?: unknown }) => {
  if (props['data-gallery'] == null) return <div {...props}>{children}</div>;
  const images: GalleryImage[] = Children.toArray(children)
    .filter(isValidElement<ComponentProps<'img'>>)
    .map(({ props: { src, alt, title, width, height } }) => ({
      src: String(src),
      alt: alt ?? '',
      title,
      width: width ? Number(width) : undefined,
      height: height ? Number(height) : undefined,
    }));
  return <Gallery images={images} />;
};

/** A link to another site opens in a new tab; one on this site, or to a part of the page, stays in it. */
const NewTabWhenExternal = ({ href, children, ...props }: ComponentProps<'a'>) =>
  href !== undefined && /^https?:\/\//.test(href) ? (
    <NewTabLink href={href} className={props.className}>
      {children}
    </NewTabLink>
  ) : (
    <a href={href} {...props}>
      {children}
    </a>
  );

const components: Partial<Components> = { img: PostImage, div: PostDiv };
const newTabComponents: Partial<Components> = { ...components, a: NewTabWhenExternal };

const PostContent = ({ className, content, newTabLinks = false }: Props) => (
  <div className={className}>
    {toJsxRuntime(content, { Fragment, jsx, jsxs, components: newTabLinks ? newTabComponents : components })}
  </div>
);

export default PostContent;
