import { publications } from '../data/publications.js';
import { dissertations } from '../data/dissertations.js';
import { projects, projectLink } from '../data/projects.js';
import { researchers } from '../data/people.js';
import { areas } from '../data/group.js';
import {
    journalName,
    preprintCitation,
    publicationById,
    publicationId,
    publicationText,
    thesisText,
} from './bibliography.js';
import { createCatalog } from './catalog.js';
import {
    parseCsl,
    referenceLines,
    resolveCsl,
    resolvePublicationTitle,
    resolveReference,
} from './references.js';
import { worksByPerson } from './publications.js';
import { fundedProjectCatalog } from './projects.js';

const titleOrder = new Intl.Collator( 'en', { sensitivity: 'base', numeric: true } );
const sortOptions = [
    { key: '', label: 'Newest first' },
    { key: 'oldest', label: 'Oldest first', compare: ( a, b ) => a.year - b.year },
    { key: 'title', label: 'Title (A–Z)', compare: ( a, b ) => titleOrder.compare( a.title, b.title ) },
];
export const publicationDecade = ( paper ) => Math.floor( paper.year / 10 ) * 10 + 's';
export const decades = [ ...new Set( publications.map( publicationDecade ) ) ].sort();
const journals = [ ...new Set( publications.map( journalName ).filter( Boolean ) ) ].sort(
    titleOrder.compare,
);
const publicationYears = [ ...new Set( publications.map( ( paper ) => String( paper.year ) ) ) ]
    .sort()
    .reverse();
const filters = [
    {
        key: 'collection',
        field: 'Collection',
        label: 'All publications',
        options: [
            [ 'selected', 'Representative works' ],
            [ 'book', 'Books' ],
            [ 'versions', 'Paper and preprint' ],
            [ 'unpublished', 'Preprints and submissions' ],
            [ 'forthcoming', 'Forthcoming' ],
        ],
        test: ( paper, key ) => {
            if ( key === 'versions' ) return Boolean( preprintCitation( paper ) );
            if ( key === 'unpublished' ) return [ 'Submitted', 'Preprint' ].includes( paper.status );
            if ( key === 'forthcoming' ) return paper.status === 'Forthcoming';
            return paper[ key ];
        },
    },
    {
        key: 'author',
        field: 'CM³ coauthor',
        label: 'All CM³ coauthors',
        options: researchers
            .filter( ( person ) => !person.leader && worksByPerson.has( person.id ) )
            .map( ( person ) => [ person.id, person.name ] )
            .sort( ( a, b ) => a[ 1 ].localeCompare( b[ 1 ] ) ),
        test: ( paper, id ) => worksByPerson.get( id ).includes( paper ),
    },
    {
        key: 'journal',
        field: 'Journal',
        label: 'All journals',
        options: journals.map( ( name ) => [ name, name ] ),
        test: ( paper, name ) => journalName( paper ) === name,
    },
    {
        key: 'year',
        field: 'Year or decade',
        label: 'All years',
        options: [ ...decades.slice().reverse(), ...publicationYears ].map( ( date ) => [ date, date ] ),
        test: ( paper, date ) => String( paper.year ) === date || publicationDecade( paper ) === date,
    },
];

const years = ( item ) => [ item.year ];
export const versionsLink = '#publications?collection=versions';
export const publicationCatalog = {
    items: publications,
    text: publicationText,
    lookup: resolveReference,
    filters,
    sortOptions,
};
export const dissertationCatalog = {
    items: dissertations,
    text: thesisText,
    years,
    lookup: resolveReference,
};

export function projectCatalog( project ) {
    const ids = new Set( project.papers || project.reading || [] );
    const items = publications.filter( ( paper ) => ids.has( publicationId( paper ) ) );
    return { items, text: publicationText, years, lookup: resolveReference };
}

export function readingCatalog( ids ) {
    const items = Array.from( ids, ( id ) => publicationById.get( id ) ).filter( Boolean );
    return { items, text: publicationText, lookup: resolveReference };
}

