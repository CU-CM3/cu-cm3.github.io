import { figureLink, gallerySections, lloydDemo } from '../data/gallery.js';
import { readingDestination } from './sections.js';
import { matchesQuery, normalize } from './catalog.js';

export function figureText( topic, figure ) {
    return [
        topic.title,
        topic.label,
        topic.summary,
        figure.caption,
        figure.description,
        figure.credit,
        figure.id === lloydDemo.figure ? 'Interactive ' + lloydDemo.title : '',
    ].join( ' ' );
}

export function matchingGalleryGroups( topicId, query ) {
    const selected = gallerySections.find( ( topic ) => topic.id === topicId );
    const destination = readingDestination( query );
    const matches = matchesQuery( query );
    const groups = [];
    for ( const topic of selected ? [ selected ] : gallerySections ) {
        const figures = topic.photos.filter( ( figure ) =>
            destination
                ? destination === '#gallery' ||
                  destination === '#gallery/' + topic.id ||
                  destination === figureLink( figure )
                : matches( normalize( figureText( topic, figure ) ) ),
        );
        if ( figures.length ) groups.push( { topic, figures } );
    }
    return groups;
}
