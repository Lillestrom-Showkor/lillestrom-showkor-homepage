import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

/**
 * Checks of the CMS configuration that only show up when the CMS is opened: Sveltia stops with an error and no one can
 * sign in. The configuration is split over the files public/admin/index.html links to, merged here as Sveltia does.
 */

type Field = {
  name: string;
  widget?: string;
  collection?: string;
  search_fields?: string[];
  fields?: Field[];
  buttons?: string[];
  choose_url?: boolean;
  maxlength?: number;
  hint?: string;
};
type Config = {
  collections: { name: string; fields: Field[] }[];
  singletons: { name: string; file: string; fields: Field[] }[];
};

const adminPage = readFileSync(path.join(process.cwd(), 'public/admin/index.html'), 'utf8');
const configUrls = [
  ...adminPage.matchAll(/<link href="([^"]+)" type="application\/yaml" rel="cms-config-url" \/>/g),
].map(([, href]) => href);

/** Deep merge as Sveltia does it: lists are appended, objects merged key by key, anything else replaced. */
function merge(target: unknown, source: unknown): unknown {
  if (Array.isArray(target) && Array.isArray(source)) return [...target, ...source];
  const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);
  if (!isObject(target) || !isObject(source)) return source;
  const merged = { ...target };
  for (const [key, value] of Object.entries(source)) merged[key] = key in merged ? merge(merged[key], value) : value;
  return merged;
}

const config = configUrls
  .map((href) => parse(readFileSync(path.join(process.cwd(), 'public', href), 'utf8'), { merge: true }) as unknown)
  .reduce(merge, {}) as Config;

/** Every field in `fields`, with those in objects and lists. */
function allFields(fields: Field[]): Field[] {
  return fields.flatMap((field) => [field, ...allFields(field.fields ?? [])]);
}

/** Every field in the CMS, in collections and singletons, named like `posts.body` or `forside.heroImage.src`. */
const everyField = [...config.collections, ...config.singletons].flatMap((entry) => {
  const named = (fields: Field[], prefix: string): { name: string; field: Field }[] =>
    fields.flatMap((field) => [
      { name: `${prefix}.${field.name}`, field },
      ...named(field.fields ?? [], `${prefix}.${field.name}`),
    ]);
  return named(entry.fields, entry.name);
});

const guide = readFileSync(path.join(process.cwd(), 'docs/redaktorer.md'), 'utf8');

/** The anchors GitHub gives the guide's headings: lower case, without punctuation, spaces as hyphens. */
const guideAnchors = [...guide.matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N} -]/gu, '')
    .replace(/ /g, '-'),
);

/** A hint as the CMS shows it: a Markdown link is only its text. */
const shownHint = (hint: string) => hint.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');

const hints = everyField
  .filter(({ field }) => field.hint !== undefined)
  .map(({ name, field }) => ({ name, hint: field.hint! }));

const relations = config.collections.flatMap((collection) =>
  allFields(collection.fields)
    .filter((field) => field.widget === 'relation')
    .map((field) => ({ name: `${collection.name}.${field.name}`, field })),
);

describe('CMS configuration', () => {
  it('loads config.yml and a file for each collection', () => {
    expect(configUrls[0]).toBe('/admin/config.yml');
    expect(config.collections.map((collection) => collection.name)).toEqual(['posts', 'events']);
    expect(config.singletons.map((singleton) => singleton.name)).toEqual([
      'choir',
      'conductor',
      'forside',
      'aktuelt',
      'arrangementer',
      'kontakt',
      'opptak',
    ]);
  });

  it.each(relations)('relation $name searches only fields of the collection it points to', ({ field }) => {
    const target = config.collections.find((collection) => collection.name === field.collection);
    expect(target).toBeDefined();
    const names = target!.fields.map((targetField) => targetField.name);
    for (const searched of field.search_fields ?? []) expect(names).toContain(searched);
  });

  // «Overskrift 1» gave the page a second main heading next to its title. The site shows a `#` as a second-level
  // heading anyway (src/lib/markdown.ts), but the editor should not offer what the page won't show.
  it.each(everyField.filter(({ field }) => field.widget === 'markdown'))(
    'text field $name offers no «Overskrift 1»',
    ({ field }) => {
      expect(field.buttons).toBeDefined();
      expect(field.buttons).not.toContain('heading-one');
      expect(field.buttons).toContain('heading-two');
    },
  );

  // The texts of the pages (under «Om koret», «Forside», «Kontakt» and «Opptak») need paragraphs, «Overskrift 2»,
  // bold, italic, links, lists and quotes, so the editor offers nothing else. Posts and events keep the full toolbar.
  it.each(
    config.singletons.flatMap((singleton) =>
      allFields(singleton.fields)
        .filter((field) => field.widget === 'markdown')
        .map((field) => ({ name: `${singleton.name}.${field.name}`, field })),
    ),
  )('page text $name offers only what the pages use', ({ field }) => {
    expect(field.buttons).toEqual(['bold', 'italic', 'link', 'heading-two', 'bulleted-list', 'numbered-list', 'quote']);
  });

  // A picture on another website can disappear or change without anyone here noticing.
  it.each(everyField.filter(({ field }) => field.widget === 'image'))(
    'image field $name takes no web address',
    ({ field }) => {
      expect(field.choose_url).toBe(false);
    },
  );

  // Google cuts a description after about 160 characters.
  it.each(
    everyField.filter(({ name }) => /^\w+\.description$/.test(name)).filter(({ field }) => field.widget === 'text'),
  )('description $name is at most 160 characters', ({ field }) => {
    expect(field.maxlength).toBe(160);
  });

  // The CMS writes only the fields it knows, so a key in the file that it doesn't know is lost on the next save.
  it.each(config.singletons)('singleton $name has a field for each key in $file', ({ file, fields }) => {
    const data = JSON.parse(readFileSync(path.join(process.cwd(), file), 'utf8')) as Record<string, unknown>;
    expect(fields.map((field) => field.name).sort()).toEqual(Object.keys(data).sort());
  });

  // Few editors read more than a sentence or two in a form. Rules and edge cases go in docs/redaktorer.md, which a
  // hint can link to.
  it.each(hints)('hint $name is short', ({ hint }) => {
    expect(shownHint(hint).length).toBeLessThanOrEqual(120);
  });

  it.each(hints.filter(({ hint }) => hint.includes('redaktorer.md')))(
    'hint $name links to a heading in the editor guide',
    ({ hint }) => {
      const links = [...hint.matchAll(/\]\(([^)]*)\)/g)].map(([, url]) => url);
      for (const url of links.filter((link) => link.includes('redaktorer.md'))) {
        expect(url).toMatch(
          /^https:\/\/github\.com\/Lillestrom-Showkor\/lillestrom-showkor-homepage\/blob\/main\/docs\/redaktorer\.md#/,
        );
        expect(guideAnchors).toContain(decodeURIComponent(url.split('#')[1]));
      }
    },
  );
});
