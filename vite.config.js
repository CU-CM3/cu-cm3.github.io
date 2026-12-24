import { cpSync } from 'node:fs';
import { basename, join } from 'node:path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { basicSite } from './build/basic-site.js';
import { newsFeed, sitemapXml } from './build/news-feed.js';
import { photoSizes } from './build/news-images.js';
import { newsInputs, newsPagesPlugin } from './build/news-pages.js';
import { notFoundPlugin } from './build/not-found.js';
import { offlineFile, writeOfflineEdition } from './build/offline.js';
import { peopleInputs, peoplePagesPlugin } from './build/people-pages.js';
import { projectInputs, projectPagesPlugin } from './build/project-pages.js';
import { researchDownloads, researchInputs, researchPagesPlugin } from './build/research-pages.js';
import { readingHeader } from './build/reading-pages.js';
import { seminarInputs, seminarPagesPlugin } from './build/seminar-pages.js';
import { workInputs, workPagesPlugin } from './build/work-pages.js';
import { bibliographyHtml, citationDownloads } from './build/bibliography.js';
import { formerMembers, members } from './data/people.js';
import { meeting } from './data/seminars.js';
import { scheduleCsv, seminarCatalog } from './js/seminar-schedule.js';
import { voronoiTopology } from './js/sphere-mesh.js';
import { site } from './js/urls.js';

// The bibliography and renderers change independently of the page controls.
// Keep each in a separate file so the browser can reuse the unchanged ones.
const sharedChunks = {
    output: {
        manualChunks( id ) {
            // Keep shared styles in link order when Vite combines the HTML entries.
            if ( /\/css\/[^/]+\.css$/.test( id ) ) return basename( id, '.css' );
            if ( id.includes( '/node_modules/three/' ) ) return 'three';
            if ( id.endsWith( '/js/voronoi.js' ) ) return 'voronoi';
            if ( id.endsWith( '/data/publications.js' ) ) return 'publications';
        },
    },
};

const pages = [
    'index.html',
    'bibliography.html',
    ...researchInputs,
    ...projectInputs,
    ...peopleInputs,
    ...newsInputs,
    ...seminarInputs,
    ...workInputs,
];
// The error page is a build input, but it does not belong in the sitemap.
const inputs = [ ...pages, '404.html' ];
const documents = new Map( [
    [ 'robots.txt', { type: 'text/plain', source: 'Sitemap: ' + site + 'sitemap.xml\n' } ],
    [ 'sitemap.xml', { type: 'application/xml', source: sitemapXml( pages ) } ],
    [ 'news.xml', { type: 'application/rss+xml', source: newsFeed() } ],
    [ 'cm3-seminars.csv', { type: 'text/csv', source: scheduleCsv( seminarCatalog.items ) } ],
    [ 'cm3-' + meeting.id + '.csv', { type: 'text/csv', source: scheduleCsv( meeting.sessions ) } ],
    ...citationDownloads(),
    ...researchDownloads(),
] );

export default defineConfig( {
    base: './',
    // The interactive site uses fragments. A missing document must return a 404.
    appType: 'mpa',
    define: {
        'import.meta.env.PEOPLE_DIRECTORY': { members, formerMembers },
        'import.meta.env.PHOTO_SIZES': photoSizes,
        'import.meta.env.OFFLINE_EDITION': JSON.stringify( offlineFile ),
        'import.meta.env.VORONOI_EDGES': voronoiTopology(),
    },
    build: {
        license: { fileName: 'licenses/dependencies.md' },
        modulePreload: {
            // WebKit can reuse a failed module preload even after a reload.
            // Let the tour import fetch its own script. Keep its dependencies.
            resolveDependencies( file, dependencies ) {
                if ( !basename( file ).startsWith( 'Tour-' ) ) return dependencies;
                return dependencies.filter( ( path ) => path !== file );
            },
        },
        rollupOptions: { ...sharedChunks, input: inputs },
    },
    worker: { format: 'es', rollupOptions: sharedChunks },
    server: { host: '127.0.0.1', port: 2125 },
    preview: { host: '127.0.0.1', port: 2125 },
    optimizeDeps: { entries: [ 'index.html' ] },
    plugins: [
        vue(),
        researchPagesPlugin(),
        projectPagesPlugin(),
        peoplePagesPlugin(),
        newsPagesPlugin(),
        seminarPagesPlugin(),
        workPagesPlugin(),
        notFoundPlugin( inputs ),
        {
            name: 'cm3-documents',
            async transformIndexHtml( html, context ) {
                if ( context.path === '/index.html' )
                    return basicSite( html, context.bundle && offlineFile );
                if ( context.path !== '/bibliography.html' ) return;
                const contents = await bibliographyHtml();
                const header = await readingHeader( 'bibliography.html', './' );
                return html
                    .replace( '<!-- reading header -->', () => header )
                    .replace( '<!-- bibliography -->', () => contents );
            },
            configureServer( server ) {
                server.middlewares.use( ( request, response, next ) => {
                    const name = request.url?.split( '?' )[ 0 ].slice( 1 );
                    const file = documents.get( name );
                    if ( !file || ![ 'GET', 'HEAD' ].includes( request.method ) ) return next();
                    response.setHeader( 'Content-Type', file.type + '; charset=utf-8' );
                    response.end( request.method === 'HEAD' ? undefined : file.source );
                } );
            },
            generateBundle() {
                for ( const [ fileName, { source } ] of documents )
                    this.emitFile( { type: 'asset', fileName, source } );
            },
        },
        {
            name: 'cm3-static-assets',
            writeBundle( { dir } ) {
                // Content records use stable image paths in both development and production.
                for ( const entry of [ 'img', 'licenses', 'LICENSE' ] ) {
                    cpSync( entry, join( dir, entry ), {
                        recursive: true,
                        filter: ( file ) =>
                            file !== join( 'img', 'addition_buffer' ) &&
                            !basename( file ).startsWith( '.' ),
                    } );
                }
                writeOfflineEdition( dir, pages );
            },
        },
    ],
} );
