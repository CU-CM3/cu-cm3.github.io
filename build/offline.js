import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { NodeTypes, parse } from '@vue/compiler-dom';
import { MagicString } from 'vue/compiler-sfc';
import { zipSync } from 'fflate';
import { site } from '../js/urls.js';

export const offlineFile = 'cm3-offline.zip';
const mediaTypes = {
    '.bib': 'application/x-bibtex',
    '.csv': 'text/csv',
    '.json': 'application/json',
    '.ris': 'application/x-research-info-systems',
};
const instructions = `CM³ at Columbia University
Computational Mathematics and Multiscale Modeling

Open index.html in a browser. Keep all folders together.
Use the links at the top to move between sections.
Use your browser’s Find command to search the current page.

The bibliography lists publications and doctoral dissertations.
Citation files include only records with enough information to cite.
You can also open the citation files directly from the extracted folders.
The works folder contains individual citations.
The projects and research folders contain selected citations.

You need internet access for external links and the interactive website.
Visit ${site} for filters, saved reading lists and interactive figures.

The LICENSE file and the licenses folder contain the supplied notices.
`;

// Resolve links relative to a document, then write explicit index.html filenames.
// Some existing image filenames contain literal percent signs.
function fileName( url ) {
    const name = decodeURIComponent( url.pathname.slice( 1 ) );
    if ( name.startsWith( '/' ) || name.includes( '\\' ) || name.split( '/' ).includes( '..' ) )
        throw new Error( 'Invalid local path ' + url.pathname );
    return !name || name.endsWith( '/' ) ? name + 'index.html' : name;
}

function offlinePage( page, source, asset, links ) {
    const html = new MagicString( source );
    const base = new URL( page, site );
    const ids = new Set();
    function replace( node, value = '' ) {
        html.overwrite( node.loc.start.offset, node.loc.end.offset, value );
    }

    function setAttribute( prop, value ) {
        const escaped = value.replaceAll( '&', '&amp;' ).replaceAll( '"', '&quot;' );
        replace( prop, prop.name + '="' + escaped + '"' );
    }

    function visit( node ) {
        if ( node.type !== NodeTypes.ELEMENT ) return;
        const attr = Object.fromEntries( node.props.map( ( prop ) => [ prop.name, prop ] ) );
        const value = ( key ) => attr[ key ]?.value?.content;
        const classes = value( 'class' )?.split( /\s+/ );
        const rel = value( 'rel' );
        if ( node.tag === 'script' || rel === 'modulepreload' ) return replace( node );
        if ( classes?.includes( 'load-status' ) ) {
            return replace(
                node,
                '<div class="wrap load-status"><p>Offline edition · <a href="' +
                    site +
                    '">Open the interactive site online</a></p></div>',
            );
        }
        if ( value( 'id' ) ) {
            if ( ids.has( value( 'id' ) ) )
                throw new Error( 'Duplicate ID in ' + page + ' #' + value( 'id' ) );
            ids.add( value( 'id' ) );
        }
        if ( attr.crossorigin ) replace( attr.crossorigin );
        const key = node.tag === 'img' ? 'src' : 'href';
        const target = value( key );
        const url = target && rel !== 'canonical' ? new URL( target, base ) : null;
        if ( url && url.origin !== base.origin && node.tag !== 'a' )
            throw new Error( 'External resource in ' + page );

        if ( url?.origin === base.origin ) {
            const file = fileName( url );
            // Remove links that require the app, and the edition's own download button.
            if (
                file === offlineFile ||
                ( file === 'index.html' && url.hash && classes?.includes( 'arrow' ) )
            )
                return replace( node );

            const path = posix.relative( posix.dirname( page ), file );
            let href = path.split( '/' ).map( encodeURIComponent ).join( '/' ) + url.hash;
            if ( file.endsWith( '.html' ) ) {
                links.push( [ page, file, decodeURIComponent( url.hash.slice( 1 ) ) ] );
                if ( target.startsWith( '#' ) ) href = target;
            } else {
                const bytes = asset( file );
                if ( attr.download ) {
                    // Browsers can ignore download on a file URL. Keep a separate copy
                    // on disk for reference managers and use the same bytes in the link.
                    const type = mediaTypes[ posix.extname( file ) ];
                    if ( !type ) throw new Error( 'Unknown download type for ' + file );
                    href = 'data:' + type + ';charset=utf-8;base64,' + bytes.toString( 'base64' );
                    setAttribute( attr.download, posix.basename( file ) );
                }
            }
            if ( target !== href ) setAttribute( attr[ key ], href );
        }
        for ( const child of node.children ) visit( child );
    }

    for ( const child of parse( source, { parseMode: 'html' } ).children ) visit( child );
    const output = html.toString().replace( /<div class="reader-actions">\s*<\/div>/g, '' );
    return { html: output, ids };
}

