import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

/** Every .tsx file under `dir`. */
function tsxFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return tsxFiles(full);
    return entry.name.endsWith('.tsx') ? [full] : [];
  });
}

describe('links', () => {
  // A route's name, like href="/aktuelt/[slug]" with the real address in `as`, ends up in the page's data, where
  // search engines find it and ask for it. Next answers that address with a 500.
  it('link to real addresses, not to a route’s name', () => {
    for (const file of tsxFiles(path.join(process.cwd(), 'src'))) {
      const source = fs.readFileSync(file, 'utf8');
      expect(source, file).not.toMatch(/href=["'{`][^"'`}]*\[/);
      expect(source, file).not.toMatch(/<Link[^>]*\bas=/);
    }
  });
});
