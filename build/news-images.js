import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { imageSize } from 'image-size';
import { news } from '../data/news.js';

// Measure local files once. Articles and feed readers can reserve the space before a photo loads.
const paths = news.flatMap( ( story ) =>
    story.images.flatMap( ( [ file, , full ] ) => ( full ? [ file, full ] : [ file ] ) ),
);

export const newsImageSizes = Object.fromEntries(
    paths.map( ( file ) => {
        const { width, height } = imageSize( readFileSync( join( 'img', file ) ) );
        return [ file, { width, height } ];
    } ),
);
