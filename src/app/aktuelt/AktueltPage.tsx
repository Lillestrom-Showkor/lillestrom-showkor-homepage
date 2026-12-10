import Link from 'next/link';

import info from 'src/lib/info';
import Layout from 'src/components/Layout';
import PostPreview from 'src/components/PostPreview';
import PageBanner, { PageContent } from 'src/components/PageBanner';
import { getAllPosts } from 'src/lib/api';
import { pageMetadata } from 'src/lib/metadata';
import { aktueltPagePath, pageCount, postsOnPage } from 'src/lib/pagination';

import style from './AktueltPage.module.scss';

/** The title, description and address of page `page` of /aktuelt, counted from 1. */
export function aktueltMetadata(page: number) {
  return pageMetadata({
    title: page === 1 ? 'Aktuelt' : `Aktuelt – side ${page}`,
    description: 'Nytt fra Lillestrøm Showkor: konserter, åpne øvelser og opptak av nye sangere.',
    path: aktueltPagePath(page),
  });
}

/** One page of /aktuelt, counted from 1: a list of posts, newest first, with links to newer and older pages. */
export default async function AktueltPage({ page }: { page: number }) {
  const allPosts = await getAllPosts();
  const posts = postsOnPage(allPosts, page);
  const totalPages = pageCount(allPosts.length);
  const isFirstPage = page === 1;
  return (
    <Layout fullWidth>
      <PageBanner
        photo={info.aktuelt.banner}
        title={
          <>
            Aktuelt
            {!isFirstPage && <> – side {page}</>}
          </>
        }
      />
      <PageContent className={style.blog}>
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
      </PageContent>
    </Layout>
  );
}
