import { computed, h, onMounted, onUnmounted, shallowRef } from 'vue';
import { normalize } from './catalog.js';
import { dateText } from './dates.js';
import { readingLink } from './reading-links.js';
import { isSiteLink, site } from './urls.js';
export { imageUrl } from './urls.js';

// A print button can sit outside the catalog it expands, as on a project page.
export const preparingPrint = shallowRef( false );

// One pair of listeners covers all result rows, including those rendered only for print.
const browserPrinting = shallowRef( false );
export const printing = computed( () => browserPrinting.value || preparingPrint.value );

export function usePrintEvents() {
    const start = () => {
        browserPrinting.value = true;
    };
    const end = () => {
        browserPrinting.value = false;
    };
    onMounted( () => {
        window.addEventListener( 'beforeprint', start );
        window.addEventListener( 'afterprint', end );
    } );
    onUnmounted( () => {
        window.removeEventListener( 'beforeprint', start );
        window.removeEventListener( 'afterprint', end );
        end();
    } );
}

// PDF printers can discard fragments of the current document. Prefer a reading
// page. For a filter that requires the app, use its other public entry point.
export function printLink( url ) {
    if ( !printing.value || !url?.startsWith( '#' ) ) return url;
    const app = globalThis.location?.pathname?.endsWith( '/index.html' ) ? site : site + 'index.html';
    return readingLink( url, site, app );
}

export function downloadText( filename, type, content ) {
    const anchor = document.createElement( 'a' );
    const file = URL.createObjectURL( new Blob( [ content ], { type: type + ';charset=utf-8' } ) );
    anchor.href = file;
    anchor.download = filename;
    anchor.click();
    // Leave the object URL available until the browser starts the download.
    setTimeout( () => URL.revokeObjectURL( file ), 1000 );
}

function props( classNameOrProps ) {
    if ( typeof classNameOrProps === 'string' )
        return classNameOrProps ? { class: classNameOrProps } : null;
    return classNameOrProps;
}

export function element( tag, classNameOrProps, ...children ) {
    return h(
        tag,
        props( classNameOrProps ),
        children.flat( Infinity ).filter( ( child ) => child != null && child !== false ),
    );
}

export function link( label, url, classNameOrProps ) {
    if ( !isSiteLink( url ) ) return element( 'span', classNameOrProps, label );
    return element( 'a', { ...props( classNameOrProps ), href: url }, label );
}

export const SafeLink = ( { href }, { slots } ) => link( slots.default?.(), href );
SafeLink.props = [ 'href' ];

export const copy = ( text ) => element( 'p', '', text );
export const groupLinks = ( links ) =>
    element(
        'ul',
        'links',
        links.map( ( [ label, url ] ) => element( 'li', '', link( label, printLink( url ) ) ) ),
    );

export const LinkList = ( { links } ) => groupLinks( links );

export function dateLabel( date ) {
    if ( !date ) return null;
    return element( 'time', { datetime: date }, dateText( date ) );
}

export const DateLabel = ( { date } ) => dateLabel( date );

// Compare normalized words but keep punctuation, accents and spelling in the source.
export function SearchText( { text, query } ) {
    const terms = normalize( query ).split( ' ' ).filter( Boolean );
    if ( !terms.length ) return text;
    return text
        .split(
            /(\bnon[\p{Pd}\s]+local[\p{L}\p{M}]*|[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{N}\p{M}]+)*)/iu,
        )
        .map( ( part, index ) => {
            if ( index % 2 === 0 ) return part;
            const word = normalize( part );
            const match = terms.some( ( term ) =>
                term.length === 1 ? term === word : word.startsWith( term ),
            );
            return match ? h( 'mark', part ) : part;
        } );
}

export const viewerRequest = shallowRef( null );
export const loadedViewerImage = shallowRef( null );

export function openViewer( images, index = 0 ) {
    const photos = images.map( ( [ file, caption, full, source ] ) => ( { file, caption, full, source } ) );
    viewerRequest.value = { photos, index };
}

export function openPortrait( person, portraits ) {
    const index = portraits?.findIndex( ( entry ) => entry.image === person.image ) ?? -1;
    const list = index < 0 ? [ person ] : portraits;
    const photos = list.map( ( portrait ) => ( {
        file: portrait.image,
        caption: portrait.name,
        portrait,
    } ) );
    viewerRequest.value = { photos, index: Math.max( 0, index ), directory: index >= 0 };
}

// Reuse the previous list entry. Direct visits only show a link if the page supplies a path.
export function backToList( path, label ) {
    const { from, fromLabel, fromSearch } = history.state || {};
    if ( !path && ( !from || !fromLabel ) ) return null;
    const fallback = from?.includes( '?' ) ? 'Back to results' : label;
    const text = fromLabel && ( fromSearch || from !== path ) ? fromLabel : fallback;
    return link( '← ' + text, from || path, {
        class: 'back',
        onClick: from
            ? ( event ) => {
                  if ( event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ) return;
                  event.preventDefault();
                  history.back();
              }
            : undefined,
    } );
}

export const BackLink = ( { path, label } ) => backToList( path, label );
