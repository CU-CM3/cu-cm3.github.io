import { h, shallowRef } from 'vue';
import { normalize } from './catalog.js';
import { dateText } from './dates.js';
import { isSiteLink } from './urls.js';
export { imageUrl } from './urls.js';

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
        links.map( ( [ label, url ] ) => element( 'li', '', link( label, url ) ) ),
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
    return text.split( /([\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{N}\p{M}]+)*)/u ).map( ( part, index ) => {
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
