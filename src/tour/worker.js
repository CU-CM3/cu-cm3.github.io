import { startRenderer } from './render.js';

self.addEventListener( 'message', ( { data } ) => startRenderer( { ...data, port: self } ), {
    once: true,
} );
