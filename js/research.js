import { gallery, gallerySections, figureLink, lloydDemo } from '../data/gallery.js';
import { areas } from '../data/group.js';
import { news } from '../data/news.js';
import { projects, projectLink } from '../data/projects.js';
import { publicationById } from './bibliography.js';

export const galleryPage = 'research/gallery.html';
export const resourcePage = 'research/resources.html';
export const areaPage = ( area ) => 'research/#' + area.id;
export const figurePage = ( figure ) => galleryPage + '#' + figure.id;
export const researchPages = new Map( [
    [ '#research', 'research/' ],
    [ '#projects', 'projects/' ],
    [ '#resources', resourcePage ],
    [ '#gallery', galleryPage ],
    ...areas.map( ( area ) => [ '#research/' + area.id, areaPage( area ) ] ),
    ...gallerySections.map( ( topic ) => [ '#gallery/' + topic.id, figurePage( topic ) ] ),
    ...gallery.map( ( figure ) => [ figureLink( figure ), figurePage( figure ) ] ),
] );

export function areaDetails( area ) {
    return {
        figure: gallery.find( ( item ) => item.id === area.figure ),
        topics: gallerySections.filter( ( topic ) => topic.areas.includes( area.id ) ),
        relatedProjects: projects.filter( ( project ) => project.areas?.includes( area.id ) ),
        papers: ( area.papers || [] ).map( ( id ) => publicationById.get( id ) ),
    };
}

export function figureReferences( figure ) {
    const story = news.find( ( item ) => item.id === figure.news );
    const relatedTopic = gallerySections.find( ( item ) => item.id === figure.relatedTopic );
    const links = [];
    if ( story ) links.push( [ story.title, '#news/' + story.id ] );
    if ( relatedTopic ) links.push( [ relatedTopic.title, '#gallery/' + relatedTopic.id ] );
    return links;
}

export function galleryReferences( topic, figure ) {
    const ids = figure?.paper ? [ figure.paper ] : topic.papers || [];
    const papers = ids.map( ( id ) => publicationById.get( id ) );
    const project = projects.find( ( item ) => item.id === topic.project );

    const links = [];
    if ( figure && topic.id === lloydDemo.topic )
        links.push( [ 'Try Lloyd’s algorithm', lloydDemo.path ] );
    if ( project ) links.push( [ project.title, projectLink( project ) ] );
    if ( figure ) links.push( ...figureReferences( figure ) );
    for ( const area of areas ) {
        if ( topic.areas.includes( area.id ) ) links.push( [ area.title, '#research/' + area.id ] );
    }
    return { papers, links };
}

export function workSections( id, person ) {
    return [
        {
            title: 'Research areas',
            links: areas
                .filter( ( area ) => area.papers?.includes( id ) )
                .map( ( area ) => [ area.title, '#research/' + area.id ] ),
        },
        {
            title: 'Research gallery',
            links: [
                ...gallery
                    .filter( ( figure ) => figure.paper === id )
                    .map( ( figure ) => [ figure.caption, figureLink( figure ) ] ),
                ...gallerySections
                    .filter( ( topic ) => topic.papers?.includes( id ) )
                    .map( ( topic ) => [ topic.title, '#gallery/' + topic.id ] ),
            ],
        },
        {
            title: 'Related projects',
            links: projects
                .filter( ( project ) => project.papers?.includes( id ) || project.reading?.includes( id ) )
                .map( ( project ) => [ project.title, projectLink( project ) ] ),
        },
        {
            title: 'Group news',
            links: news
                .filter( ( story ) =>
                    person ? story.dissertation === person : story.papers.includes( id ),
                )
                .map( ( story ) => [ story.title, '#news/' + story.id ] ),
        },
    ].filter( ( section ) => section.links.length );
}

export function storySections( story, research ) {
    return [
        {
            title: 'Research in this story',
            links: research,
        },
        {
            title: 'Research gallery',
            links: gallery
                .filter( ( figure ) => figure.news === story.id )
                .map( ( figure ) => [ figure.caption, figureLink( figure ) ] ),
        },
        {
            title: 'Related projects',
            links: projects
                .filter( ( project ) => project.news?.includes( story.id ) )
                .map( ( project ) => [ project.title, projectLink( project ) ] ),
        },
    ].filter( ( section ) => section.links.length );
}
