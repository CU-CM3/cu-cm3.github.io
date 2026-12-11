import { gallery, gallerySections, figureLink } from '../data/gallery.js';
import { areas } from '../data/group.js';
import { projects } from '../data/projects.js';
import { publications } from '../data/publications.js';
import { news } from '../data/news.js';
import { publicationId, publicationLink } from './bibliography.js';
import { normalize, matchesQuery } from './catalog.js';
import {
    element as el,
    heading,
    link,
    copy,
    image,
    page,
    backToList,
    groupLinks,
    openViewer,
    copyControl,
} from './ui.js';

const topicLink = ( topic ) => '#gallery/' + topic.id;
const paperById = new Map( publications.map( ( paper ) => [ publicationId( paper ), paper ] ) );

export function figureGrid( figures ) {
    return el(
        'div',
        'photos',
        figures.map( ( figure ) =>
            link(
                [ image( [ figure.file, '' ] ), el( 'span', '', figure.caption ) ],
                figureLink( figure ),
                'photo',
            ),
        ),
    );
}

function relatedResearch( topic, figure ) {
    const papers = figure?.paper ? [ figure.paper ] : topic.papers || [];
    const project = topic.project && projects.find( ( item ) => item.id === topic.project );
    const story = figure?.news && news.find( ( item ) => item.id === figure.news );
    const other =
        figure?.relatedTopic && gallerySections.find( ( item ) => item.id === figure.relatedTopic );
    const links = [];
    if ( project ) links.push( [ project.title, '#projects/' + project.id ] );
    if ( story ) links.push( [ story.title, '#news/' + story.id ] );
    if ( other ) links.push( [ other.title, topicLink( other ) ] );
    for ( const area of areas ) {
        if ( topic.areas.includes( area.id ) ) links.push( [ area.title, '#research/' + area.id ] );
    }
    return el(
        'div',
        'figure-related',
        papers.length > 0 &&
            el(
                'section',
                '',
                heading( 'Related publications' ),
                el(
                    'ul',
                    'links',
                    papers.map( ( id ) => {
                        const paper = paperById.get( id );
                        return el(
                            'li',
                            '',
                            link( paper.title, publicationLink( paper ) ),
                            el(
                                'small',
                                '',
                                [ paper.journal, paper.year ].filter( Boolean ).join( ' · ' ),
                            ),
                        );
                    } ),
                ),
            ),
        links.length > 0 && el( 'section', '', heading( 'Related research' ), groupLinks( links ) ),
    );
}

function figurePage( figure ) {
    const topic = gallerySections.find( ( section ) => section.photos.includes( figure ) );
    const items = topic.photos;
    const index = items.indexOf( figure );
    const previous = items[ ( index + items.length - 1 ) % items.length ];
    const next = items[ ( index + 1 ) % items.length ];
    const steps = el(
        'nav',
        'figure-steps',
        link( '← Previous', figureLink( previous ), 'figure-prev' ),
        el( 'span', '', index + 1 + ' of ' + items.length ),
        link( 'Next →', figureLink( next ), 'figure-next' ),
    );
    steps.setAttribute( 'aria-label', 'Figures in this topic' );

    const strip = el(
        'nav',
        'figure-strip',
        items.map( ( item ) => {
            const anchor = link( image( [ item.file, item.caption ] ), figureLink( item ) );
            anchor.title = item.caption;
            if ( item === figure ) anchor.setAttribute( 'aria-current', 'page' );
            return anchor;
        } ),
    );
    strip.setAttribute( 'aria-label', 'Thumbnails for ' + topic.title );
    const preview = image( [ figure.file, figure.caption ] );
    preview.loading = 'eager';
    const enlarge = el( 'button', 'figure-enlarge', preview, el( 'span', '', 'Enlarge' ) );
    enlarge.setAttribute( 'aria-label', 'Enlarge figure' );
    enlarge.setAttribute( 'aria-haspopup', 'dialog' );
    enlarge.onclick = () => openViewer( [ [ figure.file, figure.caption ] ] );
    const alternate = figure.alternate && el( 'button', 'alternate', 'Alternate illustration' );
    if ( alternate ) {
        alternate.setAttribute( 'aria-haspopup', 'dialog' );
        alternate.onclick = () =>
            openViewer( [ [ figure.alternate, figure.caption + ' (alternate illustration)' ] ] );
    }

    return el(
        'article',
        'wrap page figure-detail',
        el(
            'div',
            'figure-nav',
            backToList( '#gallery', 'Research gallery' ),
            items.length > 1 && steps,
        ),
        link( topic.title, topicLink( topic ), 'metadata' ),
        el( 'h1', '', figure.caption ),
        el(
            'div',
            'figure-layout',
            el(
                'div',
                '',
                el(
                    'figure',
                    '',
                    enlarge,
                    el(
                        'figcaption',
                        '',
                        figure.description,
                        figure.credit && el( 'small', '', figure.credit ),
                    ),
                ),
                el(
                    'div',
                    'figure-tools',
                    copyControl( 'Copy link', new URL( figureLink( figure ), location.href ).href ),
                    alternate,
                ),
                items.length > 1 && strip,
            ),
            el( 'aside', '', copy( topic.summary ), relatedResearch( topic, figure ) ),
        ),
    );
}

