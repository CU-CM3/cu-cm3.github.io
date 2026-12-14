import { publications } from '../data/publications.js';
import { dissertations } from '../data/dissertations.js';
import { projects, projectLink } from '../data/projects.js';
import { researchers } from '../data/people.js';
import { publicationById, publicationId, publicationText, thesisText } from './bibliography.js';
import { createCatalog } from './catalog.js';
import { worksByPerson } from './publications.js';

const titleOrder = new Intl.Collator( 'en', { sensitivity: 'base', numeric: true } );
const sortOptions = [
    { key: '', label: 'Newest first' },
    { key: 'oldest', label: 'Oldest first', compare: ( a, b ) => a.year - b.year },
    { key: 'title', label: 'Title (A–Z)', compare: ( a, b ) => titleOrder.compare( a.title, b.title ) },
];
const filters = [
    {
        key: 'collection',
        field: 'Collection',
        label: 'All publications',
        options: [
            [ 'selected', 'Representative works' ],
            [ 'book', 'Books' ],
            [ 'unpublished', 'Preprints and submissions' ],
            [ 'forthcoming', 'Forthcoming' ],
        ],
        test: ( paper, key ) => {
            if ( key === 'unpublished' ) return [ 'Submitted', 'Preprint' ].includes( paper.status );
            if ( key === 'forthcoming' ) return paper.status === 'Forthcoming';
            return paper[ key ];
        },
    },
    {
        key: 'author',
        field: 'Coauthor',
        label: 'All coauthors',
        options: researchers
            .filter( ( person ) => !person.leader && worksByPerson.has( person.id ) )
            .map( ( person ) => [ person.id, person.name ] )
            .sort( ( a, b ) => a[ 1 ].localeCompare( b[ 1 ] ) ),
        test: ( paper, id ) => worksByPerson.get( id ).includes( paper ),
    },
];

const years = ( item ) => [ item.year ];
export const publicationCatalog = {
    items: publications,
    text: publicationText,
    years,
    filters,
    sortOptions,
};
export const dissertationCatalog = { items: dissertations, text: thesisText, years };

export function projectCatalog( project ) {
    const ids = new Set( project.papers || project.reading || [] );
    const items = publications.filter( ( paper ) => ids.has( publicationId( paper ) ) );
    return { items, text: publicationText, years };
}

export function readingCatalog( ids ) {
    const items = Array.from( ids, ( id ) => publicationById.get( id ) ).filter( Boolean );
    return { items, text: publicationText };
}

// Rebuild the complete sequence from the list URL. Pagination only limits the list on screen.
export function recordsFromList( url, savedIds = [] ) {
    const [ path, query ] = url.split( '?' );
    let options;
    if ( path === '#publications' ) options = publicationCatalog;
    else if ( path === '#people/dissertations' ) options = dissertationCatalog;
    else if ( path === '#publications/saved' ) options = readingCatalog( savedIds );
    else {
        const project = projects.find( ( item ) => projectLink( item ) === path );
        if ( !project ) return [];
        options = projectCatalog( project );
    }
    if ( !query || query === 'papers' ) return options.items;
    const catalog = createCatalog( options, new URLSearchParams( query ) );
    return catalog.filter( catalog.find() ).map( ( entry ) => entry.item );
}
