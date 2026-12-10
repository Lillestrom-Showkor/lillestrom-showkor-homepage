/** The sites whose links Arrangementer shows when no events are planned, as the places events are announced. */
const EVENT_SITES = ['instagram.com', 'facebook.com'];

/**
 * The choir's links to Instagram and Facebook from `links`, as set under «Om koret», in their order there. Picked by
 * their address, so renaming a link in the CMS doesn't drop it.
 */
export function eventSocialLinks<T extends { url: string }>(links: T[]): T[] {
  return links.filter((link) => {
    const host = URL.canParse(link.url) ? new URL(link.url).hostname : '';
    return EVENT_SITES.some((site) => host === site || host.endsWith(`.${site}`));
  });
}
