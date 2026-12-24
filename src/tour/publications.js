import { publications } from '../../data/publications.js';
import {
    byline,
    journalName,
    publicationById,
    publicationId,
    publicationLink,
    venue,
} from '../../js/bibliography.js';
import { publicationCatalog, recordsFromList } from '../../js/publication-lists.js';
import { searchSequence } from '../../js/search.js';

const pages = new Map( publications.map( ( paper, page ) => [ paper, page ] ) );
export function publicationIndex( id ) {
    return pages.get( publicationById.get( id?.toLowerCase() ) );
}

// Keep the order of the source list. In a saved or alphabetical list,
// papers from the same year can appear in different parts of the book.
export function publicationCollection( papers ) {
    const first = new Map();
    const indices = papers.map( ( paper ) => {
        const page = pages.get( paper );
        if ( !first.has( paper.year ) ) first.set( paper.year, page );
        return page;
    } );
    const years = Array.from( first, ( [ year, page ] ) => ( { year, page } ) );
    return { indices, years };
}
export const fullBibliography = publicationCollection( publications );
export const years = fullBibliography.years;

// The cards follow the public bibliography. A saved list or a search
// can have a different order, so it stays at the reading desk.
export const yearPages = new Map( years.map( ( { year } ) => [ year, [] ] ) );
for ( const [ page, paper ] of publications.entries() ) yearPages.get( paper.year ).push( page );

function cardSource( paper ) {
    return (
        journalName( paper ) ||
        paper.booktitle ||
        paper.venue?.split( /, \d/ )[ 0 ] ||
        paper.publisher ||
        paper.status ||
        ( paper.arxiv ? 'arXiv ' + paper.arxiv : '' )
    );
}

export function indexCards( page ) {
    const { year } = publications[ page ];
    const pages = yearPages.get( year );
    const index = pages.indexOf( page );
    const first = index - ( index % 4 );
    return {
        year,
        index,
        total: pages.length,
        previous: pages[ first - 4 ],
        next: pages[ first + 4 ],
        items: pages.slice( first, first + 4 ).map( ( id, i ) => ( {
            page: id,
            number: first + i + 1,
            selected: id === page,
            title: publications[ id ].title,
            authors: byline( publications[ id ] ),
            source: cardSource( publications[ id ] ),
        } ) ),
    };
}

export const savedList = '#publications/saved';

// Name a single filter on the desk. Keep the link to the complete
// query, including the sort order, in the guide.
function filterLabel( query ) {
    const params = new URLSearchParams( query );
    if ( params.get( 'q' )?.trim() ) return;
    const labels = [];
    for ( const { key, options } of publicationCatalog.filters ) {
        const value = params.get( key );
        if ( !value ) continue;
        const option = options.find( ( [ id ] ) => id === value );
        if ( option ) labels.push( option[ 1 ] );
    }
    if ( labels.length === 1 ) return labels[ 0 ];
}

// Use the same search, sort order and stable IDs as the page. A shared
// list is independent of the visitor's own bookmarks.
export function publicationList( path, savedIds ) {
    const [ address, query ] = path.split( '?' );
    const saved = address === savedList;
    const shared = address === '#publications/shared';
    const project = address.startsWith( '#projects/' );
    if ( !saved && !shared && !project && !( address === '#publications' && query ) ) return;
    const papers = recordsFromList( path, savedIds );
    if ( !papers.length ) return;
    if (
        !saved &&
        !shared &&
        papers.length === publications.length &&
        papers.every( ( paper, i ) => paper === publications[ i ] )
    )
        return;
    let name = 'Publication results';
    if ( saved )
        name = new URLSearchParams( query ).get( 'q' )?.trim() ? 'Saved results' : 'Reading list';
    if ( shared ) name = 'Shared list';
    if ( project ) name = 'Project papers';
    const label = address === '#publications' ? filterLabel( query ) : undefined;
    return { path, name, label, saved, ...publicationCollection( papers ) };
}

// A list opens at the first result. A publication reached through the
// list opens on its own page, with the same neighbors as on the site.
export function openPublication( id, path = '', savedIds, origin ) {
    const page = publicationIndex( id );
    if ( page === undefined ) {
        const collection = publicationList( path, savedIds );
        return { page: collection?.indices[ 0 ], collection };
    }
    if ( origin?.fromSearch && origin.searchQuery?.trim() ) {
        const items = searchSequence( publications, publicationLink, origin.searchQuery );
        if ( items.includes( publications[ page ] ) )
            return {
                page,
                collection: { name: 'Search results', ...publicationCollection( items ) },
            };
    } else if ( origin?.from && !origin.fromSearch ) {
        const collection = publicationList( origin.from, savedIds );
        if ( collection?.indices.includes( page ) ) return { page, collection };
    }
    return { page };
}

// Keep the order of the bibliography. The two outer bays have five rows
// each. If the collection grows, the last shelf holds the remaining years.
export const shelves = [];
export const featuredPage = Math.max(
    0,
    publications.findIndex( ( paper ) => paper.featured ),
);
for ( const { page, year } of years ) {
    const last = shelves.at( -1 );
    if ( !last || ( shelves.length < 10 && year < 5 * Math.floor( last.end / 5 ) ) )
        shelves.push( { start: year, end: year, page } );
    else last.start = year;
}

// Send a single spread to the renderer. The guide keeps the full record,
// including its stable publication link and reading-list ID.
export function publicationPage( page, savedIds, collection = fullBibliography ) {
    const paper = publications[ page ];
    const { indices } = collection;
    const position = collection === fullBibliography ? page : indices.indexOf( page );
    const { year, title, arxiv, status } = paper;
    const source =
        venue( paper ) || [ arxiv ? 'arXiv ' + arxiv : status, year ].filter( Boolean ).join( ', ' );
    return {
        page,
        folio: position + 1,
        total: indices.length,
        previous: indices[ position - 1 ],
        next: indices[ position + 1 ],
        year,
        title,
        authors: byline( paper ),
        source,
        saved: Boolean( savedIds?.has( publicationId( paper ) ) ),
        shelf: shelves.findIndex( ( shelf ) => year >= shelf.start && year <= shelf.end ),
    };
}
