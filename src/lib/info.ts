import aktuelt from 'data/aktuelt.json';
import choir from 'data/choir.json';
import conductor from 'data/conductor.json';
import technical from 'data/info.json';
import settings from 'data/settings.json';

/**
 * The facts about the choir. Editors change four of the files in the CMS: data/choir.json under «Om koret» (name,
 * logo, description, founding date, org. nr., home town, areas served, rehearsals, Vipps and links),
 * data/conductor.json under «Dirigent», data/aktuelt.json under «Aktuelt» (its banner and the image of posts without
 * pictures), and data/settings.json under «Innstillinger» (the other photos). data/info.json holds the rest, which
 * only changes with the code (address of the site, language, time zone, share image). The CMS writes only the fields
 * it knows, so those are kept apart from what it must not drop.
 */
const info = { ...technical, ...settings, ...choir, conductor, aktuelt };

export default info;
