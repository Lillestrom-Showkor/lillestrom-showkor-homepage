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
import info from 'data/info.json';

/** Folder (under public/) holding one sub-folder of images per post, named after the post's slug. */
export const POST_IMAGES_PATH = '/images/posts';

/** Featured image used when a post has neither a frontmatter image nor any image in its body. Set in data/info.json. */
export const DEFAULT_POST_IMAGE = info.defaultPostImage;

export default async function parseMarkdown(slug: string, markdown: string): Promise<PostType> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkFrontmatter)
    .use(remarkExcerpt)
    .use(remarkMatter)
    .use(remarkDirective)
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

  return {
    content: file.result as Root,
    date: meta.date,
    title: meta.title,
    image: headerImage ?? bodyImages[0] ?? DEFAULT_POST_IMAGE,
    headerImage,
    excerpt: file.data.excerpt as string,
    slug: slug,
  };
}

/**
 * Resolves an image reference from a post. Absolute paths (`/images/x.jpg`) and remote URLs are kept as-is,
 * while bare file names (`bilde.jpg`) point into the post's own image folder: `/images/posts/<slug>/bilde.jpg`.
 */
export function resolveImageSrc(slug: string, src: string): string {
  if (src.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(src)) return src;
  return `${POST_IMAGES_PATH}/${slug}/${src.replace(/^\.\//, '')}`;
}

function isLocalImage(src: string) {
  return src.startsWith('/') && !src.startsWith('//');
}

/**
 * Resolves the `src` of every image in the post, adds its intrinsic `width`/`height` (needed by next/image),
 * and stores the local image paths in `file.data.images`. A missing image fails the build.
 */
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
      const size = await imageSizeFromFile(path);
      // EXIF orientations 5-8 are rotated 90 degrees, so the displayed width and height are swapped.
      const rotated = (size.orientation ?? 1) >= 5;
      node.properties.width = rotated ? size.height : size.width;
      node.properties.height = rotated ? size.width : size.height;
      images.push(src);
    }
    file.data.images = images;
  };
}

/** Compiles to the hast tree itself, without source positions, so it can be passed through getStaticProps. */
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
