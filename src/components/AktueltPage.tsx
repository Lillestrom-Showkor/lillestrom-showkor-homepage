import React from 'react';
import Link from 'next/link';

import Layout from 'src/components/DefaultLayout';
import ContentMeta from 'src/components/ContentMeta';
import PostPreview from 'src/components/PostPreview';
import Post from 'src/interfaces/post';
import { aktueltPagePath } from 'src/lib/pagination';

import style from 'src/styles/pages/blog.module.scss';

export type AktueltPageProps = {
  posts: Omit<Post, 'content'>[];
  /** Counted from 1. */
  page: number;
  totalPages: number;
};

/** One page of /aktuelt: a list of posts, newest first, with links to newer and older pages. */
export default function AktueltPage({ posts, page, totalPages }: AktueltPageProps) {
  const isFirstPage = page === 1;
  return (
    <Layout className={style.blog}>
      <ContentMeta
        title={isFirstPage ? 'Aktuelt' : `Aktuelt – side ${page}`}
        description={'Nytt fra Lillestrøm Showkor: konserter, åpne øvelser og opptak av nye sangere.'}
        path={aktueltPagePath(page)}
      />
      <h1 className={style.heading}>
        Aktuelt
        {!isFirstPage && <> – side {page}</>}
      </h1>
      {posts.map((post) => (
        <PostPreview
          className={style.postPrev}
          key={post.slug}
          title={post.title}
          coverImage={post.image}
          date={post.date}
          slug={post.slug}
          excerpt={post.excerpt}
          imageAlt={post.imageAlt}
        />
      ))}
      {totalPages > 1 && (
        <nav className={style.pagination} aria-label={'Flere innlegg'}>
          {page > 1 && (
            <Link className={style.newer} href={aktueltPagePath(page - 1)} rel="prev">
              ← Nyere innlegg
            </Link>
          )}
          <span className={style.position}>
            Side {page} av {totalPages}
          </span>
          {page < totalPages && (
            <Link className={style.older} href={aktueltPagePath(page + 1)} rel="next">
              Eldre innlegg →
            </Link>
          )}
        </nav>
      )}
    </Layout>
  );
}
