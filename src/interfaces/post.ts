import type { Root } from 'hast';

/** A concert or open rehearsal the post announces. Times are local time in the `timeZone` of data/info.json, `YYYY-MM-DDTHH:mm`. */
export type PostEvent = {
  name: string | null;
  start: string;
  end: string | null;
  location: string;
  address: string | null;
  city: string | null;
};

type PostType = {
  slug: string;
  title: string;
  date: string;
  image: string;
  headerImage: string | null;
  /** Describes `image` for those who can't see it. */
  imageAlt: string | null;
  excerpt: string;
  events: PostEvent[];
  content: Root;
};

export default PostType;
