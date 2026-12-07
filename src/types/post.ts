import type { Root } from 'hast';
import type EventType from './event';

type PostType = {
  slug: string;
  title: string;
  date: string;
  image: string;
  /** Size of `image` in pixels, or null if it isn't in public/. */
  imageSize: { width: number; height: number } | null;
  headerImage: string | null;
  /** Describes `image` for those who can't see it. */
  imageAlt: string | null;
  excerpt: string;
  /** The events the post links to, from data/events/. */
  events: EventType[];
  /** The last day the post can be featured on the main page, `YYYY-MM-DD`, or null to use the default (see src/lib/featured.ts). */
  expires: string | null;
  content: Root;
};

export default PostType;
