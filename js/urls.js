// Printed records and feed entries need public URLs even when the build runs locally.
export const site = 'https://cu-cm3.github.io/';
const siteHost = new URL( site ).host;

export const profileLink = ( person ) => '#people/' + person.id;
export const profilePage = ( person ) => 'people/' + person.id + '.html';
export const projectPage = ( project ) => 'projects/' + project.id + '.html';

// The ZIP is a production artifact. The development server has no built archive.
export const offlineEdition = import.meta.env?.PROD && import.meta.env.OFFLINE_EDITION;

// Use the same URL rules for the website and the RSS feed.
export const isSiteLink = ( url ) => /^(?:https?:\/\/|#|mailto:|tel:)/i.test( url );

// Keep the source records intact and filter news links by destination.
const hiddenNewsHosts = new Set( [ 'cm3.apam.columbia.edu', 'web.archive.org', 'www.alphaxiv.org' ] );

export function isNewsLink( href ) {
    return isSiteLink( href ) && !hiddenNewsHosts.has( new URL( href, site ).hostname );
}

export const showImageSource = ( source ) => isNewsLink( source?.href );

export const imageUrl = ( path ) => 'img/' + path.split( '/' ).map( encodeURIComponent ).join( '/' );

// A visitor can copy a link from the app, the directory or a reading page.
// Only resolve our own paths. An unrelated site can also have a /people/ page.
export function siteLocation( query ) {
    const text = query.trim();
    if ( !text || /\s/.test( text ) ) return;
    let url;
    try {
        url = new URL(
            text === siteHost || text.startsWith( siteHost + '/' ) ? 'https://' + text : text,
            site,
        );
    } catch {
        return;
    }
    if ( url.origin !== globalThis.location?.origin && url.host !== siteHost ) return;
    if ( !/^https?:$/.test( url.protocol ) ) return;
    if ( url.username || url.password ) return;
    return url;
}

export function readingId( query, section ) {
    if ( !query.includes( section + '/' ) ) return;
    const url = siteLocation( query );
    if ( !url ) return;
    const path = url.pathname.slice( 1 );
    const fragment = url.hash.slice( 1 ).split( '?' )[ 0 ];
    if ( !path || path === 'index.html' ) {
        if ( fragment.startsWith( section + '/' ) ) return fragment.slice( section.length + 1 );
    } else if ( path === section + '/' || path === section + '/index.html' ) {
        return fragment;
    } else if ( path.startsWith( section + '/' ) ) {
        return path.slice( section.length + 1 ).replace( /\.html$/, '' );
    }
}
