import remarkDirective from 'remark-directive';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import type { Root } from 'mdast';
import { VFile } from 'vfile';

/**
 * Parses markdown with remark-directive and runs the given plugins on it, returning the markdown tree. The tree
 * is `any`, so tests can reach into the nodes they expect without narrowing each one.
 */
export function runDirectives(markdown: string, ...plugins: Array<() => (tree: Root, file: VFile) => void>): any {
  let processor = unified().use(remarkParse).use(remarkDirective);
  for (const plugin of plugins) processor = processor.use(plugin);
  const file = new VFile(markdown);
  return processor.runSync(processor.parse(file), file) as any;
}

/** The text of the first paragraph, failing if it is not a single text node. */
export function paragraphText(tree: Root): string {
  const paragraph = tree.children.find((node) => node.type === 'paragraph');
  if (paragraph === undefined) throw new Error('Expected a paragraph');
  const [only] = paragraph.children;
  if (paragraph.children.length !== 1 || only.type !== 'text') {
    throw new Error(`Expected one text node, got ${JSON.stringify(paragraph.children.map((node) => node.type))}`);
  }
  return only.value;
}
