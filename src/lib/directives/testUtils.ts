import remarkDirective from 'remark-directive';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { VFile } from 'vfile';

/** Parses markdown with remark-directive and runs the given plugins on it, returning the markdown tree. */
export function runDirectives(markdown: string, ...plugins: Array<() => (tree, file: VFile) => void>) {
  let processor = unified().use(remarkParse).use(remarkDirective);
  for (const plugin of plugins) processor = processor.use(plugin);
  const file = new VFile(markdown);
  return processor.runSync(processor.parse(file), file) as any;
}

/** The text of the first paragraph, failing if it is not a single text node. */
export function paragraphText(tree): string {
  const paragraph = tree.children.find((node) => node.type === 'paragraph');
  if (paragraph.children.length !== 1 || paragraph.children[0].type !== 'text') {
    throw new Error(`Expected one text node, got ${JSON.stringify(paragraph.children.map((node) => node.type))}`);
  }
  return paragraph.children[0].value;
}
