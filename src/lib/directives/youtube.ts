import { visit } from 'unist-util-visit';
import type { Root } from 'mdast';
import type { VFile } from 'vfile';

export const YOUTUBE_DIRECTIVE = 'youtube';

/** Turns `::youtube[Title]{#videoId}` into an embedded YouTube player. */
export default function directiveYoutube() {
  return (tree: Root, file: VFile) => {
    visit(tree, function (node) {
      if (node.type === 'containerDirective' || node.type === 'leafDirective' || node.type === 'textDirective') {
        if (node.name !== YOUTUBE_DIRECTIVE) return;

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
          frameBorder: '0',
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
          allowFullScreen: true,
        };
      }
    });
  };
}
