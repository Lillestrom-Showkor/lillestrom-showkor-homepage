import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Files in public/ that the code or the styles point to by their address, like `url('/images/logo/flower.svg')`. The
 * build doesn't check these addresses, and the CMS's media library can delete anything in public/images, so a missing
 * file would only show up as a broken picture on the site. Files imported in the code are checked by the build.
 */

const src = path.join(process.cwd(), 'src');

/** The code and styles in src/, without the tests, whose addresses are made up. */
const sourceFiles = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(tsx?|scss)$/.test(file) && !file.endsWith('.test.ts'))
  .map((file) => path.join(src, file));

/** A quoted address of a file, starting at the site's root and ending in a file extension. */
const address = /['"`](\/[\w./-]+\.(?:png|jpe?g|svg|webp|gif|avif|ico|webmanifest))['"`]/g;

const references = sourceFiles.flatMap((file) =>
  [...readFileSync(file, 'utf8').matchAll(address)].map(([, url]) => ({
    url,
    file: path.relative(process.cwd(), file).replaceAll('\\', '/'),
  })),
);

describe('files in public/ named in the code and styles', () => {
  it('finds the addresses, so the tests below check something', () => {
    expect(references).toContainEqual({
      url: '/images/logo/flower.svg',
      file: 'src/styles/components/IndexSection.module.scss',
    });
  });

  it.each(references)('$url in $file is in public/', ({ url }) => {
    expect(existsSync(path.join(process.cwd(), 'public', url))).toBe(true);
  });
});
