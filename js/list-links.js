import { gallerySections, lloydDemo } from '../data/gallery.js';
import { collaborators, visitors } from '../data/people.js';
import { meeting } from '../data/seminars.js';
import { createCatalog, directoryText, filterSummary } from './catalog.js';
import {
    alumniCatalog,
    findProfileLink,
    profileCatalog,
    profileLink,
    profilePage,
} from './directory.js';
import { matchingGalleryGroups } from './gallery-filter.js';
import { meshPath } from './mesh-shapes.js';
import { imageCatalog, imageCount, newsCatalog } from './news-archive.js';
import { researchSections } from './profile-sections.js';
import { findProjectLink, fundedProjectCatalog, projectPapersLink } from './projects.js';
import {
    dissertationCatalog,
    projectCatalog,
    publicationCatalog,
    readingCatalog,
    sharedList,
} from './publication-lists.js';
import {
    archive,
    program,
    programPage,
    seminarCatalog,
    sessionId,
    sessionText,
} from './seminar-schedule.js';
import { siteLocation } from './urls.js';

const lists = new Map( [
    [ '#publications', [ publicationCatalog, 'publication' ] ],
    [ '#projects', [ fundedProjectCatalog, 'project' ] ],
    [ '#news', [ newsCatalog, 'news item' ] ],
    [ '#news/images', [ imageCatalog ] ],
    [ '#people/directory', [ profileCatalog, 'profile' ] ],
    [ '#people/alumni', [ alumniCatalog, 'profile' ] ],
    [ '#people/dissertations', [ dissertationCatalog, 'dissertation' ] ],
    [ '#people/visitors', [ { items: visitors, text: directoryText }, 'visitor' ] ],
    [ '#people/collaborators', [ { items: collaborators, text: directoryText }, 'institution' ] ],
    [ archive, [ seminarCatalog, 'seminar date' ] ],
] );

function listHash( query ) {
    if ( !query.includes( '#' ) ) return;
    const url = siteLocation( query );
    if ( !url ) return;
    if ( url.pathname === '/' || url.pathname === '/index.html' ) return url.hash;

    // Preserve a section link from a reading view when the interactive page has it.
    if ( url.hash === '#papers' ) {
        const project = findProjectLink( query );
        if ( project ) return projectPapersLink( project );
    }
    if ( url.pathname === '/' + programPage ) return program + '?section=' + url.hash.slice( 1 );
    if ( url.pathname.startsWith( '/people/' ) && url.pathname.endsWith( '.html' ) ) {
        const person = findProfileLink( query );
        if ( person && url.pathname === '/' + profilePage( person ) )
            return profileLink( person ) + '?section=' + url.hash.slice( 1 );
    }

    // The alphabetical directory and the two yearly indexes use section links.
    const initial = /^#letter-([A-Z])$/.exec( url.hash )?.[ 1 ];
    if ( initial && [ '/people/', '/people/index.html' ].includes( url.pathname ) )
        return '#people/directory?initial=' + initial;
    const year = /^#year-(\d{4})$/.exec( url.hash )?.[ 1 ];
    if ( !year ) return;
    if ( url.pathname === '/bibliography.html' ) return '#publications?year=' + year;
    if ( [ '/news/', '/news/index.html' ].includes( url.pathname ) ) return '#news?year=' + year;
}

const total = ( n, noun ) => n + ' ' + noun + ( n === 1 ? '' : 's' );

// The URL identifies the search record. Its href can also point to a specific
// part of the record or keep the filters on a list. Only use known site paths.
export function pastedLink( index, query ) {
    const url = listHash( query );
    if ( !url ) return;
    const exact = index.find( ( entry ) => entry.url === url );
    if ( exact ) return exact;
    const [ path, search ] = url.split( '?' );
    if ( !search ) return;
    const params = new URLSearchParams( search );
    const page = index.find( ( entry ) => entry.url === path );
    const section = params.get( 'section' );
    if ( section && page?.person ) {
        const part = researchSections( page.person ).find( ( item ) => item.id === section );
        if ( part ) return { ...page, href: url, preview: () => part.title };
    }
    if ( section && page && path === program ) {
        const session = meeting.sessions.find( ( item ) => sessionId( item ) === section );
        if ( session ) return { ...page, href: url, preview: () => sessionText( session ) };
    }
    if ( page && ( path === lloydDemo.path || ( path === meshPath && params.has( 'mesh' ) ) ) )
        return { ...page, href: url };
    if (
        page &&
        search === 'cite' &&
        ( path.startsWith( '#publications/' ) || path.startsWith( '#people/dissertations/' ) )
    )
        return { ...page, href: url };

    const result = ( label, type, detail ) => ( {
        scope: path.slice( 1 ).split( '/' )[ 0 ],
        sectionPage: true,
        url: page?.url || url,
        href: url,
        label,
        type,
        preview: () => detail,
    } );

    let [ options, noun ] = lists.get( path ) || [];
    let label = page?.label;
    if ( path === '#publications/shared' ) {
        const { ids, area } = sharedList( params );
        if ( !ids.size ) return;
        label = area?.title || 'Shared reading list';
        options = readingCatalog( ids );
        noun = 'publication';
    } else if ( !page ) return;
    else if ( path.startsWith( '#projects/' ) ) {
        const project = findProjectLink( path );
        if ( !project ) return;
        options = projectCatalog( project );
        if ( !options.items.length ) return;
        noun = project.reading ? 'related publication' : 'publication';
    } else if (
        path === '#gallery' ||
        gallerySections.some( ( topic ) => path === '#gallery/' + topic.id )
    ) {
        const text = params.get( 'q' );
        if ( !text ) return;
        const groups = matchingGalleryGroups( path.split( '/' )[ 1 ], text );
        const count = groups.reduce( ( sum, group ) => sum + group.figures.length, 0 );
        return result( label, total( count, 'figure' ), filterSummary( text ) );
    }
    if ( !options ) return;
    const catalog = createCatalog( options, params );
    const sort =
        catalog.sort && options.sortOptions.find( ( item ) => item.key === catalog.sort )?.label;
    const summary = filterSummary( catalog.search, ...catalog.labels(), sort );
    if ( !summary && !params.has( 'page' ) && lists.has( path ) ) return;
    const rows = catalog.filter( catalog.find() );
    const count =
        options === imageCatalog
            ? imageCount( rows.map( ( row ) => row.item ) )
            : total( rows.length, noun );
    return result( label, count, summary );
}
