import type { Image, RootContent } from 'mdast';
import { describe, expect, it } from 'vitest';

import directiveGallery from './gallery';
import remarkLiteralTextDirectives from './literalText';
import { runDirectives } from './testUtils';

describe('directiveGallery', () => {
  it('turns :::galleri into a gallery holding only its images', () => {
    const tree = runDirectives(
      ':::galleri\n![Koret](koret.jpg)\n![Publikum](publikum.jpg "Allsang")\n:::',
      directiveGallery,
    );
    const gallery = tree.children[0];
    expect(gallery.data).toMatchObject({ hName: 'div', hProperties: { dataGallery: true } });
    expect(gallery.children).toMatchObject([
      { type: 'image', url: 'koret.jpg', alt: 'Koret' },
      { type: 'image', url: 'publikum.jpg', alt: 'Publikum', title: 'Allsang' },
    ]);
  });

  it('takes images on one line, and in paragraphs separated by blank lines', () => {
    const tree = runDirectives(
      ':::galleri\n![A](a.jpg) ![B](b.jpg)\n\n![C](c.jpg)\n:::',
      remarkLiteralTextDirectives,
      directiveGallery,
    );
    expect(tree.children[0].children.map((image: Image) => image.url)).toEqual(['a.jpg', 'b.jpg', 'c.jpg']);
  });

  it('leaves other content around the gallery alone', () => {
    const tree = runDirectives('Før\n\n:::galleri\n![A](a.jpg)\n:::\n\nEtter', directiveGallery);
    expect(tree.children.map((node: RootContent) => node.type)).toEqual([
      'paragraph',
      'containerDirective',
      'paragraph',
    ]);
  });

  it('fails on text in the gallery', () => {
    expect(() => runDirectives(':::galleri\n![A](a.jpg)\nBilder fra konserten\n:::', directiveGallery)).toThrow(
      'it can only contain images',
    );
  });

  it('fails on a label, which would not be shown', () => {
    expect(() => runDirectives(':::galleri[Konserten]\n![A](a.jpg)\n:::', directiveGallery)).toThrow(
      'it can only contain images',
    );
  });

  it('fails on other blocks in the gallery', () => {
    expect(() => runDirectives(':::galleri\n- ![A](a.jpg)\n:::', directiveGallery)).toThrow(
      'it can only contain images',
    );
  });

  it('fails on an empty gallery', () => {
    expect(() => runDirectives(':::galleri\n:::', directiveGallery)).toThrow('Unexpected empty `:::galleri`');
  });

  it('fails on an image without alt text', () => {
    expect(() => runDirectives(':::galleri\n![A](a.jpg)\n![ ](b.jpg)\n:::', directiveGallery)).toThrow(
      'Unexpected missing alt text on `b.jpg`',
    );
  });

  it('fails on a gallery with two colons', () => {
    expect(() => runDirectives('::galleri', directiveGallery)).toThrow('Unexpected `::galleri` leaf directive');
  });

  it('leaves images outside a gallery alone, also without alt text', () => {
    const tree = runDirectives('![](a.jpg)', directiveGallery);
    expect(tree.children[0]).toMatchObject({ type: 'paragraph', children: [{ type: 'image', url: 'a.jpg' }] });
  });
});
