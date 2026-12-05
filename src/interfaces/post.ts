import type { Root } from 'hast';

type PostType = {
  slug: string;
  title: string;
  date: string;
  /** Featured image for previews and social media: the frontmatter image, else the first image in the post. */
  image: string;
  /** Image shown at the top of the post page, set with `image` in the frontmatter. */
  headerImage: string | null;
  embeddedYouTube?: string;
  excerpt: string;
  /** The post body as a hast tree, rendered by PostContent. */
  content: Root;
};

export default PostType;
