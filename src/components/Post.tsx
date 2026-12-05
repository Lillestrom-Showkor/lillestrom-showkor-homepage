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
  date: string;
  content: Root;
  embeddedYouTube?: string;
};

const Post = ({ title, image, date, content, embeddedYouTube }: PostProps) => {
  return (
    <article className={style.post} title={title}>
      <h2 className={style.title}>{title}</h2>
      <div className={style.meta}>{formatDate(date)}</div>
      {image && (
        <Image
          className={style.image}
          title={title}
          src={image}
          width={560}
          height={315}
          alt={title}
          sizes="(max-width: 40rem) 40rem, 64rem"
          loading="eager"
          fetchPriority="high"
        />
      )}
      <PostContent className={cn(style.content, markdownStyles.markdown)} content={content} />
      {embeddedYouTube && (
        <iframe
          className={style.embedded}
          width="560"
          height="315"
          src={embeddedYouTube}
          title="YouTube video player"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        ></iframe>
      )}
    </article>
  );
};

export default Post;
