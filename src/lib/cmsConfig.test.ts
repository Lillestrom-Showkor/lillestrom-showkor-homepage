import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import settings from 'data/settings.json';

/**
 * Checks of the CMS configuration in public/admin/config.yml that only show up when the CMS is opened: Sveltia stops
 * with an error and no one can sign in.
 */

type Field = { name: string; widget?: string; collection?: string; search_fields?: string[]; fields?: Field[] };
type Config = {
  collections: { name: string; fields: Field[] }[];
  singletons: { name: string; file: string; fields: Field[] }[];
};

const config = parse(readFileSync(path.join(process.cwd(), 'public/admin/config.yml'), 'utf8')) as Config;

/** Every field in `fields`, with those in objects and lists. */
function allFields(fields: Field[]): Field[] {
  return fields.flatMap((field) => [field, ...allFields(field.fields ?? [])]);
}

const relations = config.collections.flatMap((collection) =>
  allFields(collection.fields)
    .filter((field) => field.widget === 'relation')
    .map((field) => ({ name: `${collection.name}.${field.name}`, field })),
);

describe('public/admin/config.yml', () => {
  it.each(relations)('relation $name searches only fields of the collection it points to', ({ field }) => {
    const target = config.collections.find((collection) => collection.name === field.collection);
    expect(target).toBeDefined();
    const names = target!.fields.map((targetField) => targetField.name);
    for (const searched of field.search_fields ?? []) expect(names).toContain(searched);
  });

  // The CMS writes only the fields it knows, so a key in the file that it doesn't know is lost on the next save.
  it('«Innstillinger» has a field for each key in data/settings.json', () => {
    const singleton = config.singletons.find((file) => file.file === 'data/settings.json');
    expect(singleton).toBeDefined();
    expect(singleton!.fields.map((field) => field.name).sort()).toEqual(Object.keys(settings).sort());
  });
});
