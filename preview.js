import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.woff2': 'font/woff2',
    '.png': 'image/png',
    '.txt': 'text/plain; charset=utf-8',
};

createServer( async ( request, response ) => {
    try {
        const url = new URL( request.url, 'http://127.0.0.1' );
        const file =
            url.pathname === '/' ? 'index.html' : decodeURIComponent( url.pathname.slice( 1 ) );
        const type = types[ extname( file ) ];
        const publicPath =
            /^(css|js|data|img|licenses)\/[\w.%/-]+$/.test( file ) || file === 'index.html';
        if ( !publicPath || !type || file.includes( '..' ) ) throw new Error( 'Unknown path' );
        const data = await readFile( file );
        response.writeHead( 200, { 'Content-Type': type, 'Cache-Control': 'no-cache' } );
        response.end( data );
    } catch {
        response.writeHead( 404 ).end( 'Page not found' );
    }
} ).listen( 2125, '127.0.0.1', () => console.log( 'CM³ is available at http://127.0.0.1:2125/' ) );
