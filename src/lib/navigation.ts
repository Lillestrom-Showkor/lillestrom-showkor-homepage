/**
 * The menu's `aria-current` for the item at `path`, which also covers the pages under each of `sections`:
 * `page` on the item's own page, `true` on a page in its section, like a post under Aktuelt, and undefined
 * elsewhere. `/` covers only itself, or it would be current everywhere.
 */
export function navCurrent(
  path: string,
  currentPath: string | null,
  sections: string[] = [path],
): 'page' | 'true' | undefined {
  if (currentPath === null) return undefined;
  if (currentPath === path) return 'page';
  const inSection = sections.some(
    (section) => section !== '/' && (currentPath === section || currentPath.startsWith(`${section}/`)),
  );
  return inSection ? 'true' : undefined;
}
