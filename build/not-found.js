import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readingHeader } from './reading-pages.js';

// GitHub Pages displays 404.html at the missing URL, at any depth.
// Resolve the stylesheet, icon and navigation from the site root.
async function render( html ) {
    const header = await readingHeader( '404.html', '/' );
    return html
        .replaceAll( 'href="./', 'href="/' )
        .replace( '<!-- site icon -->', '<link rel="icon" href="/img/cm3-icon-32.png" />' )
        .replace( '<!-- reading header -->', () => header );
}

export function notFoundPlugin( pages ) {
    const documents = new Set( pages.map( ( file ) => '/' + file ) );

    // Run after Vite resolves directory indexes and extensionless HTML links.
    // Keep its normal error responses for missing assets and other requests.
    function fallback( server, loadPage ) {
        return () =>
            server.middlewares.use( async ( request, response, next ) => {
                const path = request.url?.split( '?' )[ 0 ];
                if (
                    ![ 'GET', 'HEAD' ].includes( request.method ) ||
                    !request.headers.accept?.includes( 'text/html' ) ||
                    documents.has( path )
                )
                    return next();
                try {
                    const page = request.method === 'HEAD' ? undefined : await loadPage();
                    response.writeHead( 404, { 'Content-Type': 'text/html; charset=utf-8' } );
                    response.end( page );
                } catch ( error ) {
                    // A rebuild can briefly remove the previous error page.
                    next( error.code === 'ENOENT' ? undefined : error );
                }
            } );
    }

    return {
        name: 'cm3-not-found',
        transformIndexHtml( html, context ) {
            if ( context.path === '/404.html' ) return render( html );
        },
        configureServer( server ) {
            const file = resolve( server.config.root, '404.html' );
            return fallback( server, () => readFile( file, 'utf8' ).then( render ) );
        },
        configurePreviewServer( server ) {
            const { root, build } = server.config;
            const file = resolve( root, build.outDir, '404.html' );
            return fallback( server, () => readFile( file, 'utf8' ) );
        },
    };
}
