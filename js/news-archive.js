import { news, newsLinks, newsResearch, newsText, newsTopics } from '../data/news.js';
import { researcherById } from '../data/people.js';
import { createCatalog } from './catalog.js';
import { readingId } from './urls.js';

export const newsLink = ( story ) => '#news/' + story.id;
export const newsPage = ( story ) => 'news/' + story.id + '.html';
const stories = new Map( news.map( ( story ) => [ story.id, story ] ) );
export const findStoryLink = ( query ) => stories.get( readingId( query, 'news' ) );

// Both the app and the reading view link to each paper once, under its full title.
export function storyLinks( story ) {
    const research = newsResearch( story );
    const links = newsLinks( story ).filter( ( [ , url ] ) => !research.some( ( [ , href ] ) => href === url ) );
    return { research, links };
}

export const profileNewsLink = ( person ) => '#news?person=' + person.id;
export const profileStories = ( person ) => news.filter( ( story ) => story.people?.includes( person.id ) );
const people = [ ...new Set( news.flatMap( ( story ) => story.people || [] ) ) ];

// Both views filter whole stories. A person in a story may not appear in its images.
export const newsCatalog = {
    items: news,
    text: newsText,
    lookup: findStoryLink,
    years: ( story ) => [ story.date.slice( 0, 4 ) ],
    filters: [
        {
            key: 'topic',
            field: 'Topic',
            label: 'All topics',
            options: Object.entries( newsTopics ),
            test: ( story, key ) => story.topics?.includes( key ),
        },
        {
            key: 'person',
            field: 'Person in story',
            label: 'All people',
            options: people
                .map( ( id ) => [ id, researcherById.get( id ).name ] )
                .sort( ( a, b ) => a[ 1 ].localeCompare( b[ 1 ] ) ),
            test: ( story, id ) => story.people?.includes( id ),
        },
    ],
};
export const imageCatalog = { ...newsCatalog, items: news.filter( ( story ) => story.images.length ) };

export function storiesFromList( from ) {
    const [ path, query ] = from.split( '?' );
    if ( path.startsWith( '#people/' ) ) {
        const person = researcherById.get( path.slice( '#people/'.length ) );
        if ( person ) return profileStories( person );
    }
    if ( path !== '#news/images' && ( path !== '#news' || !query ) ) return news;
    const catalog = createCatalog(
        path === '#news/images' ? imageCatalog : newsCatalog,
        new URLSearchParams( query ),
    );
    return catalog.filter( catalog.find() ).map( ( entry ) => entry.item );
}

export function storyImages( stories ) {
    return stories.flatMap( ( story ) =>
        story.images.map( ( [ file, caption, full, source ], index ) => ( {
            file,
            caption,
            full,
            source,
            story,
            index,
        } ) ),
    );
}

export function imageCount( stories ) {
    const count = stories.reduce( ( sum, story ) => sum + story.images.length, 0 );
    return (
        count +
        ( count === 1 ? ' image' : ' images' ) +
        ' from ' +
        stories.length +
        ( stories.length === 1 ? ' story' : ' stories' )
    );
}
