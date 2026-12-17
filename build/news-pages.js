import { Fragment, h } from 'vue';
import { news, newsTopics } from '../data/news.js';
import { researcherById } from '../data/people.js';
import { profileLink } from '../js/directory.js';
import { newsLink, newsPage, storyLinks } from '../js/news-archive.js';
import { dateLabel } from '../js/ui.js';
import { imageUrl, showImageSource } from '../js/urls.js';
import { newsImageSizes } from './news-images.js';
import { storySections } from '../js/research.js';
import { readingList, readingMetadata, readingPage, readingPagesPlugin } from './reading-pages.js';

const archive = 'news/index.html';
const pages = new Map( [ [ archive, null ] ] );
for ( const story of news ) {
    if ( !/^[a-z0-9-]+$/.test( story.id ) || story.id === 'images' || pages.has( newsPage( story ) ) )
        throw new Error( 'Invalid or duplicate news ID: ' + story.id );
    pages.set( newsPage( story ), story );
}
export const newsInputs = [ ...pages.keys() ];

function metadata( story ) {
    const title = story?.title || 'CM³ news';
    const description =
        story?.paragraphs[ 0 ] ||
        'News from the Computational Mathematics and Multiscale Modeling group at Columbia University.';
    const [ file, caption, full ] = story?.images[ 0 ] || [
        'spherical-voronoi.webp',
        'A spherical Voronoi mesh',
    ];
    const size = newsImageSizes[ full || file ];
    const meta = ( property, content ) => h( 'meta', { property, content } );
    return h( Fragment, [
        ...readingMetadata( {
            title,
            path: story ? newsPage( story ) : 'news/',
            description,
            type: story ? 'article' : 'website',
            image: full || file,
            caption,
        } ),
        ...( size ? [ meta( 'og:image:width', size.width ), meta( 'og:image:height', size.height ) ] : [] ),
        // Some sources give only a year or a month.
        ...( story?.date.length === 10 ? [ meta( 'article:published_time', story.date ) ] : [] ),
    ] );
}

function newsIndex() {
    const years = new Map();
    for ( const story of news ) {
        const year = story.date.slice( 0, 4 );
        if ( !years.has( year ) ) years.set( year, [] );
        years.get( year ).push( story );
    }
    return h( 'div', { class: 'wrap page reader-news' }, [
        h( 'div', { class: 'news-heading' }, [
            h( 'h1', 'CM³ news' ),
            h( 'div', { class: 'reader-actions' }, [
                h( 'a', { href: '../news.xml', type: 'application/rss+xml' }, 'RSS feed' ),
                h( 'a', { href: '../#news', class: 'arrow' }, 'Search news' ),
            ] ),
        ] ),
        h(
            'nav',
            { class: 'news-years', 'aria-label': 'Years', id: 'years', tabindex: -1 },
            Array.from( years.keys(), ( year ) => h( 'a', { href: '#year-' + year }, year ) ),
        ),
        ...Array.from( years, ( [ year, stories ] ) =>
            h( 'section', { id: 'year-' + year, tabindex: -1 }, [
                h( 'div', { class: 'section-title' }, [
                    h( 'h2', year ),
                    h( 'a', { href: '#years' }, 'All years ↑' ),
                ] ),
                h(
                    'ul',
                    stories.map( ( story ) =>
                        h( 'li', { id: story.id, tabindex: -1 }, [
                            dateLabel( story.date ),
                            h( 'a', { href: '../' + newsPage( story ) }, story.title ),
                        ] ),
                    ),
                ),
            ] ),
        ),
    ] );
}

function photoGrid( story ) {
    return h(
        'div',
        { class: 'photos' },
        story.images.map( ( [ file, caption, full, source ] ) =>
            h( 'figure', { class: 'photo-item' }, [
                h( 'a', { class: 'photo', href: '../' + imageUrl( full || file ) }, [
                    h( 'img', { alt: '', src: '../' + imageUrl( file ), ...newsImageSizes[ file ] } ),
                    h( 'span', caption ),
                ] ),
                showImageSource( source ) &&
                    h( 'figcaption', [
                        h( 'a', { class: 'image-source', href: source.href }, source.label ),
                    ] ),
            ] ),
        ),
    );
}

function article( story ) {
    const { links, research } = storyLinks( story );
    const index = news.indexOf( story );
    const step = ( delta, label, rel ) => {
        const other = news[ index + delta ];
        return (
            other && h( 'a', { href: '../' + newsPage( other ), rel }, [ h( 'span', label ), other.title ] )
        );
    };
    return h( 'article', { class: 'wrap page story' }, [
        h( 'div', { class: 'reader-tools' }, [
            h( 'a', { href: './#' + story.id }, '← All news' ),
            h( 'a', { href: '../' + newsLink( story ), class: 'arrow' }, 'Interactive story' ),
        ] ),
        h( 'div', { class: 'story-layout' }, [
            h( 'div', { class: 'story-heading' }, [
                h( 'h1', story.title ),
                h( 'div', { class: 'story-topics' }, [
                    dateLabel( story.date ),
                    ...( story.topics || [] ).map( ( key ) => h( 'span', newsTopics[ key ] ) ),
                ] ),
            ] ),
            story.images.length === 1 && photoGrid( story ),
            h( 'div', { class: 'story-text' }, [
                ...story.paragraphs.map( ( text ) => h( 'p', text ) ),
                links.length > 0 && readingList( links ),
            ] ),
        ] ),
        story.images.length > 1 && photoGrid( story ),
        ...storySections( story, research ).map( ( section ) =>
            h( 'section', { class: 'block' }, [ h( 'h2', section.title ), readingList( section.links ) ] ),
        ),
        story.people?.length > 0 &&
            h( 'section', { class: 'block story-people' }, [
                h( 'h2', 'People at CM³' ),
                readingList(
                    story.people.map( ( id ) => {
                        const person = researcherById.get( id );
                        return [ person.name, profileLink( person ) ];
                    } ),
                ),
            ] ),
        h( 'nav', { class: 'story-steps', 'aria-label': 'News stories' }, [
            step( -1, '← Previous story', 'prev' ),
            step( 1, 'Next story →', 'next' ),
        ] ),
    ] );
}

// Let Vite process the common stylesheet and brand assets once. Insert the article
// afterward so its image paths match the stable public paths used by the RSS feed.
export function renderNews( template, story ) {
    return readingPage(
        template,
        'news',
        story ? newsPage( story ) : 'news/',
        metadata( story ),
        story ? article( story ) : newsIndex(),
    );
}

export function newsPagesPlugin() {
    return readingPagesPlugin( 'news', pages, new URL( './news.html', import.meta.url ), renderNews );
}
