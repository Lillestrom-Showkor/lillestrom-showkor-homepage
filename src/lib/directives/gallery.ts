import { visit } from 'unist-util-visit';
import type { Root } from 'mdast';
import type { VFile } from 'vfile';

export const GALLERY_DIRECTIVE = 'galleri';

/**
 * Turns a `:::galleri` block of images into a gallery: a grid of thumbnails that open in a full-screen viewer
 * (src/components/Gallery.tsx).
 *
 * ```md
 * :::galleri
 * ![Koret på scenen](scenen.jpg)
 * ![Publikum synger med](publikum.jpg 'Allsang til slutt')
 * :::
 * ```
 *
 * The block becomes a `<div data-gallery>` with only the images in it. Every image needs alt text, since a
 * gallery is many photos in a row that a screen reader user would otherwise only hear as file names.
 */
export default function directiveGallery() {
  return (tree: Root, file: VFile) => {
    visit(tree, (node) => {
      if (node.type !== 'containerDirective' && node.type !== 'leafDirective') return;
      if (node.name !== GALLERY_DIRECTIVE) return;

      if (node.type === 'leafDirective') {
        file.fail(
          'Unexpected `::galleri` leaf directive, use three colons: `:::galleri`, the images, then `:::`',
          node,
        );
      }

      const images: any[] = [];
      for (const block of node.children) {
        if (block.type !== 'paragraph' || block.data?.directiveLabel) {
          file.fail('Unexpected content in `:::galleri`, it can only contain images', block);
        }
        for (const inline of block.children) {
          if (inline.type === 'image') {
            images.push(inline);
          } else if (inline.type !== 'break' && !(inline.type === 'text' && inline.value.trim() === '')) {
            file.fail('Unexpected content in `:::galleri`, it can only contain images', inline);
          }
        }
      }

      if (images.length === 0) {
        file.fail('Unexpected empty `:::galleri`, add images between `:::galleri` and `:::`', node);
      }
      for (const image of images) {
        if (!image.alt?.trim()) {
          file.fail(
            `Unexpected missing alt text on \`${image.url}\` in \`:::galleri\`, write it as ![alt text](${image.url})`,
            image,
          );
        }
      }

      node.children = images;
      node.data = { ...node.data, hName: 'div', hProperties: { dataGallery: true } };
    });
  };
}
