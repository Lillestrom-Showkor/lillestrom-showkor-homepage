import path from 'node:path';

import { compile } from 'sass';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '../..');
const css = compile(path.join(root, 'src/styles/main.scss'), { loadPaths: [root] }).css;

/** The declarations of the last top-level rule for exactly this selector. */
function lastRule(selector: string): string {
  const rules = [...css.matchAll(/(^|\n)([^{}\n]+)\{([^}]*)\}/g)].filter((m) => m[2].trim() === selector);
  return rules.at(-1)?.[3] ?? '';
}

describe('main.scss', () => {
  // Without it, pages that scroll are narrower than pages that don't, and the layout jumps between them.
  it('lays the page out at the full window width, scrollbar or not', () => {
    expect(lastRule('.fontwrapper')).toMatch(/width:\s*100vw/);
    expect(lastRule('body')).toMatch(/overflow-x:\s*clip/);
    expect(lastRule('html')).toMatch(/overflow:\s*auto/);
  });

  // The scrollbar covers the right edge of the page, so the content needs more room there than the scrollbar's
  // 15–17px.
  it('keeps the content clear of the scrollbar', () => {
    expect(css).toMatch(/@media[^{]*min-width:\s*40rem[^{]*\{\s*:root\s*\{\s*--page-padding:\s*2rem/);
  });

  // A reserved gutter is painted with the page background, leaving a white strip beside the colored header
  // and footer on pages that don't scroll.
  it('does not reserve an empty gutter for the scrollbar', () => {
    expect(css).not.toMatch(/scrollbar-gutter/);
  });
});
