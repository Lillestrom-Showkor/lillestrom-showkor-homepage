import { describe, expect, it } from 'vitest';

import { aktueltPagePath, pageCount, postsOnPage } from './pagination';

const posts = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('pageCount', () => {
  it('is 1 with no posts', () => {
    expect(pageCount(0, 10)).toBe(1);
  });

  it('is 1 when all posts fit on one page', () => {
    expect(pageCount(7, 10)).toBe(1);
    expect(pageCount(10, 10)).toBe(1);
  });

  it('adds a page for the posts that spill over', () => {
    expect(pageCount(11, 10)).toBe(2);
    expect(pageCount(20, 10)).toBe(2);
    expect(pageCount(21, 10)).toBe(3);
  });
});

describe('postsOnPage', () => {
  it('gives the first posts on page 1', () => {
    expect(postsOnPage(posts(25), 1, 10)).toEqual(posts(10));
  });

  it('gives the next posts on later pages', () => {
    expect(postsOnPage(posts(25), 2, 10)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  });

  it('gives only the posts that are left on the last page', () => {
    expect(postsOnPage(posts(25), 3, 10)).toEqual([21, 22, 23, 24, 25]);
  });

  it('gives a full last page when the posts fill it exactly', () => {
    expect(postsOnPage(posts(20), 2, 10)).toHaveLength(10);
  });

  it('gives nothing past the last page', () => {
    expect(postsOnPage(posts(25), 4, 10)).toEqual([]);
  });
});

describe('aktueltPagePath', () => {
  it('is /aktuelt for the first page', () => {
    expect(aktueltPagePath(1)).toBe('/aktuelt');
  });

  it('is under /aktuelt/side for later pages', () => {
    expect(aktueltPagePath(2)).toBe('/aktuelt/side/2');
  });
});
