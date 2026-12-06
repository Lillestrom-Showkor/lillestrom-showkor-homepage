import type { GetStaticPaths, GetStaticProps } from 'next';

import AktueltPage, { AktueltPageProps } from 'src/components/AktueltPage';
import { getAllPosts, getPostSlugs } from 'src/lib/api';
import { pageCount, postsOnPage } from 'src/lib/pagination';

export default AktueltPage;

// Page 1 is /aktuelt (/aktuelt/side/1 redirects there, see next.config.mjs), so this builds page 2 and on.
// Any other page number is a 404.
export const getStaticPaths = (async () => {
  const totalPages = pageCount(getPostSlugs().length);
  const paths = Array.from({ length: totalPages - 1 }, (_, i) => ({ params: { page: String(i + 2) } }));
  return { paths, fallback: false };
}) satisfies GetStaticPaths;

export const getStaticProps = (async ({ params }) => {
  const page = Number(params!.page);
  const allPosts = (await getAllPosts()).map(({ content, ...post }) => post);

  return {
    props: { posts: postsOnPage(allPosts, page), page, totalPages: pageCount(allPosts.length) },
  };
}) satisfies GetStaticProps<AktueltPageProps, { page: string }>;
