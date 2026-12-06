import { describe, expect, it } from 'vitest';

import parseMarkdown from './markdown';

const postWith = (frontmatter: string) => `---\ntitle: 'Test'\ndate: '2026-12-01'\n${frontmatter}\n---\n\nTekst.\n`;

describe('expires', () => {
  it('is null when missing', async () => {
    expect((await parseMarkdown('test', postWith(''))).expires).toBeNull();
  });

  it('is null when empty, as the CMS writes a cleared date', async () => {
    expect((await parseMarkdown('test', postWith("expires: ''"))).expires).toBeNull();
  });

  it('reads a quoted date', async () => {
    expect((await parseMarkdown('test', postWith("expires: '2026-12-24'"))).expires).toBe('2026-12-24');
  });

  it('reads an unquoted date', async () => {
    expect((await parseMarkdown('test', postWith('expires: 2026-12-24'))).expires).toBe('2026-12-24');
  });

  it('rejects something that is not a date', async () => {
    await expect(parseMarkdown('test', postWith("expires: 'snart'"))).rejects.toThrow('`expires` in post `test`');
  });
});
