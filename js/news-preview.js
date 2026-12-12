import { newsNames } from '../data/news.js';
import { matchesQuery, normalize } from './catalog.js';
import { dateText } from './dates.js';

const sentences = Intl.Segmenter && new Intl.Segmenter( 'en', { granularity: 'sentence' } );

// Show why a result matched when the headline and publication date do not explain it.
export function newsPreview( story, search ) {
    if ( !search.trim() ) return;
    const matches = matchesQuery( search );
    const heading = normalize( [ story.title, story.date, dateText( story.date ) ].join( ' ' ) );
    if ( matches( heading ) ) return;
    const includesMatch = ( text ) => matches( heading + ' ' + normalize( text ) );
    const photo = story.images.find( ( [ , caption ] ) => includesMatch( caption ) );
    if ( photo ) return { image: photo[ 0 ], text: photo[ 1 ] };

    const paragraph = story.paragraphs.find( includesMatch );
    if ( paragraph ) {
        if ( sentences ) {
            for ( const { segment } of sentences.segment( paragraph ) ) {
                if ( includesMatch( segment ) ) return { text: segment.trim() };
            }
        }
        return { text: paragraph };
    }
    const labels = story.links.map( ( [ label ] ) => label );
    const text = labels.find( includesMatch ) || newsNames( story ).find( includesMatch );
    if ( text ) return { text };
}