// Reuse the files from this build. No application code, network requests or
// local web server are needed to read the extracted pages.
export function writeOfflineEdition( directory, pages ) {
    const files = new Map();
    const ids = new Map();
    const links = [];
    const read = ( name ) => readFileSync( join( directory, name ) );
    const asset = ( name ) => {
        if ( !files.has( name ) ) files.set( name, read( name ) );
        return files.get( name );
    };

    for ( const page of pages ) {
        const record = offlinePage( page, read( page ).toString(), asset, links );
        files.set( page, Buffer.from( record.html ) );
        ids.set( page, record.ids );
    }
    for ( const [ page, target, id ] of links ) {
        if ( !ids.has( target ) || ( id && !ids.get( target ).has( id ) ) )
            throw new Error( 'Broken link in ' + page + ' to ' + target + ( id ? '#' + id : '' ) );
    }

    // Local font files are subject to origin restrictions in some browsers.
    // Embed them once in a shared stylesheet.
    const fonts = new Set();
    for ( const [ name, bytes ] of files ) {
        if ( !name.endsWith( '.css' ) ) continue;
        const base = new URL( name, site );
        const css = bytes.toString();
        const style = css.replace( /@font-face\s*\{[^}]*\}/g, ( rule ) => {
            fonts.add(
                rule.replace( /url\(["']?([^"')]+\.woff2)["']?\)/g, ( _, src ) => {
                    const data = read( fileName( new URL( src, base ) ) );
                    return 'url(data:font/woff2;base64,' + data.toString( 'base64' ) + ')';
                } ),
            );
            return '';
        } );
        // CSS can also refer to local files that do not occur in the HTML.
        for ( const [ , src ] of style.matchAll( /url\(["']?([^"')]+)["']?\)/g ) ) {
            if ( src.startsWith( 'data:' ) ) continue;
            const url = new URL( src, base );
            if ( url.origin !== base.origin ) throw new Error( 'External resource in ' + name );
            asset( fileName( url ) );
        }
        if ( style !== css ) files.set( name, Buffer.from( '@import "./fonts.css";\n' + style ) );
    }
    files.set( 'assets/fonts.css', Buffer.from( [ ...fonts ].join( '\n' ) ) );
    files.set( 'Read me.txt', Buffer.from( instructions ) );
    asset( 'LICENSE' );
    for ( const file of readdirSync( join( directory, 'licenses' ) ).sort() ) asset( 'licenses/' + file );

    const entries = {};
    for ( const [ path, bytes ] of files ) {
        const compressed = /\.(webp|png|jpg)$/i.test( path );
        entries[ 'CM3/' + path ] = [ bytes, { level: compressed ? 0 : 6 } ];
    }
    // A fixed local date gives identical archives for identical inputs.
    const zip = zipSync( entries, { mtime: new Date( 1980, 0, 1 ) } );
    writeFileSync( join( directory, offlineFile ), zip );
}
