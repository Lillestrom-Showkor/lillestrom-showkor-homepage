import path from 'node:path';

import { compile } from 'sass';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '../..');
const css = compile(path.join(root, 'src/styles/main.scss'), { loadPaths: [root] }).css;

describe('main.scss', () => {
  // Without it, pages that scroll are narrower than pages that don't, and the layout jumps between them.
  it('keeps room for the scrollbar on every page', () => {
    expect(css).toMatch(/(^|\n)html\s*\{[^}]*scrollbar-gutter:\s*stable/);
  });
});
