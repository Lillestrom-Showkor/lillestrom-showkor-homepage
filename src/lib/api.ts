import fs from 'fs';
import { join } from 'path';
import parseMarkdown, { localImageSize, parseEventDescription } from './markdown';
import { eventIndex, getAllEvents, postsByEvent } from './events';
import type { EventPost } from './structuredData';
import type PostType from 'src/types/post';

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

async function readAllPosts() {
  const slugs = getPostSlugs();
  const events = getAllEvents();
  const posts = await Promise.all(slugs.map((slug) => getPostBySlug(slug, events)));
  return posts.sort((post1, post2) => (post1.date > post2.date ? -1 : 1));
}

let allPosts: Promise<PostType[]> | undefined;

/**
 * All posts in data/posts/, newest first.
 *
 * Most pages show some of the posts, so in production they are read and parsed once per process rather than once
 * per page. The posts only change with a new deploy, which starts new processes. In development they are read
 * each time, so a post you edit shows when you reload the page.
 */
export async function getAllPosts(): Promise<PostType[]> {
  if (process.env.NODE_ENV !== 'production') return readAllPosts();
  allPosts ??= readAllPosts().catch((error) => {
    // Try again next time rather than keep the error.
    allPosts = undefined;
    throw error;
  });
  // A copy, so a caller that sorts or filters it in place doesn't change it for the next.
  return [...(await allPosts)];
}

/**
 * All events in data/events/, oldest first, each with what the events page's search engine data needs from the
 * newest post that links to it.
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
    return { ...event, newestPost };
  });
}

/**
 * What an event's own page shows: the event, its place among all events, which picks its colour as on the events
 * page, the size of its image, its description as a tree
 * for src/components/PostContent.tsx, and the posts about it, newest first.
 */
export async function getEventPage(slug: string) {
  const events = getAllEvents();
  const event = events.get(slug);
  if (event === undefined) throw new Error(`Event \`${slug}\` is not in data/events/`);
  const index = eventIndex([...events.values()], slug);
  const posts = (await getAllPosts())
    .filter((post) => post.events.some((linked) => linked.slug === slug))
    .map(({ content, ...post }) => post);
  if (event.image !== null && !fs.existsSync(join(process.cwd(), 'public', event.image))) {
    throw new Error(`\`image\` \`${event.image}\` in event \`${slug}\` not found in public/`);
  }
  for (const { logo } of event.supporters) {
    if (logo !== null && !fs.existsSync(join(process.cwd(), 'public', logo))) {
      throw new Error(`\`logo\` \`${logo}\` of a supporter in event \`${slug}\` not found in public/`);
    }
  }
  const imageSize = event.image !== null ? await localImageSize(event.image) : null;
  const description = event.description !== null ? parseEventDescription(event.description) : null;
  return { event, index, imageSize, description, posts };
}
