import { archive } from './seminar-schedule.js';

export const researchTabs = [
    [ 'Overview', '#research' ],
    [ 'Funded projects', '#projects' ],
    [ 'Research gallery', '#gallery' ],
    [ 'Resources', '#resources' ],
];
export const peopleTabs = [
    [ 'Current', '#people' ],
    [ 'Alumni', '#people/alumni' ],
    [ 'Dissertations', '#people/dissertations' ],
    [ 'Visitors', '#people/visitors' ],
    [ 'Collaborators', '#people/collaborators' ],
];
export const seminarTabs = [
    [ 'Overview', '#seminars' ],
    [ 'Seminar archive', archive ],
];

// The first tab opens the section itself. List each destination only once in the site map.
export const sections = [
    [ 'Home', '#home' ],
    [ 'Research', '#research', researchTabs.slice( 1 ) ],
    [ 'People', '#people', peopleTabs.slice( 1 ) ],
    [ 'Publications', '#publications', [ [ 'Reading list', '#publications/saved' ] ] ],
    [ 'News', '#news' ],
    [ 'Seminars', '#seminars', seminarTabs.slice( 1 ) ],
    [ 'Contact', '#contact' ],
];
