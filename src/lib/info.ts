import technical from 'data/info.json';
import settings from 'data/settings.json';

/**
 * The facts about the choir, from two files. data/settings.json is what editors change in the CMS under
 * «Innstillinger» (description, front page photos, rehearsals, Vipps and links), and data/info.json the rest, which only changes with
 * the code (address of the site, language, time zone, logos, org. nr.). The CMS writes only the fields it knows, so
 * those are kept apart from what it must not drop.
 */
const info = { ...technical, ...settings };

export default info;
