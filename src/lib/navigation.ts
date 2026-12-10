/**
 * The menu's `aria-current` for the item at `path`: `page` on the item's own page, `true` on a page under it,
 * like a post under /aktuelt, and undefined elsewhere. `/` covers only itself, or it would be current everywhere.
 */
export function navCurrent(path: string, currentPath: string | null): 'page' | 'true' | undefined {
  if (currentPath === null) return undefined;
  if (currentPath === path) return 'page';
  return path !== '/' && currentPath.startsWith(`${path}/`) ? 'true' : undefined;
}
