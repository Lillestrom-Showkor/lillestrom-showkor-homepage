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
import type { Root as MdastRoot } from 'mdast';
import { VFile } from 'vfile';

import PostType from 'src/types/post';
import type EventType from 'src/types/event';
import info from 'src/lib/info';
import remarkLiteralTextDirectives from './directives/literalText';
import directiveYoutube from './directives/youtube';
import directiveGallery from './directives/gallery';
import { resolvePostEvents } from './events';
import { firstParagraphText, remarkDateLines } from './markdownText';

declare module 'vfile' {
  interface DataMap {
    /** The text of the post's first paragraph (see remarkExcerpt). */
    excerpt: string;
    /** The post's local images, in the order they come (see rehypePostImages). */
    images: { src: string; alt: string | null }[];
  }
}

export const POST_IMAGES_PATH = '/images/posts';

/** The cover image of a post without pictures. */
export const DEFAULT_POST_IMAGE: { src: string; alt: string } = info.aktuelt.defaultPostImage;

/** Parses a post. `events` are the events in data/events/ that the post can link to. */
export default async function parseMarkdown(
  slug: string,
  markdown: string,
  events: Map<string, EventType> = new Map(),
): Promise<PostType> {
  const processor = unified()
    .use(remarkParse)
    .use(remarkFrontmatter)
    .use(remarkDirective)
    .use(remarkLiteralTextDirectives)
    .use(remarkDateLines)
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
    .use(rehypeNoMainHeading)
    .use(rehypePostImages, { slug });
  const file = new VFile(markdown);
  const content = withoutPositions(await processor.run(processor.parse(file), file));

  const meta = parseFrontmatter(slug, file.data.matter);
  const headerImage = meta.image !== null ? resolveImageSrc(slug, meta.image) : null;
  if (headerImage !== null && !isLocalImage(headerImage)) {
    throw new Error(`\`image\` \`${headerImage}\` in post \`${slug}\` ${ON_ANOTHER_WEBSITE}`);
  }
  const bodyImages = file.data.images ?? [];
  if (!headerImage && bodyImages.length === 0 && !existsSync(join(process.cwd(), 'public', DEFAULT_POST_IMAGE.src))) {
    throw new Error(`defaultPostImage \`${DEFAULT_POST_IMAGE.src}\` in data/aktuelt.json not found in public/`);
  }

  // The cover is the picture at the top, else the first picture in the text, else the default, each with its own
  // text for those who can't see it.
  const cover = headerImage !== null ? { src: headerImage, alt: meta.imageAlt } : (bodyImages[0] ?? DEFAULT_POST_IMAGE);
  const image = cover.src;
  return {
    content,
    date: meta.date,
    title: meta.title,
    image,
    imageSize: await localImageSize(image),
    headerImage,
    imageAlt: cover.alt,
    excerpt: file.data.excerpt ?? '',
    events: resolvePostEvents(slug, meta.events, events),
    expires: parseExpires(slug, meta.expires),
    slug: slug,
  };
}

/** A day, `YYYY-MM-DD`, from frontmatter; null when empty, as the CMS writes a cleared date. */
function parseDay(slug: string, field: string, value: unknown): string | null {
  // An unquoted date may be read as a Date, depending on the YAML parser's settings.
  const day = value instanceof Date ? value.toISOString().slice(0, 10) : value;
  if (day == null || day === '') return null;
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    throw new Error(`\`${field}\` in post \`${slug}\` must be a date like 2026-12-01`);
  }
  return day;
}

function parseExpires(slug: string, expires: unknown): string | null {
  return parseDay(slug, 'expires', expires);
}

/** Text from frontmatter, or null when missing or empty, as the CMS writes a cleared field. */
function optionalText(slug: string, field: string, value: unknown): string | null {
  if (value == null || value === '') return null;
  if (typeof value !== 'string') throw new Error(`\`${field}\` in post \`${slug}\` must be text`);
  return value;
}

/**
 * The checked fields of a post's frontmatter, so a mistake stops the build with the post and field named, rather
 * than putting «undefined» on the page. `events` and `expires` are checked where they're read.
 */
function parseFrontmatter(slug: string, matter: unknown) {
  const fields: Record<string, unknown> = typeof matter === 'object' && matter !== null ? { ...matter } : {};
  const title = optionalText(slug, 'title', fields.title);
  if (title === null || title.trim() === '') throw new Error(`\`title\` in post \`${slug}\` is missing`);
  const date = parseDay(slug, 'date', fields.date);
  if (date === null) throw new Error(`\`date\` in post \`${slug}\` is missing`);
  return {
    title,
    date,
    image: optionalText(slug, 'image', fields.image),
    imageAlt: optionalText(slug, 'imageAlt', fields.imageAlt),
    events: fields.events,
    expires: fields.expires,
  };
}

