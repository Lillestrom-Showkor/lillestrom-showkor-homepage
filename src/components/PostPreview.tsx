import Link from 'next/link';
import Image from 'next/image';
import cn from 'classnames';

import { formatPostDate } from 'src/lib/date';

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
      <div className={style.imageFrame}>
        <Image
          className={style.image}
          src={coverImage}
          width={360}
          height={270}
          // Read before the title now that it is no longer hidden inside a link; without a description of its
          // own it is left out, rather than reading the title twice.
          alt={imageAlt ?? ''}
          // Full width on phones, then 40% of the column up to 22rem (see PostPreview.module.scss).
          sizes={'(min-width: 55rem) 22rem, (min-width: 40rem) 40vw, 100vw'}
        />
      </div>
      <Heading className={style.title}>
        {/* Covers the whole preview, so the image and the text can be clicked too, while keyboard and screen
            reader users meet one link, the title. */}
        <Link className={style.titleLink} as={`/aktuelt/${slug}`} href="/aktuelt/[slug]">
          {title}
        </Link>
      </Heading>
      <time className={style.meta} dateTime={date.slice(0, 10)}>
        {formatPostDate(date)}
      </time>
      <p className={style.excerpt}>{excerpt}</p>
    </section>
  );
};

export default PostPreview;
