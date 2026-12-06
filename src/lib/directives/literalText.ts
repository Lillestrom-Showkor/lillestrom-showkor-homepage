import { visit } from 'unist-util-visit';
import type { VFile } from 'vfile';

import { YOUTUBE_DIRECTIVE } from './youtube';

/** Directive names that are handled by a plugin; `:youtube` stays so `directiveYoutube` can report it. */
const KNOWN_DIRECTIVES = new Set([YOUTUBE_DIRECTIVE]);

/**
 * remark-directive reads any colon followed by a letter or digit as a text directive, so `kl. 18:00`
 * would lose `:00`. Turn text directives we don't handle back into the text as written in the post.
 */
export default function remarkLiteralTextDirectives() {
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
