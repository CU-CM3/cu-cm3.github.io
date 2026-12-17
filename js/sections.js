import { galleryPage, researchPages } from './research.js';
import { archive, archivePage, eventsPage, program, programPage } from './seminar-schedule.js';
import { siteLocation } from './urls.js';

export const collaborationsPage = 'people/collaborations.html';
export const readingSections = new Map( [
    ...researchPages,
    [ '#people/directory', 'people/' ],
    [ '#people/visitors', collaborationsPage + '#visitors' ],
    [ '#people/collaborators', collaborationsPage + '#collaborators' ],
    [ '#people/dissertations', 'bibliography.html#dissertations' ],
    [ '#publications', 'bibliography.html' ],
    [ '#news', 'news/' ],
    [ '#seminars', eventsPage ],
    [ archive, archivePage ],
    [ program, programPage ],
] );

// Use the same route table for links in the reading views and pasted URLs.
const destinations = new Map( Array.from( readingSections, ( [ route, page ] ) => [ page, route ] ) );
destinations.set( collaborationsPage, '#people/visitors' );
destinations.set( 'bibliography.html#contents', '#publications' );
destinations.set( 'bibliography.html#publications', '#publications' );
destinations.set( 'people/#letters', '#people/directory' );
destinations.set( 'news/#years', '#news' );
destinations.set( archivePage + '#terms', archive );
destinations.set( 'research/#areas', '#research' );
destinations.set( galleryPage + '#topics', '#gallery' );
export function readingDestination( query ) {
    if ( !/[#/.]/.test( query ) ) return;
    const url = siteLocation( query );
    if ( !url ) return;
    const path = url.pathname.slice( 1 ).replace( /\/index\.html$/, '/' );
    const hash = url.hash.split( '?' )[ 0 ];
    if ( !path || path === 'index.html' ) {
        if ( !url.hash && /[a-z/]/i.test( query ) ) return '#home';
        return readingSections.has( hash ) ? hash : undefined;
    }
    return destinations.get( path + hash );
}

export const researchTabs = [
    [ 'Overview', '#research' ],
    [ 'Funded projects', '#projects' ],
    [ 'Research gallery', '#gallery' ],
    [ 'Resources', '#resources' ],
];
export const peopleTabs = [
    [ 'Current', '#people' ],
    [ 'Alumni', '#people/alumni' ],
    [ 'All profiles', '#people/directory' ],
    [ 'Dissertations', '#people/dissertations' ],
    [ 'Visitors', '#people/visitors' ],
    [ 'Collaborators', '#people/collaborators' ],
];
export const newsTabs = [
    [ 'Stories', '#news' ],
    [ 'News images', '#news/images' ],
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
    [ 'News', '#news', newsTabs.slice( 1 ) ],
    [ 'Seminars', '#seminars', seminarTabs.slice( 1 ) ],
    [ 'Contact', '#contact' ],
];
