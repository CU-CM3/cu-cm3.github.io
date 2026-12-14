import { gallerySections } from '../data/gallery.js';
import { matchesQuery, normalize } from './catalog.js';

export function figureText( topic, figure ) {
    return [
        topic.title,
        topic.label,
        topic.summary,
        figure.caption,
        figure.description,
        figure.credit,
    ].join( ' ' );
}

export function matchingGalleryGroups( topicId, query ) {
    const selected = gallerySections.find( ( topic ) => topic.id === topicId );
    const matches = matchesQuery( query );
    const groups = [];
    for ( const topic of selected ? [ selected ] : gallerySections ) {
        const figures = topic.photos.filter( ( figure ) =>
            matches( normalize( figureText( topic, figure ) ) ),
        );
        if ( figures.length ) groups.push( { topic, figures } );
    }
    return groups;
}
