import { publications } from '../data/publications.js';
import { publicationId } from './bibliography.js';
import { element as el, link, backToList } from './ui.js';

const key = 'cm3.reading-list';
const papers = new Map( publications.map( ( p ) => [ publicationId( p ), p ] ) );
let saved = new Set();
let temporary = false;

function load() {
    try {
        const ids = JSON.parse( localStorage.getItem( key ) || '[]' );
        saved = new Set( Array.isArray( ids ) ? ids.filter( ( id ) => papers.has( id ) ) : [] );
    } catch {
        // The in-memory list still works when browser storage is disabled.
        temporary = true;
    }
}

function updateButton( button ) {
    const selected = saved.has( button.dataset.save );
    button.setAttribute( 'aria-pressed', String( selected ) );
    button.textContent = selected ? 'Saved' : 'Save';
    button.title = selected ? 'Remove from reading list' : 'Save to reading list';
}

function sync() {
    document.querySelectorAll( '[data-save]' ).forEach( updateButton );
    for ( const count of document.querySelectorAll( '.reading-count' ) ) count.textContent = saved.size;
}

export function initReadingList() {
    load();
    window.addEventListener( 'storage', ( event ) => {
        if ( temporary || ( event.key !== key && event.key !== null ) ) return;
        load();
        sync();
        document.querySelector( '.reading-list' )?.dispatchEvent( new Event( 'listchange' ) );
    } );
}

function store( ids ) {
    saved = new Set( ids );
    if ( !temporary ) {
        try {
            localStorage.setItem( key, JSON.stringify( [ ...saved ] ) );
        } catch {
            temporary = true;
        }
    }
    sync();
}

export function readingLink() {
    return link(
        [ 'Reading list (', el( 'span', 'reading-count', saved.size ), ')' ],
        '#publications/saved',
        'reading-link',
    );
}

export function saveControl( paper ) {
    const id = publicationId( paper );
    const button = el( 'button', 'save-paper' );
    button.dataset.save = id;
    button.setAttribute( 'aria-label', 'Save ' + paper.title + ' to reading list' );
    const notice = el( 'span', 'save-status' );
    notice.setAttribute( 'role', 'status' );
    updateButton( button );
    button.onclick = () => {
        if ( saved.has( id ) ) saved.delete( id );
        else saved.add( id );
        store( saved );
        notice.textContent = temporary ? 'Changes last until you reload this tab.' : '';
    };
    return el( 'span', 'save-control', button, link( 'Reading list', '#publications/saved' ), notice );
}

export function readingList( row, download ) {
    const back = backToList( '#publications', 'All publications' );
    const title = el( 'h1', '', 'Reading list' );
    const note = el( 'p' );
    const notice = el( 'div', 'reading-notice' );
    notice.setAttribute( 'role', 'status' );
    const results = el( 'div' );
    const page = el( 'div', 'wrap page reading-list', back, title, note, notice, results );

    function show() {
        note.textContent = temporary
            ? 'Browser storage is unavailable. Changes last until you reload this tab.'
            : 'This browser stores your list on this device. Papers appear in the order you saved them.';
        const items = [ ...saved ].map( ( id ) => papers.get( id ) );
        if ( !items.length ) {
            results.replaceChildren(
                el( 'p', 'empty', 'Select Save under a publication to add it here.' ),
                link( 'Browse publications', '#publications', 'arrow' ),
            );
            return;
        }
        const count = items.length + ( items.length === 1 ? ' publication' : ' publications' );
        results.replaceChildren(
            el( 'div', 'result-info', el( 'span', '', count ), download( items, 'cm3-reading-list' ) ),
            el(
                'div',
                'entries',
                items.map( ( paper, index ) => {
                    const remove = el( 'button', 'remove-paper', 'Remove' );
                    remove.setAttribute(
                        'aria-label',
                        'Remove ' + paper.title + ' from reading list',
                    );
                    remove.onclick = () => {
                        const ids = [ ...saved ];
                        store( ids.filter( ( id ) => id !== publicationId( paper ) ) );
                        show();
                        const undo = el( 'button', '', 'Undo' );
                        notice.replaceChildren( 'Publication removed. ', undo );
                        undo.onclick = () => {
                            store( ids );
                            notice.replaceChildren();
                            show();
                            results.querySelectorAll( '.remove-paper' )[ index ].focus();
                        };
                        const buttons = results.querySelectorAll( '.remove-paper' );
                        (
                            buttons[ index ] ||
                            buttons[ index - 1 ] ||
                            results.querySelector( 'a' )
                        ).focus();
                    };
                    return row( paper, 'h2', remove );
                } ),
            ),
        );
    }
    page.addEventListener( 'listchange', () => {
        notice.replaceChildren();
        show();
    } );
    show();
    return page;
}
