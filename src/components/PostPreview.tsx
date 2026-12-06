import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import cn from 'classnames';

import { formatDate } from 'src/lib/date';

import style from 'src/styles/components/PostPreview.module.scss';

type Props = {
  className?: string;
  title: string;
  coverImage: string;
  date: string;
  excerpt: string;
  slug: string;
  imageAlt: string | null;
  /** The level of the title's heading: 2 in a list of posts, 3 in a section about something else. */
  headingLevel?: 2 | 3;
};

const PostPreview = ({ className, title, coverImage, date, excerpt, slug, imageAlt, headingLevel = 2 }: Props) => {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <section className={cn(className, style.postPreview)}>
      {/* A bigger target for mouse and touch. Keyboard and screen reader users get the title link below, which
          goes to the same post, instead of meeting the link twice. */}
      <Link className={style.imageLink} as={`/posts/${slug}`} href="/posts/[slug]" tabIndex={-1} aria-hidden="true">
        <Image
          className={style.image}
          src={coverImage}
          width={360}
          height={270}
          alt={imageAlt ?? title}
          // Full width on phones, then 40% of the column up to 22rem (see PostPreview.module.scss).
          sizes={'(min-width: 55rem) 22rem, (min-width: 40rem) 40vw, 100vw'}
        />
      </Link>
      <Heading className={style.title}>
        <Link as={`/posts/${slug}`} href="/posts/[slug]">
          {title}
        </Link>
      </Heading>
      <span className={style.meta}>{formatDate(date)}</span>
      <p className={style.excerpt}>{excerpt}</p>
    </section>
  );
};

export default PostPreview;