// Keep the selection in the fragment. Opening it never edits the reader's saved papers.
const sharedPath = '#publications/shared';
export const readingAreas = areas.filter( ( area ) => area.papers?.length );
export const areaListLink = ( area ) => sharedPath + '?area=' + area.id;
export function sharedListLink( papers ) {
    const params = new URLSearchParams();
    for ( const paper of papers ) params.append( 'id', publicationId( paper ) );
    return sharedPath + '?' + params;
}

export function sharedList( params ) {
    const area = !params.has( 'id' ) && readingAreas.find( ( item ) => item.id === params.get( 'area' ) );
    const ids = new Set();
    const missing = [];
    for ( const id of area?.papers || params.getAll( 'id' ) ) {
        const paper = publicationById.get( id.toLowerCase() );
        if ( paper ) ids.add( publicationId( paper ) );
        else missing.push( id );
    }
    return { ids, missing, area };
}

// Pasting a list uses the same selection and order as opening its link.
export function matchReferences( ...sources ) {
    const papers = new Set();
    const unmatched = [];
    const errors = [];
    let duplicates = 0;
    function collect( paper ) {
        if ( papers.has( paper ) ) duplicates++;
        else papers.add( paper );
    }
    function collectLine( line ) {
        // A link inside a note or abstract does not identify the record.
        const link = line.replace( /^https?:\/\/[^\s#]*/i, '' );
        if ( link.startsWith( sharedPath + '?' ) ) {
            const params = new URLSearchParams( link.slice( sharedPath.length + 1 ) );
            const { ids, missing } = sharedList( params );
            const catalog = createCatalog( readingCatalog( ids ), params );
            const matches = catalog.find();
            if ( !matches.length && !missing.length ) unmatched.push( line );
            for ( const id of missing ) unmatched.push( id || line );
            for ( const entry of matches ) collect( entry.item );
        } else {
            const paper = resolveReference( line ) || resolvePublicationTitle( line );
            if ( !paper || paper.person ) unmatched.push( line );
            else collect( paper );
        }
    }
    for ( const value of sources ) {
        const records = parseCsl( value );
        if ( records === undefined ) {
            for ( const line of referenceLines( value ) ) collectLine( line );
        } else if ( !records ) {
            errors.push( 'Check the JSON syntax. Use one citation or an array of citations.' );
        } else if ( !records.length ) {
            errors.push( 'The JSON array contains no citations.' );
        } else {
            for ( const [ index, item ] of records.entries() ) {
                const paper = resolveCsl( item );
                if ( paper && !paper.person ) collect( paper );
                else {
                    const source = [ item?.DOI, item?.URL, item?.id ].find(
                        ( v ) => typeof v === 'string' && v.trim(),
                    );
                    const title = typeof item?.title === 'string' && item.title.trim();
                    const label = [ title, source ].filter( Boolean ).join( ' · ' );
                    unmatched.push( label || 'CSL entry ' + ( index + 1 ) );
                }
            }
        }
    }
    const result = { papers: [ ...papers ], unmatched, duplicates };
    if ( errors.length ) result.error = errors.join( ' ' );
    return result;
}

// Rebuild the complete sequence from the list URL. Pagination only limits the list on screen.
export function recordsFromList( url, savedIds = [] ) {
    const [ path, query ] = url.split( '?' );
    let options;
    if ( path === '#publications' ) options = publicationCatalog;
    else if ( path === '#projects' ) options = fundedProjectCatalog;
    else if ( path === '#people/dissertations' ) options = dissertationCatalog;
    else if ( path === '#publications/saved' ) options = readingCatalog( savedIds );
    else if ( path === sharedPath )
        options = readingCatalog( sharedList( new URLSearchParams( query ) ).ids );
    else {
        const project = projects.find( ( item ) => projectLink( item ) === path );
        if ( !project ) return [];
        options = projectCatalog( project );
    }
    if ( !query || query === 'papers' ) return options.items;
    const catalog = createCatalog( options, new URLSearchParams( query ) );
    return catalog.filter( catalog.find() ).map( ( entry ) => entry.item );
}
