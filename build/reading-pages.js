import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { readingLink } from '../js/reading-links.js';
import { imageUrl, isSiteLink, site } from '../js/urls.js';

const sections = [
    [ 'Research', 'research/' ],
    [ 'People', 'people/' ],
    [ 'Bibliography', 'bibliography.html' ],
    [ 'News', 'news/' ],
    [ 'Seminars', 'seminars/' ],
];

// Reading pages link to one another without a client router.
export function readingHeader( current, root = '../' ) {
    const links = sections.map( ( [ label, path ] ) => {
        const inSection =
            current.startsWith( path ) ||
            ( path === 'research/' && current.startsWith( 'projects/' ) ) ||
            ( path === 'bibliography.html' && current.startsWith( 'works/' ) );
        const active = current === path ? 'page' : inSection ? 'location' : null;
        return h( 'a', { href: root + path, 'aria-current': active }, label );
    } );
    return renderToString(
        h( 'header', [
            h( 'div', { class: 'wrap navbar reader-navbar' }, [
                h(
                    'a',
                    {
                        class: 'brand',
                        href: root,
                        'aria-label': 'CM³ at Columbia University, home',
                    },
                    [
                        h( 'img', {
                            width: 47,
                            height: 49,
                            src: root + 'img/cm3.svg',
                            alt: '',
                            loading: current ? undefined : 'lazy',
                        } ),
                        h( 'span', 'CM³' ),
                        h( 'span', { class: 'university' }, 'Columbia University' ),
                    ],
                ),
                h( 'nav', { class: 'reading-nav', 'aria-label': 'Reading views' }, links ),
            ] ),
        ] ),
    );
}

// Section data uses the interactive routes. All reading views resolve them alike.
export function readingList( links ) {
    return h(
        'ul',
        { class: 'links' },
        links.map( ( [ label, url ] ) =>
            h( 'li', [ isSiteLink( url ) ? h( 'a', { href: readingLink( url, '../' ) }, label ) : label ] ),
        ),
    );
}

export async function readingPage( template, section, path, metadata, content ) {
    const header = await readingHeader( path );
    const head = await renderToString( metadata );
    const body = await renderToString( content );
    return template
        .replace( '<!-- reading header -->', () => header )
        .replace( '<!-- ' + section + ' metadata -->', () => head )
        .replace( '<!-- ' + section + ' content -->', () => body );
}

export function readingMetadata( { title, path, description, image, caption, type = 'article' } ) {
    const name = 'CM³ at Columbia University';
    const url = new URL( path, site ).href;
    const meta = ( property, content ) => h( 'meta', { property, content } );
    return [
        h( 'title', title + ' | ' + name ),
        h( 'link', { rel: 'canonical', href: url } ),
        h( 'meta', { name: 'description', content: description } ),
        meta( 'og:type', type ),
        meta( 'og:url', url ),
        meta( 'og:title', title ),
        meta( 'og:site_name', name ),
        meta( 'og:description', description ),
        meta( 'og:image', new URL( imageUrl( image || 'spherical-voronoi.webp' ), site ).href ),
        meta( 'og:image:alt', caption || 'A spherical Voronoi mesh' ),
    ];
}

// Vite resolves each page's styles and brand assets before we insert the record.
// Development serves the same template and uses the same paths as a static host.
export function readingPagesPlugin( directory, pages, template, render ) {
    const shell = readFileSync( template, 'utf8' );
    const inputs = new Set( Array.from( pages.keys(), ( file ) => resolve( file ) ) );
    const archive = directory + '/index.html';
    function redirectArchive( request, response, next ) {
        const path = request.url?.split( '?' )[ 0 ];
        if (
            !pages.has( archive ) ||
            path !== '/' + directory ||
            ![ 'GET', 'HEAD' ].includes( request.method )
        )
            return next();
        response.writeHead( 308, { Location: request.url.replace( path, path + '/' ) } );
        response.end();
    }
    return {
        name: 'cm3-' + directory + '-pages',
        enforce: 'pre',
        resolveId( file ) {
            if ( pages.has( file ) ) return resolve( file );
        },
        load( id ) {
            if ( inputs.has( id ) ) return shell;
        },
        transformIndexHtml( html, context ) {
            const file = context.path.slice( 1 );
            if ( pages.has( file ) ) return render( html, pages.get( file ) );
        },
        configurePreviewServer( server ) {
            server.middlewares.use( redirectArchive );
        },
        configureServer( server ) {
            server.middlewares.use( redirectArchive );
            server.middlewares.use( async ( request, response, next ) => {
                const path = request.url?.split( '?' )[ 0 ].slice( 1 );
                const name =
                    path === directory + '/' ? archive : pages.has( path ) ? path : path + '.html';
                if ( !pages.has( name ) || ![ 'GET', 'HEAD' ].includes( request.method ) ) return next();
                try {
                    const html = await render( shell, pages.get( name ) );
                    response.setHeader( 'Content-Type', 'text/html; charset=utf-8' );
                    response.end( request.method === 'HEAD' ? undefined : html );
                } catch ( error ) {
                    next( error );
                }
            } );
        },
    };
}
