import React from 'react';
import Image from 'next/image';
import cn from 'classnames';

import type { Root } from 'hast';

import PostContent from 'src/components/PostContent';
import { formatDate } from 'src/lib/date';

import style from 'src/styles/components/Post.module.scss';
import markdownStyles from 'src/styles/components/markdown-styles.module.scss';

type PostProps = {
  title: string;
  image: string | null;
  imageAlt: string | null;
  date: string;
  content: Root;
};

const Post = ({ title, image, imageAlt, date, content }: PostProps) => {
  return (
    <article className={style.post} title={title}>
      <h1 className={style.title}>{title}</h1>
      <div className={style.meta}>{formatDate(date)}</div>
      {image && (
        <Image
          className={style.image}
          title={title}
          src={image}
          width={560}
          height={315}
          alt={imageAlt ?? title}
          // Shown at its 560px width, or the column's width on smaller screens.
          sizes="(max-width: 37rem) 100vw, 35rem"
          loading="eager"
          fetchPriority="high"
        />
      )}
      <PostContent className={cn(style.content, markdownStyles.markdown)} content={content} />
    </article>
  );
};

export default Post;
