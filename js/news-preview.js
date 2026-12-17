import { newsLinks, newsNames, newsResearch, newsTopics } from '../data/news.js';
import { matchingPassage, matchesQuery, nameInitials, normalize } from './catalog.js';
import { dateText } from './dates.js';
import { showImageSource } from './urls.js';

// Show why a result matched when the headline and publication date do not explain it.
export function newsPreview( story, search ) {
    if ( !search.trim() ) return;
    const matches = matchesQuery( search );
    const heading = normalize( [ story.title, story.date, dateText( story.date ) ].join( ' ' ) );
    if ( matches( heading ) ) return;
    const includesMatch = ( text ) => matches( heading + ' ' + normalize( text ) );
    const photo = story.images.find( ( [ , caption ] ) => includesMatch( caption ) );
    if ( photo ) return { image: photo[ 0 ], text: photo[ 1 ] };
    const credit = story.images.find(
        ( [ , , , source ] ) => showImageSource( source ) && includesMatch( source.label ),
    );
    if ( credit ) return { image: credit[ 0 ], text: credit[ 3 ].label };

    const paragraph = matchingPassage( story.paragraphs, includesMatch );
    if ( paragraph ) return { text: paragraph };
    const labels = [ ...newsLinks( story ), ...newsResearch( story ) ].map( ( [ label ] ) => label );
    const label = labels.find( includesMatch );
    if ( label ) return { text: label };
    // Explain an initials match with the full name unless the headline already gives it.
    const name = newsNames( story ).find(
        ( name ) => includesMatch( name ) || nameInitials( name ).some( includesMatch ),
    );
    if ( name && !heading.includes( normalize( name ) ) ) return { text: name };
    const topic = story.topics?.map( ( key ) => newsTopics[ key ] ).find( includesMatch );
    if ( topic ) return { text: topic };
}
