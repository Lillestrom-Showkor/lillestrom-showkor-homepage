import fs from 'fs';
import { join } from 'path';
import parseMarkdown from './markdown';
import { getAllEvents, postsByEvent } from './events';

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

/** All events in data/events/, oldest first, each with the slugs of the posts that link to it (newest first). */
export async function getAllEventsWithPosts() {
  const posts = await getAllPosts();
  const links = postsByEvent(posts);
  return [...getAllEvents().values()].map((event) => ({ ...event, posts: links.get(event.slug) ?? [] }));
}
