import type { CSSProperties } from 'react';
import Image from 'next/image';
import cn from 'classnames';

import type { Root } from 'hast';

import PostContent from 'src/components/PostContent';
import PostEvents, { type PostEventCard } from 'src/components/PostEvents';
import { formatPostDate } from 'src/lib/date';

import style from 'src/styles/components/Post.module.scss';
import markdownStyles from 'src/styles/components/markdown-styles.module.scss';

type PostProps = {
  title: string;
  image: string | null;
  imageAlt: string | null;
  /** Size of `image` in pixels, or null if it isn't in public/. */
  imageSize: { width: number; height: number } | null;
  date: string;
  content: Root;
  /** The events the post links to, shown as small cards before the text. */
  events: PostEventCard[];
};

const Post = ({ title, image, imageAlt, imageSize, date, content, events }: PostProps) => {
  return (
    <article className={style.post}>
      <h1>{title}</h1>
      <time className={style.meta} dateTime={date.slice(0, 10)}>
        {formatPostDate(date)}
      </time>
      {image && (
        <Image
          // Keeps its own shape, so posters aren't cropped. An image from elsewhere, without a known size, is
          // cropped to 16:9 instead.
          className={cn(style.image, imageSize === null && style.unknownSize)}
          src={image}
          width={imageSize?.width ?? 1280}
          height={imageSize?.height ?? 720}
          // Not wider than it is, so a small picture isn't blown up and blurred. Its shape lets a tall poster
          // narrow to fit its height (see Post.module.scss).
          style={
            imageSize !== null
              ? ({
                  maxWidth: `${imageSize.width}px`,
                  '--aspect': imageSize.width / imageSize.height,
                } as CSSProperties)
              : undefined
          }
          alt={imageAlt ?? title}
          // Shown at most 35rem wide, or the column's width on smaller screens.
          sizes="(max-width: 37rem) 100vw, 35rem"
          loading="eager"
          fetchPriority="high"
        />
      )}
      <PostEvents events={events} />
      <PostContent className={cn(style.content, markdownStyles.markdown)} content={content} />
    </article>
  );
};

export default Post;
