import type { Element } from 'hast';
import { describe, expect, it } from 'vitest';

import parseMarkdown, { DEFAULT_POST_IMAGE, parseEventDescription, parsePageText } from './markdown';

const postWith = (frontmatter: string) => `---\ntitle: 'Test'\ndate: '2026-12-01'\n${frontmatter}\n---\n\nTekst.\n`;

/** A post with exactly this frontmatter, without the title and date `postWith` adds. */
const postWithOnly = (frontmatter: string) => `---\n${frontmatter}\n---\n\nTekst.\n`;

// A mistake in a post's frontmatter stops the build with a message that says which post and field, rather than
// putting «undefined» on the page or sorting the post in the wrong place.
describe('frontmatter', () => {
  it('reads the title and date', async () => {
    const post = await parseMarkdown('test', postWith(''));
    expect([post.title, post.date]).toEqual(['Test', '2026-12-01']);
  });

  it('stops on a post without frontmatter', async () => {
    await expect(parseMarkdown('test', 'Bare tekst.\n')).rejects.toThrow('`title` in post `test`');
  });

  it.each([
    ['missing', "date: '2026-12-01'"],
    ['empty', "title: ''\ndate: '2026-12-01'"],
    ['not text', "title: 12\ndate: '2026-12-01'"],
  ])('stops on a title that is %s', async (_, frontmatter) => {
    await expect(parseMarkdown('test', postWithOnly(frontmatter))).rejects.toThrow('`title` in post `test`');
  });

  it.each([
    ['missing', "title: 'Test'"],
    ['not a date', "title: 'Test'\ndate: 'i går'"],
    ['a date and time', "title: 'Test'\ndate: '2026-12-01T18:00'"],
  ])('stops on a date that is %s', async (_, frontmatter) => {
    await expect(parseMarkdown('test', postWithOnly(frontmatter))).rejects.toThrow('`date` in post `test`');
  });

  it('reads an unquoted date', async () => {
    expect((await parseMarkdown('test', postWithOnly("title: 'Test'\ndate: 2026-12-01"))).date).toBe('2026-12-01');
  });

  it('stops on an image or image text that is not text', async () => {
    await expect(parseMarkdown('test', postWith('image: 12'))).rejects.toThrow('`image` in post `test`');
    await expect(
      parseMarkdown('test', postWith("image: 'https://example.com/a.jpg'\nimageAlt: [a, b]")),
    ).rejects.toThrow('`imageAlt` in post `test`');
  });

  it('has no picture at the top when `image` is empty, as the CMS writes a cleared image', async () => {
    expect((await parseMarkdown('test', postWith("image: ''"))).headerImage).toBeNull();
  });
});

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
    expect((await post('![Koret](/images/koret.jpg)\n\nFørste avsnitt.')).excerpt).toBe('Første avsnitt.');
  });

  it('is empty when the post has no text', async () => {
    expect((await post('![Koret](/images/koret.jpg)')).excerpt).toBe('');
  });

  // The excerpt stopped at the first bold word or link: «Vi inviterer til **julekonsert**» gave «Vi inviterer til ».
  it('is the whole paragraph, with the text of bold words and links', async () => {
    expect((await post('Vi inviterer til **julekonsert** i [Skårer kirke](https://example.com).')).excerpt).toBe(
      'Vi inviterer til julekonsert i Skårer kirke.',
    );
    expect((await post('[Billetter](https://example.com) er ute nå.')).excerpt).toBe('Billetter er ute nå.');
  });

  it('is one line, without HTML tags', async () => {
    expect((await post('Første linje\nog <b>andre</b> linje.')).excerpt).toBe('Første linje og andre linje.');
  });

  // «16. desember er det klart …» was read as a list, so the excerpt was the second paragraph.
  it('starts with a date at the start of the post', async () => {
    expect((await post('16. desember er det konsert.\n\nAndre avsnitt.')).excerpt).toBe('16. desember er det konsert.');
  });
});

/** The elements and text of a tree, like `<p>16. desember</p>`, to compare in a test. */
function html(node: { type: string; tagName?: string; value?: string; children?: unknown[] }): string {
  if (node.type === 'text') return node.value ?? '';
  const inner = ((node.children ?? []) as (typeof node)[]).map(html).join('');
  return node.type === 'element' ? `<${node.tagName}>${inner}</${node.tagName}>` : inner;
}