export function researchGallery( id, menu ) {
    if ( id.startsWith( 'figure/' ) ) {
        const figure = gallery.find( ( item ) => item.id === id.slice( 7 ) );
        return figure
            ? figurePage( figure )
            : page( 'Figure not found', link( 'Browse the gallery', '#gallery', 'arrow' ) );
    }
    if ( id && !gallerySections.some( ( topic ) => topic.id === id ) ) {
        return page( 'Topic not found', link( 'Browse the gallery', '#gallery', 'arrow' ) );
    }
    const selector = el(
        'select',
        '',
        new Option( 'All topics', '' ),
        gallerySections.map( ( topic ) => new Option( topic.label || topic.title, topic.id ) ),
    );
    selector.setAttribute( 'aria-label', 'Gallery topic' );
    selector.value = id;
    const input = el( 'input' );
    input.type = 'search';
    input.placeholder = 'Search by caption or topic';
    input.setAttribute( 'aria-label', 'Search figures' );
    input.value = new URLSearchParams( location.hash.split( '?' )[ 1 ] ).get( 'q' ) || '';
    const filters = el( 'div', 'filters', input, selector );
    filters.setAttribute( 'role', 'search' );
    const count = el( 'span' );
    count.setAttribute( 'role', 'status' );
    const clear = el( 'button', '', 'Clear filters' );
    const results = el( 'div', 'entries' );

    function update() {
        const query = input.value.trim();
        const matches = matchesQuery( query );
        const selected = gallerySections.find( ( topic ) => topic.id === selector.value );
        const path = selected ? topicLink( selected ) : '#gallery';
        const url = query ? path + '?' + new URLSearchParams( { q: query } ) : path;
        if ( url !== location.hash ) history.replaceState( history.state, '', url );
        let total = 0;
        results.replaceChildren();
        for ( const topic of selected ? [ selected ] : gallerySections ) {
            const figures = topic.photos.filter( ( item ) =>
                matches(
                    normalize(
                        [
                            topic.title,
                            topic.label,
                            topic.summary,
                            item.caption,
                            item.description,
                            item.credit,
                        ].join( ' ' ),
                    ),
                ),
            );
            if ( !figures.length ) continue;
            total += figures.length;
            results.append(
                el(
                    'section',
                    'gallery-series',
                    el(
                        'div',
                        'series-intro',
                        heading( selected ? topic.title : link( topic.title, topicLink( topic ) ) ),
                        copy( topic.summary ),
                    ),
                    figureGrid( figures ),
                    selected && relatedResearch( topic ),
                ),
            );
        }
        if ( !total )
            results.append(
                el(
                    'p',
                    'empty',
                    'No figures match your search. Try another term or clear the filters.',
                ),
            );
        count.textContent = total + ( total === 1 ? ' figure' : ' figures' );
        clear.hidden = !selected && !query;
    }

    input.oninput = selector.onchange = update;
    clear.onclick = () => {
        input.value = selector.value = '';
        update();
        input.focus();
    };
    update();
    return page( 'Research Gallery', menu, filters, el( 'div', 'result-info', count, clear ), results );
}
