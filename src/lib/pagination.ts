/** How many posts each page of /aktuelt shows. */
export const POSTS_PER_PAGE = 10;

/** How many pages the posts fill. Always at least 1, so /aktuelt exists even with no posts. */
export function pageCount(totalPosts: number, perPage: number = POSTS_PER_PAGE): number {
  return Math.max(1, Math.ceil(totalPosts / perPage));
}

/** The posts on page `page`, counted from 1. Empty for a page past the last. */
export function postsOnPage<T>(posts: T[], page: number, perPage: number = POSTS_PER_PAGE): T[] {
  const start = (page - 1) * perPage;
  return posts.slice(start, start + perPage);
}

/** The address of a page of /aktuelt. The first page is /aktuelt itself. */
export function aktueltPagePath(page: number): string {
  return page === 1 ? '/aktuelt' : `/aktuelt/side/${page}`;
}
