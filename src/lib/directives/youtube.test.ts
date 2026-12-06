import { describe, expect, it } from 'vitest';

import remarkLiteralTextDirectives from './literalText';
import { runDirectives } from './testUtils';
import directiveYoutube from './youtube';

describe('directiveYoutube', () => {
  it('turns ::youtube into an embedded player', () => {
    const tree = runDirectives('::youtube[Det regner menn]{#HMlc5ZVJsUY}', directiveYoutube);
    expect(tree.children[0].data).toMatchObject({
      hName: 'iframe',
      hProperties: { src: 'https://www.youtube.com/embed/HMlc5ZVJsUY', width: 560, height: 315 },
    });
  });

  it('still works after remarkLiteralTextDirectives', () => {
    const tree = runDirectives('::youtube[Tittel]{#abc}', remarkLiteralTextDirectives, directiveYoutube);
    expect(tree.children[0].data.hProperties.src).toBe('https://www.youtube.com/embed/abc');
  });

  it('fails on a youtube directive with one colon', () => {
    expect(() => runDirectives('Se :youtube[Tittel]{#abc}', remarkLiteralTextDirectives, directiveYoutube)).toThrow(
      'Unexpected `:youtube` text directive',
    );
  });

  it('fails when the video id is missing', () => {
    expect(() => runDirectives('::youtube[Tittel]', directiveYoutube)).toThrow('Unexpected missing `id`');
  });
});
