import { type ComponentProps, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import Layout from 'src/components/DefaultLayout';
import IndexLayout from 'src/components/IndexLayout';

vi.mock('src/components/Header', () => ({ default: () => createElement('header') }));
vi.mock('src/components/footer', () => ({ default: () => createElement('footer') }));

// A page's class styles its content. On the wrapper around the header and footer it reached them too: the
// events page's line height made the menu taller there than on other pages, so the header shifted.
describe.each([
  ['Layout', Layout],
  ['IndexLayout', IndexLayout],
])('%s', (_, Component) => {
  it("puts the page's class on <main>, not around the header and footer", () => {
    const html = renderToStaticMarkup(
      createElement(Component, { className: 'page' } as ComponentProps<typeof Component>, 'content'),
    );
    expect(html).toMatch(/<main[^>]*class="[^"]*\bpage\b/);
    expect(html).not.toMatch(/<section[^>]*class="[^"]*\bpage\b/);
  });
});