// Pictures from another website can disappear or change without anyone here noticing.
describe('pictures from another website', () => {
  it('stop the build as the picture at the top', async () => {
    await expect(parseMarkdown('test', postWith("image: 'https://example.com/a.jpg'"))).rejects.toThrow(
      '`image` `https://example.com/a.jpg` in post `test` is on another website',
    );
  });

  it('stop the build in the text and in galleries', async () => {
    await expect(parseMarkdown('test', postWith('') + '\n![Koret](https://example.com/a.jpg)\n')).rejects.toThrow(
      'Image `https://example.com/a.jpg` in post `test` is on another website',
    );
    await expect(
      parseMarkdown('test', postWith('') + '\n:::galleri\n![Koret](//example.com/a.jpg)\n:::\n'),
    ).rejects.toThrow('is on another website');
  });
});

// «Overskrift 1» in a text gave the page a second main heading next to its title.
describe('headings', () => {
  const content = async (body: string) =>
    html((await parseMarkdown('test', `---\ntitle: 'Test'\ndate: '2026-12-01'\n---\n\n${body}\n`)).content);

  it('shows a main heading as a second-level heading in posts and texts', async () => {
    expect(await content('# Program\n\n## Første del')).toBe('<h2>Program</h2><h2>Første del</h2>');
    expect(html(parsePageText('# Hvem kan bli med?'))).toBe('<h2>Hvem kan bli med?</h2>');
    expect(html(parseEventDescription('# Program'))).toBe('<h2>Program</h2>');
  });
});

// A line starting with a date, like «16. desember er det klart …», was shown as a numbered list starting at 16.
describe('a date at the start of a line', () => {
  const content = async (body: string) =>
    html((await parseMarkdown('test', `---\ntitle: 'Test'\ndate: '2026-12-01'\n---\n\n${body}\n`)).content);

  it('stays text in a post', async () => {
    expect(await content('16. desember er det **konsert**.')).toBe(
      '<p>16. desember er det <strong>konsert</strong>.</p>',
    );
  });

  it('keeps each line and its number as written', async () => {
    expect(await content('16. desember: Skårer kirke\n20. Desember: Torget')).toBe(
      '<p>16. desember: Skårer kirke</p><p>20. Desember: Torget</p>',
    );
  });

  it('stays text in the texts of the pages', () => {
    expect(html(parsePageText('17. mai synger vi i toget.'))).toBe('<p>17. mai synger vi i toget.</p>');
  });

  it('leaves a numbered list that is not dates', async () => {
    expect(await content('1. Sopran\n2. Alt')).toBe('<ol><li>Sopran</li><li>Alt</li></ol>');
    expect(await content('1. mai: Konsert\n2. Øvelse')).toBe('<ol><li>mai: Konsert</li><li>Øvelse</li></ol>');
    expect(await content('3. majones')).toBe('<ol><li>majones</li></ol>');
  });
});

// The cover's text for those who can't see it was the post's title when the cover came from the text or was the
// default, rather than a description of that picture.
describe('cover image text', () => {
  const post = (frontmatter: string, body: string) =>
    parseMarkdown('test', `---\ntitle: 'Test'\ndate: '2026-12-01'\n${frontmatter}\n---\n\n${body}\n`);

  it('is `imageAlt` for the picture at the top', async () => {
    const cover = await post(
      "image: '/images/cover.jpg'\nimageAlt: 'Koret på scenen'",
      '![Publikum](/images/cover.jpg)',
    );
    expect([cover.image, cover.imageAlt]).toEqual(['/images/cover.jpg', 'Koret på scenen']);
  });

  it('is the text of the first picture in the post when there is no `image`', async () => {
    const cover = await post('', 'Tekst.\n\n![Koret synger](/images/cover.jpg)\n\n![Publikum](/images/logo/share.png)');
    expect([cover.image, cover.imageAlt]).toEqual(['/images/cover.jpg', 'Koret synger']);
  });

  it('is null, so the title is used, when the first picture in the post has no text', async () => {
    expect((await post('', '![](/images/cover.jpg)')).imageAlt).toBeNull();
  });

  it('is the default text when the post has no pictures', async () => {
    const cover = await post('', 'Tekst.');
    expect([cover.image, cover.imageAlt]).toEqual([DEFAULT_POST_IMAGE.src, DEFAULT_POST_IMAGE.alt]);
  });
});

describe('galleries', () => {
  it('keeps the gallery marker through sanitizing, with the images in it', async () => {
    const post = await parseMarkdown(
      'test',
      postWith('') + '\n:::galleri\n![Koret](/images/koret.jpg)\n![Publikum](/images/gruppebilde.jpg)\n:::\n',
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
