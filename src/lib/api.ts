import fs from 'fs';
import { join } from 'path';
import parseMarkdown from './markdown';
import { getAllEvents, postsByEvent } from './events';
import type { EventPost } from './structuredData';

const postsDirectory = join(process.cwd(), 'data/posts');

export function getPostSlugs() {
  return fs.readdirSync(postsDirectory).map((slug) => slug.replace(/\.md$/, ''));
}

export async function getPostBySlug(slug: string, events = getAllEvents()) {
  const realSlug = slug.replace(/\.md$/, '');
  const fullPath = join(postsDirectory, `${realSlug}.md`);
  const fileContents = fs.readFileSync(fullPath, 'utf8');

  return await parseMarkdown(realSlug, fileContents, events);
}

export async function getAllPosts() {
  const slugs = getPostSlugs();
  const events = getAllEvents();
  const posts = await Promise.all(slugs.map((slug) => getPostBySlug(slug, events)));
  return posts.sort((post1, post2) => (post1.date > post2.date ? -1 : 1));
}

/**
 * All events in data/events/, oldest first, each with the slugs of the posts that link to it (newest first) and
 * what the event page and its search engine data need from the newest of them.
 */
export async function getAllEventsWithPosts() {
  const posts = await getAllPosts();
  const bySlug = new Map(posts.map((post) => [post.slug, post]));
  const links = postsByEvent(posts);
  return [...getAllEvents().values()].map((event) => {
    const slugs = links.get(event.slug) ?? [];
    const newest = slugs.length > 0 ? bySlug.get(slugs[0]) : undefined;
    const newestPost: EventPost | null = newest
      ? { slug: newest.slug, excerpt: newest.excerpt, image: newest.image }
      : null;
    return { ...event, posts: slugs, newestPost };
  });
}
