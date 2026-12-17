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

// Read inside the lock. Another tab can change the list before a storage event arrives.
async function editList( change ) {
    function commit() {
        const ids = readIds() ?? [ ...savedIds.value ];
        const before = JSON.stringify( ids );
        const result = change( ids );
        const after = JSON.stringify( ids );
        if ( !temporaryStorage.value && before !== after ) {
            try {
                window.localStorage.setItem( key, after );
            } catch {
                temporaryStorage.value = true;
            }
        }
        load( ids );
        return result;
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

export function setPaperSaved( id, save, position ) {
    return editList( ( ids ) => {
        const index = ids.indexOf( id );
        if ( save && index < 0 ) ids.splice( insertionIndex( ids, position ), 0, id );
        if ( save || index < 0 ) return;
        const removed = { index, previous: ids[ index - 1 ], next: ids[ index + 1 ] };
        ids.splice( index, 1 );
        return removed;
    } );
}

export function addPapers( papers ) {
    return editList( ( ids ) => {
        const known = new Set( ids );
        const before = ids.length;
        for ( const paper of papers ) {
            const id = publicationId( paper );
            if ( known.has( id ) ) continue;
            ids.push( id );
            known.add( id );
        }
        return ids.length - before;
    } );
}

export function movePaper( id, direction ) {
    return editList( ( ids ) => {
        const index = ids.indexOf( id );
        if ( index < 0 || Math.abs( direction ) !== 1 ) return;
        // Leave records known only to a newer version of the site in their original slots.
        let next = index + direction;
        while ( ids[ next ] && !publicationById.has( ids[ next ] ) ) next += direction;
        if ( ids[ next ] ) [ ids[ index ], ids[ next ] ] = [ ids[ next ], ids[ index ] ];
    } );
}
