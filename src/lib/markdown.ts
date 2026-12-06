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

import PostType, { PostEvent } from 'src/interfaces/post';
import info from 'data/info.json';

export const POST_IMAGES_PATH = '/images/posts';

export const DEFAULT_POST_IMAGE = info.defaultPostImage;

export default async function parseMarkdown(slug: string, markdown: string): Promise<PostType> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkFrontmatter)
    .use(remarkDirective)
    .use(remarkLiteralTextDirectives)
    .use(remarkExcerpt)
    .use(remarkMatter)
    .use(directiveYoutube)
    .use(remarkRehype)
    .use(rehypeSanitize, {
      tagNames: [...(defaultSchema.tagNames ?? []), 'iframe'],
      attributes: {
        ...defaultSchema.attributes,
        iframe: ['src', 'width', 'height', 'frameBorder', 'allow', 'allowFullScreen'],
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
    events: parseEvents(slug, meta.events),
    slug: slug,
  };
}

function parseEvents(slug: string, events: unknown): PostEvent[] {
  if (events == null) return [];
  if (!Array.isArray(events)) throw new Error(`\`events\` in post \`${slug}\` must be a list`);
  return events.map((event, i) => {
    const time = (value: unknown) => (value instanceof Date ? value.toISOString().slice(0, 16) : value);
    const start = time(event?.start);
    const end = time(event?.end);
    if (typeof start !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start)) {
      throw new Error(`events[${i}].start in post \`${slug}\` must be a time like 2026-12-01T18:00`);
    }
    if (typeof event.location !== 'string' || event.location === '') {
      throw new Error(`events[${i}].location in post \`${slug}\` is missing`);
    }
    return {
      name: event.name || null,
      start,
      end: typeof end === 'string' && end !== '' ? end : null,
      location: event.location,
      address: event.address || null,
      city: event.city || null,
    };
  });
}

export function resolveImageSrc(slug: string, src: string): string {
  if (src.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(src)) return src;
  return `${POST_IMAGES_PATH}/${slug}/${src.replace(/^\.\//, '')}`;
}

function isLocalImage(src: string) {
  return src.startsWith('/') && !src.startsWith('//');
}

/** The displayed size of an image in public/. */
async function localImageSize(src: string): Promise<{ width: number; height: number }> {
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

/** Directive names that are handled by a plugin; `:youtube` stays so `directiveYoutube` can report it. */
const KNOWN_DIRECTIVES = new Set(['youtube']);

/**
 * remark-directive reads any colon followed by a letter or digit as a text directive, so `kl. 18:00`
 * would lose `:00`. Turn text directives we don't handle back into the text as written in the post.
 */
function remarkLiteralTextDirectives() {
  return (tree, file: VFile) => {
    const source = String(file.value);
    visit(tree, (node, index, parent) => {
      if (node.type !== 'textDirective' || KNOWN_DIRECTIVES.has(node.name) || parent == null || index == null) return;
      const { start, end } = node.position;
      parent.children[index] = { type: 'text', value: source.slice(start.offset, end.offset), position: node.position };
    });
    // Join neighbouring text nodes, so "kl. 18" + ":00" + " på ..." is one text again (the excerpt reads one text node).
    visit(tree, (node) => {
      if (!Array.isArray(node.children)) return;
      node.children = node.children.reduce((children, child) => {
        const last = children[children.length - 1];
        if (child.type === 'text' && last?.type === 'text') {
          children[children.length - 1] = {
            type: 'text',
            value: last.value + child.value,
            position: last.position && child.position && { start: last.position.start, end: child.position.end },
          };
        } else {
          children.push(child);
        }
        return children;
      }, []);
    });
  };
}

function directiveYoutube() {
  /**
   * @param {import('mdast').Root} tree
   *   Tree.
   * @param {import('vfile').VFile} file
   *   File.
   * @returns {undefined}
   *   Nothing.
   */
  return (tree, file) => {
    visit(tree, function (node) {
      if (node.type === 'containerDirective' || node.type === 'leafDirective' || node.type === 'textDirective') {
        if (node.name !== 'youtube') return;

        const data = node.data || (node.data = {});
        const attributes = node.attributes || {};
        const id = attributes.id;

        if (node.type === 'textDirective') {
          file.fail('Unexpected `:youtube` text directive, use two colons for a leaf directive', node);
        }

        if (!id) {
          file.fail('Unexpected missing `id` on `youtube` directive', node);
        }

        data.hName = 'iframe';
        data.hProperties = {
          src: `https://www.youtube.com/embed/${id}`,
          width: 560,
          height: 315,
          frameBorder: 0,
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
          allowFullScreen: true,
        };
      }
    });
  };
}
