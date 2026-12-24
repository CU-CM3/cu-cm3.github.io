import { news } from '../../data/news.js';
import { createCatalog } from '../../js/catalog.js';
import { dateText } from '../../js/dates.js';
import { newsCatalog, newsLink, storiesFromList } from '../../js/news-archive.js';
import { newsPreview } from '../../js/news-preview.js';
import { searchSequence } from '../../js/search.js';

// A position belongs to its list. Changing a filter can change the number
// of the current story or seminar.
export function archiveEntry( group, index = 0, photo = group.photos?.[ index ] ?? 0 ) {
    return { group, index, item: group.items[ index ], photo };
}

export function advanceEntry( { group, index }, step ) {
    const size = group.items.length;
    return archiveEntry( group, ( index + size + step ) % size );
}

export function changeGroup( entry, group ) {
    const index = group.items.indexOf( entry.item );
    return index < 0 ? archiveEntry( group ) : archiveEntry( group, index, entry.photo );
}

// Both displays use the same order, labels and filters as the corresponding
// page. A short list of choices is enough to browse without a text keyboard.
export function archiveGroups( source, all ) {
    const groups = [ { label: all, items: source.items } ];
    const catalog = createCatalog( source, new URLSearchParams() );
    const rows = catalog.find();
    for ( const { key, field, options } of catalog.selectors ) {
        for ( const [ value, label ] of options ) {
            const items = catalog.filter( rows, { [ key ]: value } ).map( ( row ) => row.item );
            if ( items.length ) groups.push( { section: field, key, value, label, items } );
        }
    }
    return groups;
}

// A search or a combination of filters can produce a list of its own.
export function searchEntry( groups, params, items, label, current = items[ 0 ] ) {
    const index = items.indexOf( current );
    if ( index < 0 ) return;
    const match = groups.find(
        ( group ) =>
            ( group === groups[ 0 ] || params.get( group.key ) === group.value ) &&
            group.items.length === items.length &&
            group.items.every( ( item, i ) => item === items[ i ] ),
    );
    return archiveEntry( match || { label, items }, index );
}

export function archiveList( groups, entry ) {
    if ( entry && !groups.includes( entry.group ) ) groups = [ entry.group, ...groups ];
    return { entry, groups };
}

const newsGroups = archiveGroups( newsCatalog, 'All stories' );
export const latestStory = archiveEntry( newsGroups[ 0 ] );

export function storiesAbout( id ) {
    return newsGroups.find( ( group ) => group.key === 'person' && group.value === id );
}

function photoIndex( item, file ) {
    return Math.max(
        0,
        item.images.findIndex( ( image ) => image[ 0 ] === file ),
    );
}

// A wall display may contain only part of a story's gallery. Match the
// photograph itself, since the order can differ on the monitor.
export function storyOnScreen( item, file ) {
    return archiveEntry( latestStory.group, news.indexOf( item ), photoIndex( item, file ) );
}

// Match the order of the article's Previous and Next links. A direct link
// or a story no longer in its source list opens in the full archive.
function storyResult( { from = '', fromSearch, searchQuery }, story ) {
    const [ path, query ] = from.split( '?' );
    const params = new URLSearchParams( fromSearch ? '' : query );
    if ( !fromSearch && path.startsWith( '#people/' ) )
        params.set( 'person', path.slice( '#people/'.length ) );
    const items = fromSearch ? searchSequence( news, newsLink, searchQuery ) : storiesFromList( from );
    const label = fromSearch ? 'Search results' : 'News results';
    const entry = searchEntry( newsGroups, params, items, label, story );
    const text = fromSearch ? searchQuery : params.get( 'q' );
    if ( !entry || !text ) return entry;
    // A caption can be the reason for a match. Start each story at the
    // same photograph that appears in its search result.
    const photos = items.map( ( item ) =>
        item.images.length > 1 ? photoIndex( item, newsPreview( item, text )?.image ) : 0,
    );
    return photos.some( Boolean ) ? archiveEntry( { label, items, photos }, entry.index ) : entry;
}

export function openNews( id, path = '', saved, origin ) {
    let entry = saved;
    if ( !entry ) {
        const index = news.findIndex( ( item ) => item.id === id );
        if ( index >= 0 )
            entry =
                storyResult( origin || {}, news[ index ] ) ?? archiveEntry( latestStory.group, index );
        else if ( id === 'images' || path.startsWith( '#news?' ) ) entry = storyResult( { from: path } );
    }
    return archiveList( newsGroups, entry );
}

// Pass the current headline and one photograph to the monitor. Keep
// the article, credits and original image links in the guide.
export function newsDisplay( { group, index, item, photo } ) {
    return {
        title: item.title,
        date: dateText( item.date ),
        file: item.images[ photo ]?.[ 0 ],
        photo,
        count: item.images.length,
        number: index + 1,
        total: group.items.length,
    };
}
