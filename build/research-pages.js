import { Fragment, h } from 'vue';
import { gallery, gallerySections, lloydDemo } from '../data/gallery.js';
import { areas, group, icmLecture, resourceGroups } from '../data/group.js';
import { jointProjects, lead } from '../data/people.js';
import { projectLink, projects } from '../data/projects.js';
import {
    byline,
    citationType,
    publicationById,
    publicationLink,
    workPage,
} from '../js/bibliography.js';
import { profileLink } from '../js/directory.js';
import { projectCatalog } from '../js/publication-lists.js';
import {
    areaDetails,
    figurePage,
    figureReferences,
    galleryPage,
    galleryReferences,
    researchPages,
    resourcePage,
} from '../js/research.js';
import { researchTabs } from '../js/sections.js';
import { imageUrl, site } from '../js/urls.js';
import { citationFiles, downloadLinks } from './bibliography.js';
import { dimensions, photoSizes } from './news-images.js';
import { readingLink } from '../js/reading-links.js';
import { readingList, readingMetadata, readingPage, readingPagesPlugin } from './reading-pages.js';

export const researchTemplate = new URL( './research.html', import.meta.url );
const overview = researchPages.get( '#research' );
const pages = new Map( [
    [ overview + 'index.html', overview ],
    [ galleryPage, galleryPage ],
    [ resourcePage, resourcePage ],
] );
export const researchInputs = [ ...pages.keys() ];
const sizes = dimensions( gallery.map( ( figure ) => [ figure.file ] ) );
for ( const records of [ areas, [ ...gallerySections, ...gallery ] ] ) {
    const ids = new Set( [ 'app', 'main', 'areas', 'topics' ] );
    for ( const { id } of records ) {
        if ( !/^[a-z0-9-]+$/.test( id ) || ids.has( id ) ) throw new Error( 'Invalid research ID: ' + id );
        ids.add( id );
    }
}

// Use the same selection, order and citation rules as the interactive catalogs.
const selections = new Map();
for ( const project of projects )
    selections.set( 'projects/cm3-' + project.id, projectCatalog( project ).items );
for ( const area of areas ) selections.set( 'research/cm3-' + area.id, areaDetails( area ).papers );
export function* researchDownloads() {
    for ( const [ prefix, papers ] of selections ) {
        const eligible = papers.filter( citationType );
        if ( eligible.length ) yield* citationFiles( prefix, eligible );
    }
}

export function paperList( papers, prefix ) {
    if ( !papers.length ) return null;
    const count = prefix && papers.filter( citationType ).length;
    return h( 'div', { class: 'research-papers' }, [
        count > 0 &&
            downloadLinks(
                '../' + prefix,
                'Export ' + count + ( count === 1 ? ' citation' : ' citations' ),
            ),
        h(
            'ul',
            { class: 'links' },
            papers.map( ( paper ) =>
                h( 'li', [
                    h( 'a', { href: '../' + workPage( paper ) }, [
                        h( 'span', paper.title ),
                        h( 'small', byline( paper ) + ' · ' + paper.year ),
                    ] ),
                ] ),
            ),
        ),
    ] );
}

export function renderResearchPage( template, meta, route, action, content ) {
    const tabs = h(
        'nav',
        { class: 'tabs', 'aria-label': 'Research' },
        researchTabs.map( ( [ label, path ] ) => {
            const page = researchPages.get( path );
            const current =
                meta.path === page ? 'page' : route.startsWith( path + '/' ) ? 'location' : null;
            return h(
                'a',
                {
                    href:
                        current === 'location'
                            ? '../' + page + '#' + route.split( '/' )[ 1 ]
                            : '../' + page,
                    'aria-current': current,
                },
                label,
            );
        } ),
    );
    const body = h( 'article', { class: 'wrap page research-reader' }, [
        tabs,
        h( 'div', { class: 'reader-heading' }, [
            h( 'h1', meta.title ),
            h( 'div', { class: 'reader-actions' }, [
                h( 'a', { class: 'arrow', href: '../' + route }, action ),
            ] ),
        ] ),
        h( 'p', { class: 'research-url' }, new URL( meta.path, site ).href ),
        ...content,
    ] );
    return readingPage( template, 'research', meta.path, h( Fragment, readingMetadata( meta ) ), body );
}

function index( id, label, records ) {
    return h(
        'nav',
        { id, class: 'research-index', 'aria-label': label, tabindex: -1 },
        records.map( ( item ) => h( 'a', { href: '#' + item.id }, item.label || item.title ) ),
    );
}

function heading( title, id, label ) {
    return h( 'div', { class: 'reader-heading' }, [
        h( 'h2', title ),
        h( 'a', { href: '#' + id }, label + ' ↑' ),
    ] );
}

function illustration( figure, detail ) {
    const src = '../' + imageUrl( figure.file );
    const links = figureReferences( figure );
    if ( figure.paper ) {
        const paper = publicationById.get( figure.paper );
        links.unshift( [ paper.title, publicationLink( paper ) ] );
    }
    const href = detail ? src : '../' + figurePage( figure );
    const label = detail ? 'Open original image, ' : 'View in gallery, ';
    return h( 'figure', detail ? { id: figure.id, tabindex: -1 } : {}, [
        h( 'a', { href, 'aria-label': label + figure.caption }, [
            h( 'img', { src, alt: figure.caption, ...sizes[ figure.file ], loading: 'lazy' } ),
        ] ),
        h( 'figcaption', [
            h( 'a', { href: detail ? '#' + figure.id : href }, figure.caption ),
            detail && h( 'p', figure.description ),
            figure.credit && h( 'small', figure.credit ),
            detail && links.length > 0 && readingList( links ),
        ] ),
    ] );
}

