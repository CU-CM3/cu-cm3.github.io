import { gallerySections } from '../data/gallery.js';
import { matchesQuery, normalize } from './catalog.js';

export function matchingGalleryGroups( topicId, query ) {
    const selected = gallerySections.find( ( topic ) => topic.id === topicId );
    const matches = matchesQuery( query );
    const groups = [];
    for ( const topic of selected ? [ selected ] : gallerySections ) {
        const topicText = [ topic.title, topic.label, topic.summary ].join( ' ' );
        const figures = topic.photos.filter( ( figure ) =>
            matches(
                normalize( [ topicText, figure.caption, figure.description, figure.credit ].join( ' ' ) ),
            ),
        );
        if ( figures.length ) groups.push( { topic, figures } );
    }
    return groups;
}
