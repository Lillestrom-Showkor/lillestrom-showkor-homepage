import { describe, expect, it } from 'vitest';

import remarkLiteralTextDirectives from './literalText';
import { paragraphText, runDirectives } from './testUtils';

const literalText = (markdown: string) => paragraphText(runDirectives(markdown, remarkLiteralTextDirectives));

describe('remarkLiteralTextDirectives', () => {
  it.each([
    'Konserten starter kl. 18:00 i kirken.',
    'Vi øver tirsdager fra 18:30 til 21:00.',
    'Øvelse kl. 19:15.',
    'Merk:viktig og Merk:Viktig',
    'Se :a[b *c*]{#x .y} her.',
    'Tom :etikett[] og :attributter{}.',
  ])('keeps %j as written, in one text node', (markdown) => {
    expect(literalText(markdown)).toBe(markdown);
  });

  it('still reads an escaped colon as a plain colon', () => {
    expect(literalText('Åpen øvelse kl. 18\\:30.')).toBe('Åpen øvelse kl. 18:30.');
  });

  it('keeps times inside emphasis and links', () => {
    const tree = runDirectives('*kl. 18:00* og [fra 18:30](/opptak)', remarkLiteralTextDirectives);
    const [emphasis, , link] = tree.children[0].children;
    expect(emphasis.children).toEqual([expect.objectContaining({ type: 'text', value: 'kl. 18:00' })]);
    expect(link.children).toEqual([expect.objectContaining({ type: 'text', value: 'fra 18:30' })]);
  });

  it('leaves youtube directives for directiveYoutube', () => {
    const tree = runDirectives(':youtube[Tittel]{#abc}\n\n::youtube[Tittel]{#abc}', remarkLiteralTextDirectives);
    expect(tree.children[0].children[0]).toMatchObject({ type: 'textDirective', name: 'youtube' });
    expect(tree.children[1]).toMatchObject({ type: 'leafDirective', name: 'youtube' });
  });
});
