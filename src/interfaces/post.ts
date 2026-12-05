import type { Root } from 'hast';

type PostType = {
  slug: string;
  title: string;
  date: string;
  image: string;
  headerImage: string | null;
  embeddedYouTube?: string;
  excerpt: string;
  content: Root;
};

export default PostType;
