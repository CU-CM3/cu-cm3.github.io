import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { imageSize } from 'image-size';
import { groupLunch, seminar } from '../data/group.js';
import { news } from '../data/news.js';
import { meeting } from '../data/seminars.js';

// Reserve the space even for photos that load only as the reader scrolls.
export function dimensions( photos ) {
    const paths = new Set( photos.flatMap( ( [ file, , full ] ) => ( full ? [ file, full ] : [ file ] ) ) );
    return Object.fromEntries(
        Array.from( paths, ( file ) => {
            const { width, height } = imageSize( readFileSync( join( 'img', file ) ) );
            return [ file, { width, height } ];
        } ),
    );
}

export const newsImageSizes = dimensions( news.flatMap( ( story ) => story.images ) );
export const photoSizes = {
    ...newsImageSizes,
    ...dimensions( [ groupLunch.photo, seminar.photo, meeting.photo ] ),
};
