import { visit } from 'unist-util-visit';
import type { Nodes, Paragraph, Root, RootContent } from 'mdast';
import type { VFile } from 'vfile';

const MONTHS = [
  'januar',
  'februar',
  'mars',
  'april',
  'mai',
  'juni',
  'juli',
  'august',
  'september',
  'oktober',
  'november',
  'desember',
];

/** A month's name, as at the start of the item in «16. desember er det konsert». */
const MONTH = new RegExp(`^(${MONTHS.join('|')})(?![\\p{L}])`, 'iu');

/**
 * Markdown reads a line that starts with a number and a full stop as a numbered list, so «16. desember er det
 * konsert» became a list starting at 16, and the CMS's editor makes the same list as you type it. Turn a numbered
 * list whose every item starts with a month's name back into the paragraphs as written: those are dates.
 */
export function remarkDateLines() {
  return (tree: Root, file: VFile) => {
    const source = String(file.value);
    visit(tree, 'list', (list, index, parent) => {
      if (!list.ordered || parent == null || index == null) return;
      const paragraphs: Paragraph[] = [];
      for (const item of list.children) {
        const [paragraph, ...rest] = item.children;
        if (paragraph?.type !== 'paragraph' || rest.length > 0 || !MONTH.test(plainText(paragraph))) return;
        // The number as written, like «16. », from where the item starts to where its text does.
        const number = source.slice(item.position?.start.offset, paragraph.position?.start.offset);
        if (!/^\d+[.)]\s+$/.test(number)) return;
        const children = [{ type: 'text' as const, value: number.trimEnd() + ' ' }, ...paragraph.children];
        paragraphs.push({ type: 'paragraph', children, position: item.position });
      }
      parent.children.splice(index, 1, ...(paragraphs as RootContent[]));
      return index + paragraphs.length;
    });
  };
}

/** The text of a Markdown node, without formatting, images or HTML tags. */
export function plainText(node: Nodes): string {
  if (node.type === 'html' || node.type === 'image') return '';
  if ('value' in node) return node.value;
  return 'children' in node ? node.children.map((child) => plainText(child)).join('') : '';
}

/** The text of the first paragraph that has any, without formatting, on one line, or '' if none has. */
export function firstParagraphText(tree: Root): string {
  for (const node of tree.children) {
    if (node.type !== 'paragraph') continue;
    const text = plainText(node).replace(/\s+/g, ' ').trim();
    if (text !== '') return text;
  }
  return '';
}
