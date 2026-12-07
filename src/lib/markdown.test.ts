import type { Element } from 'hast';
import { describe, expect, it } from 'vitest';

import parseMarkdown, { parseEventDescription } from './markdown';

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

describe('excerpt', () => {
  const post = (body: string) => parseMarkdown('test', `---\ntitle: 'Test'\ndate: '2026-12-01'\n---\n\n${body}\n`);

  it('is the text of the first paragraph', async () => {
    expect((await post('Første avsnitt.\n\nAndre avsnitt.')).excerpt).toBe('Første avsnitt.');
  });

  it('skips a heading before the first paragraph', async () => {
    expect((await post('# Overskrift\n\nFørste avsnitt.')).excerpt).toBe('Første avsnitt.');
  });

  // A post starting with a picture failed to build: the excerpt looked for text in the picture's paragraph only.
  it('skips a first paragraph with only a picture', async () => {
    expect((await post('![Koret](https://example.com/koret.jpg)\n\nFørste avsnitt.')).excerpt).toBe('Første avsnitt.');
  });

  it('is empty when the post has no text', async () => {
    expect((await post('![Koret](https://example.com/koret.jpg)')).excerpt).toBe('');
  });
});

describe('galleries', () => {
  it('keeps the gallery marker through sanitizing, with the images in it', async () => {
    const post = await parseMarkdown(
      'test',
      postWith('') + '\n:::galleri\n![Koret](https://example.com/a.jpg)\n![Publikum](https://example.com/b.jpg)\n:::\n',
    );
    const gallery = post.content.children.find((node) => node.type === 'element' && node.tagName === 'div') as Element;
    expect(gallery.properties).toEqual({ dataGallery: true });
    expect((gallery.children as Element[]).map((image) => [image.tagName, image.properties.alt])).toEqual([
      ['img', 'Koret'],
      ['img', 'Publikum'],
    ]);
  });
});

describe('parseEventDescription', () => {
  const html = (markdown: string) => JSON.stringify(parseEventDescription(markdown));

  it('keeps text, formatting and links', () => {
    const tree = html('Billetter hos [Hoopla](https://www.hoopla.no). **Velkommen!**');
    expect(tree).toContain('"tagName":"a"');
    expect(tree).toContain('https://www.hoopla.no');
    expect(tree).toContain('"tagName":"strong"');
  });

  it('leaves out images, as the event has its own picture field', () => {
    expect(html('![Plakat](/images/plakat.jpg)')).not.toContain('"tagName":"img"');
  });

  it('leaves out scripts and other unsafe HTML', () => {
    const tree = html('<script>alert(1)</script>\n\n[Klikk](javascript:alert(1))');
    expect(tree).not.toContain('script');
    expect(tree).not.toContain('javascript:');
  });
});
