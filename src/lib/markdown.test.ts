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

describe('galleries', () => {
  it('keeps the gallery marker through sanitizing, with the images in it', async () => {
    const post = await parseMarkdown(
      'test',
      postWith('') + '\n:::galleri\n![Koret](https://example.com/a.jpg)\n![Publikum](https://example.com/b.jpg)\n:::\n',
    );
    const gallery = post.content.children.find((node) => node.type === 'element' && node.tagName === 'div') as any;
    expect(gallery.properties).toEqual({ dataGallery: true });
    expect(gallery.children.map((image) => [image.tagName, image.properties.alt])).toEqual([
      ['img', 'Koret'],
      ['img', 'Publikum'],
    ]);
  });
});
