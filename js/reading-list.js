import { ref, shallowRef } from 'vue';
import { publicationById, publicationId } from './bibliography.js';

const key = 'cm3.reading-list';
export const savedIds = shallowRef( new Set() );
export const temporaryStorage = ref( false );

function readIds() {
    if ( temporaryStorage.value ) return;
    let stored;
    try {
        stored = window.localStorage.getItem( key );
    } catch {
        // The in-memory list still works when browser storage is disabled.
        temporaryStorage.value = true;
        return;
    }
    let ids;
    try {
        ids = JSON.parse( stored ?? '[]' );
    } catch {
        // Keep the last valid list. A later save or storage event can recover the record.
        return;
    }
    if ( !Array.isArray( ids ) ) return;
    // Keep IDs from newer versions of the site, even when this tab cannot display them.
    const unique = new Set();
    for ( const id of ids ) {
        if ( typeof id !== 'string' || !id ) continue;
        const paper = publicationById.get( id.toLowerCase() );
        unique.add( paper ? publicationId( paper ) : id );
    }
    return [ ...unique ];
}

function load( ids = readIds() ) {
    if ( ids ) savedIds.value = new Set( ids.filter( ( id ) => publicationById.has( id ) ) );
}

export function initReadingList() {
    load();
    function onStorage( event ) {
        if ( event.key === key || event.key === null ) load();
    }
    const events = new AbortController();
    window.addEventListener( 'storage', onStorage, { signal: events.signal } );
    window.addEventListener(
        'pageshow',
        ( event ) => {
            if ( event.persisted ) load();
        },
        { signal: events.signal },
    );
    return () => events.abort();
}

// Nearby papers can move when another tab edits the list before Undo.
function insertionIndex( ids, position ) {
    if ( !position ) return ids.length;
    const next = ids.indexOf( position.next );
    if ( next >= 0 ) return next;
    const previous = ids.indexOf( position.previous );
    return previous >= 0 ? previous + 1 : position.index;
}

// Apply just this paper's change. A storage event from another tab can still be in flight.
export async function setPaperSaved( id, save, position ) {
    function commit() {
        const ids = readIds() ?? [ ...savedIds.value ];
        const index = ids.indexOf( id );
        const alreadySaved = index >= 0;
        if ( alreadySaved === save ) {
            load( ids );
            return;
        }
        let removed;
        if ( save ) ids.splice( insertionIndex( ids, position ), 0, id );
        else {
            removed = { index, previous: ids[ index - 1 ], next: ids[ index + 1 ] };
            ids.splice( index, 1 );
        }
        if ( !temporaryStorage.value ) {
            try {
                window.localStorage.setItem( key, JSON.stringify( ids ) );
            } catch {
                temporaryStorage.value = true;
            }
        }
        load( ids );
        return removed;
    }

    // Serialize simultaneous edits on browsers that support Web Locks.
    try {
        if ( !temporaryStorage.value && window.navigator.locks )
            return await window.navigator.locks.request( key, commit );
    } catch ( error ) {
        if ( error.name !== 'SecurityError' ) throw error;
    }
    return commit();
}
