import aktuelt from 'data/aktuelt.json';
import arrangementer from 'data/arrangementer.json';
import choir from 'data/choir.json';
import conductor from 'data/conductor.json';
import technical from 'data/info.json';
import kontakt from 'data/kontakt.json';
import opptak from 'data/opptak.json';
import settings from 'data/settings.json';

/**
 * The facts about the choir. Editors change most of the files in the CMS: data/choir.json under «Om koret» (name,
 * logo, description, founding date, org. nr., home town, areas served, rehearsals, Vipps and links),
 * data/conductor.json under «Dirigent», one file per page with a banner under «<page>-siden» (data/aktuelt.json also
 * has the image of posts without pictures), and data/settings.json under «Innstillinger» (the front page photos).
 * data/info.json holds the rest, which only changes with the code (address of the site, language, time zone, share
 * image). The CMS writes only the fields it knows, so those are kept apart from what it must not drop.
 */
const info = { ...technical, ...settings, ...choir, conductor, aktuelt, arrangementer, kontakt, opptak };

export default info;
