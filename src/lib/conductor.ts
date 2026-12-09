import { existsSync } from 'node:fs';
import path from 'node:path';

import info from 'src/lib/info';

/**
 * `conductor` in data/settings.json, as the CMS writes it under «Innstillinger»: empty strings for what isn't filled
 * in.
 */
export type ConductorSettings = {
  name?: string | null;
  bio?: string | null;
  /** The slug of a post in data/posts/ that introduces the conductor. */
  post?: string | null;
};

export type Conductor = {
  /** Null until it is filled in, which hides the name on the Opptak page. */
  name: string | null;
  /** Null until it is filled in, which hides the paragraph in «Hvem er vi?». */
  bio: string | null;
  /** Where «Les mer om dirigenten» goes, or null for no link. */
  postPath: string | null;
};

const filled = (value: string | null | undefined) => (value?.trim() ? value.trim() : null);

/**
 * Who leads the choir, from the CMS. Nothing is shown about the conductor until the fields are filled in, so the
 * text can wait until the conductor has approved it. A post that isn't in data/posts/ would be a broken link, so stop
 * the build instead.
 */
export function getConductor(
  settings: ConductorSettings = info.conductor,
  postsDirectory = path.join(process.cwd(), 'data/posts'),
): Conductor {
  const post = filled(settings.post);
  if (post !== null && !existsSync(path.join(postsDirectory, `${post}.md`))) {
    throw new Error(`The conductor's post \`${post}\`, chosen under «Innstillinger», is not in data/posts/`);
  }
  return { name: filled(settings.name), bio: filled(settings.bio), postPath: post && `/posts/${post}` };
}
