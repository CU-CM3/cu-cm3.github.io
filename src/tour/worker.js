import { startRenderer } from './render.js';

self.onmessage = ( { data } ) => {
    const dispose = startRenderer( data );
    self.onmessage = () => {
        dispose?.();
        self.close();
    };
};
