import fs from 'fs';
import { join } from 'path';
import parseMarkdown, { localImageSize, parseEventDescription } from './markdown';
import { getAllEvents, groupShows, postsByEvent } from './events';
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

/**
 * What an event's own page shows: the event, all shows of the run it belongs to (see groupShows), its run's place
 * among all runs, which picks its colour as on the events page, the size of its image, its description as a tree
 * for src/components/PostContent.tsx, and the posts about it, newest first.
 */
export async function getEventPage(slug: string) {
  const runs = groupShows([...getAllEvents().values()]);
  const index = runs.findIndex((shows) => shows.some((show) => show.slug === slug));
  if (index === -1) throw new Error(`Event \`${slug}\` is not in data/events/`);
  const shows = runs[index];
  const event = shows.find((show) => show.slug === slug)!;
  const posts = (await getAllPosts())
    .filter((post) => post.events.some((linked) => linked.slug === slug))
    .map(({ content, ...post }) => post);
  if (event.image !== null && !fs.existsSync(join(process.cwd(), 'public', event.image))) {
    throw new Error(`\`image\` \`${event.image}\` in event \`${slug}\` not found in public/`);
  }
  const imageSize = event.image !== null ? await localImageSize(event.image) : null;
  const description = event.description !== null ? parseEventDescription(event.description) : null;
  return { event, shows, index, imageSize, description, posts };
}
