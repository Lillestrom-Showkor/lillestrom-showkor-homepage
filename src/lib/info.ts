import choir from 'data/choir.json';
import conductor from 'data/conductor.json';
import technical from 'data/info.json';
import settings from 'data/settings.json';

/**
 * The facts about the choir. Editors change three of the files in the CMS: data/choir.json under «Om koret»
 * (name, description, founding date, org. nr., home town, areas served, rehearsals, Vipps and links),
 * data/conductor.json under «Dirigent», and data/settings.json under «Innstillinger» (the photos). data/info.json
 * holds the rest, which only changes with the code (address of the site, language, time zone, logos, share images). The CMS writes only the fields it knows, so those are kept apart from what it
 * must not drop.
 */
const info = { ...technical, ...settings, ...choir, conductor };

export default info;