export function resolveImageSrc(slug: string, src: string): string {
  if (src.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(src)) return src;
  return `${POST_IMAGES_PATH}/${slug}/${src.replace(/^\.\//, '')}`;
}

function isLocalImage(src: string) {
  return src.startsWith('/') && !src.startsWith('//');
}

/**
 * Why a post can't show a picture from another website: it can disappear or change without anyone here noticing,
 * and the site can't read its size. The CMS hides the field for a web address, but it can still be written by hand.
 */
const ON_ANOTHER_WEBSITE = 'is on another website. Upload the picture in the CMS instead.';

/**
 * Shows each `#` heading in a text as a second-level heading. The page's own title is its only main heading, which
 * screen readers and search engines use to tell what the page is about. The CMS hides «Overskrift 1», but a `#` can
 * still be typed.
 */
function rehypeNoMainHeading() {
  return (tree: Root) => {
    visit(tree, 'element', (node: Element) => {
      if (node.tagName === 'h1') node.tagName = 'h2';
    });
  };
}

/**
 * An event's description (src/types/event.ts), as a tree for src/components/PostContent.tsx. Text and links
 * only: the event has its own picture field, so images are left out.
 */
export function parseEventDescription(markdown: string): Root {
  return parseTextOnly(markdown);
}

/**
 * A page's text from the CMS, as a tree for src/components/PostContent.tsx. Text, headings and links only, like an
 * event's description. With `placeholders`, each `{name}` in the text becomes `placeholders[name]`, so facts edited
 * elsewhere in the CMS, like the conductor's name, are only written once, and any other `{name}` stops the build, so a
 * misspelt one never reaches the site. Without them, braces are left as written.
 */
export function parsePageText(markdown: string, placeholders?: Record<string, string>): Root {
  return parseTextOnly(markdown, placeholders);
}

/** A `{name}` in a page's text: letters only, so other braces in the text are left alone. */
const PLACEHOLDER = /\{(\p{L}+)\}/gu;

/** Text, headings and links, with the `{name}`s filled in when `placeholders` are given. */
function parseTextOnly(markdown: string, placeholders?: Record<string, string>): Root {
  const processor = unified()
    .use(remarkParse)
    .use(remarkDateLines)
    .use(placeholders !== undefined ? [[remarkPlaceholders, placeholders]] : [])
    .use(remarkRehype)
    .use(rehypeSanitize, { ...defaultSchema, tagNames: (defaultSchema.tagNames ?? []).filter((tag) => tag !== 'img') })
    .use(rehypeRemoveComments)
    .use(rehypeMinifyWhitespace)
    .use(rehypeNoMainHeading);
  const file = new VFile(markdown);
  return withoutPositions(processor.runSync(processor.parse(file), file));
}

/** Fills in each `{name}` in the text, and throws on one that isn't in `placeholders`. */
function remarkPlaceholders(placeholders: Record<string, string>) {
  return (tree: MdastRoot) => {
    visit(tree, 'text', (node) => {
      node.value = node.value.replace(PLACEHOLDER, (written, name: string) => {
        if (Object.hasOwn(placeholders, name)) return placeholders[name];
        const known = Object.keys(placeholders).map((key) => `{${key}}`);
        throw new Error(`Unknown placeholder ${written} in the text. Use ${known.join(' or ') || 'none'}.`);
      });
    });
  };
}

/** The tree without where each node was in the Markdown, which a page doesn't need (see PostContent). */
function withoutPositions(tree: Root): Root {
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

    const images: { src: string; alt: string | null }[] = [];
    for (const node of nodes) {
      const src = resolveImageSrc(slug, decodeURI(node.properties.src as string));
      node.properties.src = src;
      if (!isLocalImage(src)) file.fail(`Image \`${src}\` in post \`${slug}\` ${ON_ANOTHER_WEBSITE}`, node);

      const path = join(process.cwd(), 'public', src);
      if (!existsSync(path)) {
        file.fail(`Image \`${src}\` not found in public/`, node);
      }
      const { width, height } = await localImageSize(src);
      node.properties.width = width;
      node.properties.height = height;
      const alt = node.properties.alt;
      images.push({ src, alt: typeof alt === 'string' && alt.trim() !== '' ? alt : null });
    }
    file.data.images = images;
  };
}

/** Gives the tree as the result, without positions, so a page can be built from it (see PostContent). */
/**
 * The text of the first paragraph with text in it, for previews and search engines. A paragraph with only a
 * picture is skipped. Empty when the post has no text.
 */
function remarkExcerpt() {
  return (tree: MdastRoot, file: VFile) => {
    file.data.excerpt = firstParagraphText(tree);
  };
}

function remarkMatter() {
  return (_tree: MdastRoot, file: VFile) => {
    matter(file);
  };
}
