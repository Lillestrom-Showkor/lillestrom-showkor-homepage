import remarkParse from 'remark-parse';
import remarkFrontmatter from 'remark-frontmatter';
import remarkDirective from 'remark-directive';
import remarkRehype from 'remark-rehype';
import rehypeMinifyWhitespace from 'rehype-minify-whitespace';
import rehypeRemoveComments from 'rehype-remove-comments';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import { unified } from 'unified';
import { matter } from 'vfile-matter';
import { visit } from 'unist-util-visit';
import { imageSizeFromFile } from 'image-size/fromFile';
import { existsSync } from 'fs';
import { join } from 'path';
import type { Element, Root } from 'hast';
import type { VFile } from 'vfile';

import PostType from 'src/interfaces/post';
import type EventType from 'src/interfaces/event';
import info from 'data/info.json';
import remarkLiteralTextDirectives from './directives/literalText';
import directiveYoutube from './directives/youtube';
import directiveGallery from './directives/gallery';
import { resolvePostEvents } from './events';

export const POST_IMAGES_PATH = '/images/posts';

export const DEFAULT_POST_IMAGE = info.defaultPostImage;

/** Parses a post. `events` are the events in data/events/ that the post can link to. */
export default async function parseMarkdown(
  slug: string,
  markdown: string,
  events: Map<string, EventType> = new Map(),
): Promise<PostType> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkFrontmatter)
    .use(remarkDirective)
    .use(remarkLiteralTextDirectives)
    .use(remarkExcerpt)
    .use(remarkMatter)
    .use(directiveYoutube)
    .use(directiveGallery)
    .use(remarkRehype)
    .use(rehypeSanitize, {
      tagNames: [...(defaultSchema.tagNames ?? []), 'iframe'],
      attributes: {
        ...defaultSchema.attributes,
        iframe: ['src', 'width', 'height', 'frameBorder', 'allow', 'allowFullScreen'],
        // Marks a `:::galleri` block, which src/components/PostContent.tsx shows as a gallery.
        div: [...(defaultSchema.attributes?.div ?? []), 'dataGallery'],
      },
    })
    .use(rehypeRemoveComments)
    .use(rehypeMinifyWhitespace)
    .use(rehypePostImages, { slug })
    .use(rehypeSerializable)
    .process(markdown);

  const meta = file.data.matter as any;
  const headerImage = meta.image ? resolveImageSrc(slug, meta.image) : null;
  const bodyImages = (file.data.images as string[]) ?? [];
  if (!headerImage && bodyImages.length === 0 && !existsSync(join(process.cwd(), 'public', DEFAULT_POST_IMAGE))) {
    throw new Error(`defaultPostImage \`${DEFAULT_POST_IMAGE}\` in data/info.json not found in public/`);
  }

  const image = headerImage ?? bodyImages[0] ?? DEFAULT_POST_IMAGE;
  return {
    content: file.result as Root,
    date: meta.date,
    title: meta.title,
    image,
    imageSize: isLocalImage(image) ? await localImageSize(image) : null,
    headerImage,
    imageAlt: headerImage && meta.imageAlt ? meta.imageAlt : null,
    excerpt: file.data.excerpt as string,
    events: resolvePostEvents(slug, meta.events, events),
    expires: parseExpires(slug, meta.expires),
    slug: slug,
  };
}

function parseExpires(slug: string, expires: unknown): string | null {
  // An unquoted date in YAML is read as a Date. The CMS writes an empty string when the field is cleared.
  const day = expires instanceof Date ? expires.toISOString().slice(0, 10) : expires;
  if (day == null || day === '') return null;
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    throw new Error(`\`expires\` in post \`${slug}\` must be a date like 2026-12-01`);
  }
  return day;
}

export function resolveImageSrc(slug: string, src: string): string {
  if (src.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(src)) return src;
  return `${POST_IMAGES_PATH}/${slug}/${src.replace(/^\.\//, '')}`;
}

function isLocalImage(src: string) {
  return src.startsWith('/') && !src.startsWith('//');
}

/**
 * An event's description (src/interfaces/event.ts), as a tree for src/components/PostContent.tsx. Text and links
 * only: the event has its own picture field, so images are left out.
 */
export function parseEventDescription(markdown: string): Root {
  const processor = unified()
    .use(remarkParse)
    .use(remarkRehype)
    .use(rehypeSanitize, { ...defaultSchema, tagNames: (defaultSchema.tagNames ?? []).filter((tag) => tag !== 'img') })
    .use(rehypeRemoveComments)
    .use(rehypeMinifyWhitespace);
  const tree = processor.runSync(processor.parse(markdown)) as Root;
  return JSON.parse(JSON.stringify(tree, (key, value) => (key === 'position' ? undefined : value)));
}

/** The displayed size of an image in public/. */
export async function localImageSize(src: string): Promise<{ width: number; height: number }> {
  const size = await imageSizeFromFile(join(process.cwd(), 'public', src));
  // EXIF orientations 5-8 are rotated 90 degrees, so the displayed width and height are swapped.
  const rotated = (size.orientation ?? 1) >= 5;
  return rotated ? { width: size.height, height: size.width } : { width: size.width, height: size.height };
}

function rehypePostImages({ slug }: { slug: string }) {
  return async (tree: Root, file: VFile) => {
    const nodes: Element[] = [];
    visit(tree, 'element', (node: Element) => {
      if (node.tagName === 'img' && typeof node.properties.src === 'string') nodes.push(node);
    });

    const images: string[] = [];
    for (const node of nodes) {
      const src = resolveImageSrc(slug, decodeURI(node.properties.src as string));
      node.properties.src = src;
      if (!isLocalImage(src)) continue;

      const path = join(process.cwd(), 'public', src);
      if (!existsSync(path)) {
        file.fail(`Image \`${src}\` not found in public/`, node);
      }
      const { width, height } = await localImageSize(src);
      node.properties.width = width;
      node.properties.height = height;
      images.push(src);
    }
    file.data.images = images;
  };
}

function rehypeSerializable() {
  this.compiler = (tree: Root) =>
    JSON.parse(JSON.stringify(tree, (key, value) => (key === 'position' ? undefined : value)));
}

function remarkExcerpt() {
  return function (tree, file) {
    const p = (tree.children as Array<any>).find((value) => value.type === 'paragraph');
    if (p != null) {
      const text = p.children.find((value) => value.type === 'text');
      if (text !== null) {
        file.data.excerpt = text.value;
      }
    }
  };
}

function remarkMatter() {
  return function (tree, file) {
    matter(file);
  };
}