function areaSection( area ) {
    const { figure, topics, relatedProjects, papers } = areaDetails( area );
    return h( 'section', { id: area.id, tabindex: -1, class: 'area-section' }, [
        heading( area.title, 'areas', 'All areas' ),
        h( 'div', { class: 'research-intro' }, [
            h( 'div', [
                h( 'p', { class: 'lede' }, area.description ),
                h( 'p', area.examples ),
                topics.length > 0 && h( 'h3', 'Research gallery' ),
                readingList(
                    topics.map( ( topic ) => [ topic.label || topic.title, '#gallery/' + topic.id ] ),
                ),
            ] ),
            figure && illustration( figure, false ),
        ] ),
        h( 'h3', 'Selected publications' ),
        paperList( papers, 'research/cm3-' + area.id ),
        relatedProjects.length > 0 &&
            h( 'details', [
                h( 'summary', 'Related projects (' + relatedProjects.length + ')' ),
                readingList(
                    relatedProjects.map( ( project ) => [
                        project.years + ' · ' + project.title,
                        projectLink( project ),
                    ] ),
                ),
            ] ),
    ] );
}

function researchOverview() {
    return [
        h( 'p', { class: 'lede' }, group.overview[ 0 ] ),
        index( 'areas', 'Research areas', areas ),
        ...areas.map( areaSection ),
        h( 'section', { class: 'block' }, [
            h( 'h2', 'Collaborations and opportunities' ),
            h( 'p', group.overview[ 1 ] ),
            h( 'p', [
                'High school and undergraduate students worked with CM³ on research projects. One project examined ',
                h(
                    'a',
                    { href: readingLink( '#publications/10.1142/s0218195915500041', '../' ) },
                    'subdivision invariant tetrahedra',
                ),
                '.',
            ] ),
            h( 'p', [
                'To ask about postdoctoral research, contact ',
                h( 'a', { href: 'mailto:' + lead.email }, lead.name ),
                '.',
            ] ),
            readingList( [
                [ 'Collaborating institutions', '#people/collaborators' ],
                [ 'Joint projects', jointProjects ],
                [ lead.name + ' at CM³', profileLink( lead ) ],
                [ 'Student and postdoctoral resources', '#resources' ],
            ] ),
        ] ),
    ];
}

function galleryTopic( topic ) {
    const { links, papers } = galleryReferences( topic );
    return h( 'section', { id: topic.id, tabindex: -1, class: 'figure-series' }, [
        heading( topic.title, 'topics', 'All topics' ),
        h( 'p', topic.summary ),
        topic.id === lloydDemo.topic &&
            h( 'div', { class: 'reader-actions' }, [
                h( 'a', { class: 'arrow', href: '../' + lloydDemo.path }, 'Try Lloyd’s algorithm' ),
            ] ),
        h(
            'div',
            { class: 'figure-collection' },
            topic.photos.map( ( item ) => illustration( item, true ) ),
        ),
        papers.length > 0 && h( 'h3', 'Related publications' ),
        paperList( papers ),
        h( 'h3', 'Related research' ),
        readingList( links ),
    ] );
}

function resources() {
    const paper = publicationById.get( icmLecture.paper );
    return [
        h( 'section', { class: 'research-intro' }, [
            h( 'div', [
                h( 'div', { class: 'metadata' }, 'Qiang Du · ICM 2018 · Rio de Janeiro' ),
                h( 'h2', paper.title ),
                h( 'p', icmLecture.summary ),
                h( 'a', { href: '../' + workPage( paper ) }, 'Paper and citation' ),
            ] ),
            h( 'a', { class: 'lecture-link', href: icmLecture.video }, [
                h( 'img', {
                    src: '../' + imageUrl( icmLecture.image ),
                    alt: '',
                    ...photoSizes[ icmLecture.image ],
                } ),
                icmLecture.action,
            ] ),
        ] ),
        h(
            'div',
            { class: 'research-lists' },
            resourceGroups.map( ( section ) =>
                h( 'section', { class: 'block' }, [
                    h( 'h2', section.title ),
                    readingList( section.links ),
                ] ),
            ),
        ),
    ];
}

export function renderResearch( template, path ) {
    const meta = { path, type: 'website' };
    if ( path === galleryPage ) {
        const title = 'Research gallery';
        const description =
            'Browse ' +
            gallery.length +
            ' figures from CM³ research. Each topic links to related research and publications.';
        return renderResearchPage(
            template,
            { ...meta, title, description, image: gallery[ 0 ].file, caption: gallery[ 0 ].caption },
            '#gallery',
            'Search figures',
            [
                h(
                    'p',
                    'Select an image to open the original. Select its caption for a link to the figure.',
                ),
                index( 'topics', 'Gallery topics', gallerySections ),
                ...gallerySections.map( galleryTopic ),
            ],
        );
    }
    if ( path === resourcePage ) {
        return renderResearchPage(
            template,
            {
                ...meta,
                title: 'Resources',
                description:
                    icmLecture.summary +
                    ' Find seminars, Columbia programs and guides to writing and presenting.',
            },
            '#resources',
            'Interactive site',
            resources(),
        );
    }
    return renderResearchPage(
        template,
        { ...meta, title: 'Research areas', description: group.overview[ 0 ] },
        '#research',
        'Explore research',
        researchOverview(),
    );
}

export function researchPagesPlugin() {
    return readingPagesPlugin( 'research', pages, researchTemplate, renderResearch );
}
