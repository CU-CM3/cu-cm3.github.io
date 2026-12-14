import { cpSync } from 'node:fs';
import { basename, join } from 'node:path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { newsFeed } from './build/news-feed.js';
import { newsImageSizes } from './build/news-images.js';

export default defineConfig( {
    base: './',
    define: { 'import.meta.env.NEWS_IMAGE_SIZES': newsImageSizes },
    build: { license: { fileName: 'licenses/dependencies.md' } },
    server: { host: '127.0.0.1', port: 2125 },
    preview: { host: '127.0.0.1', port: 2125 },
    optimizeDeps: { entries: [ 'index.html' ] },
    plugins: [
        vue(),
        {
            name: 'cm3-news-feed',
            configureServer( server ) {
                server.middlewares.use( ( request, response, next ) => {
                    if (
                        request.url?.split( '?' )[ 0 ] !== '/news.xml' ||
                        ![ 'GET', 'HEAD' ].includes( request.method )
                    ) {
                        return next();
                    }
                    response.setHeader( 'Content-Type', 'application/rss+xml; charset=utf-8' );
                    response.end( request.method === 'HEAD' ? undefined : newsFeed() );
                } );
            },
            generateBundle() {
                this.emitFile( { type: 'asset', fileName: 'news.xml', source: newsFeed() } );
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
            },
        },
    ],
} );
