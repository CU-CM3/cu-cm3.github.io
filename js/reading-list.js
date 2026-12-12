import { ref, shallowRef } from 'vue';
import { publicationById } from './bibliography.js';

const key = 'cm3.reading-list';
export const savedIds = shallowRef( new Set() );
export const temporaryStorage = ref( false );

function load() {
    let stored;
    try {
        stored = localStorage.getItem( key );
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
    if ( Array.isArray( ids ) ) savedIds.value = new Set( ids.filter( ( id ) => publicationById.has( id ) ) );
}

export function initReadingList() {
    load();
    function onStorage( event ) {
        if ( !temporaryStorage.value && ( event.key === key || event.key === null ) ) load();
    }
    window.addEventListener( 'storage', onStorage );
    return () => window.removeEventListener( 'storage', onStorage );
}

export function storeReadingList( ids ) {
    savedIds.value = new Set( ids );
    if ( !temporaryStorage.value ) {
        try {
            localStorage.setItem( key, JSON.stringify( [ ...savedIds.value ] ) );
        } catch {
            temporaryStorage.value = true;
        }
    }
}
