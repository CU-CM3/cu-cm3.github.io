import { h, shallowRef } from 'vue';
import { dateText } from './dates.js';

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
    if ( !/^(https?:\/\/|#|mailto:|tel:)/i.test( url ) )
        return element( 'span', classNameOrProps, label );
    return element( 'a', { ...props( classNameOrProps ), href: url }, label );
}

export const SafeLink = ( { href }, { slots } ) => link( slots.default?.(), href );
SafeLink.props = [ 'href' ];

export const imageUrl = ( path ) => 'img/' + path.split( '/' ).map( encodeURIComponent ).join( '/' );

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

export const viewerRequest = shallowRef( null );

export function openViewer( photos, index = 0 ) {
    viewerRequest.value = { photos, index };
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
