import { type ComponentProps, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import Layout from 'src/components/Layout';

vi.mock('src/components/Header', () => ({ default: () => createElement('header') }));
vi.mock('src/components/Footer', () => ({ default: () => createElement('footer') }));

// children is passed as an argument, as ESLint asks, so the props alone lack it.
const props = (props: Omit<ComponentProps<typeof Layout>, 'children'>) => props as ComponentProps<typeof Layout>;

// A page's class styles its content. On the wrapper around the header and footer it reached them too: the
// events page's line height made the menu taller there than on other pages, so the header shifted.
describe.each([
  ['in a column', false],
  ['full width', true],
])('Layout %s', (_, fullWidth) => {
  it("puts the page's class on <main>, not around the header and footer", () => {
    const html = renderToStaticMarkup(createElement(Layout, props({ className: 'page', fullWidth }), 'content'));
    expect(html).toMatch(/<main[^>]*class="[^"]*\bpage\b/);
    expect(html).not.toMatch(/<section[^>]*class="[^"]*\bpage\b/);
  });
});

describe('Layout', () => {
  it('lets the skip link jump to <main> unless the page names another target', () => {
    expect(renderToStaticMarkup(createElement(Layout, props({}), 'content'))).toContain('href="#main"');
    expect(renderToStaticMarkup(createElement(Layout, props({ skipTo: 'hvem-er-vi' }), 'content'))).toContain(
      'href="#hvem-er-vi"',
    );
  });
});
