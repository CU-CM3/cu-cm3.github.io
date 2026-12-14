// Printed records and feed entries need public URLs even when the build runs locally.
export const site = 'https://cu-cm3.github.io/';

// Use the same URL rules for the website and the RSS feed.
export const isSiteLink = ( url ) => /^(?:https?:\/\/|#|mailto:|tel:)/i.test( url );

// Keep the source records intact and filter news links by destination.
const hiddenNewsHosts = new Set( [ 'cm3.apam.columbia.edu', 'web.archive.org', 'www.alphaxiv.org' ] );

export function isNewsLink( href ) {
    return isSiteLink( href ) && !hiddenNewsHosts.has( new URL( href, site ).hostname );
}

export const showImageSource = ( source ) => isNewsLink( source?.href );

export const imageUrl = ( path ) => 'img/' + path.split( '/' ).map( encodeURIComponent ).join( '/' );
