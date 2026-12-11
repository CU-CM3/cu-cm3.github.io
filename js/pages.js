import { areas, group, resources } from '../data/group.js';
import { lead, jointProjects, researcherById } from '../data/people.js';
import { news } from '../data/news.js';
import { projects, projectLink } from '../data/projects.js';
import { gallerySections, gallery, featuredGallery, figureLink } from '../data/gallery.js';
import {
    element as el,
    link,
    image,
    copy,
    heading,
    groupLinks,
    dateLabel,
    photoGrid,
    page,
    tabs,
    backToList,
} from './ui.js';
import { publications } from '../data/publications.js';
import { catalog } from './catalog.js';
import { figureGrid, researchGallery as galleryPage } from './gallery.js';
import { publicationRow, bibliographyDownload } from './publications.js';
import { publicationId } from './bibliography.js';
import { projectRow, projectProfile, projectCatalog } from './projects.js';
import { drawVoronoiSphere } from './voronoi.js';

const email = link( lead.email, 'mailto:' + lead.email );
const sectionTitle = ( title, label, url ) =>
    el( 'div', 'section-title', heading( title ), link( label, url, 'arrow' ) );
const section = ( title, ...content ) => el( 'section', 'block', heading( title ), ...content );

function hero() {
    const plot = el( 'canvas' );
    plot.width = 768;
    plot.height = 768;
    plot.tabIndex = 0;
    plot.setAttribute( 'role', 'application' );
    plot.setAttribute( 'aria-roledescription', 'interactive 3D model' );
    plot.setAttribute(
        'aria-label',
        'Spherical Voronoi mesh. Each dot marks the generator for its cell.',
    );
    plot.setAttribute( 'aria-description', 'Use the arrow keys to rotate the mesh.' );
    drawVoronoiSphere( plot );
    const figure = el(
        'figure',
        'hero-figure',
        plot,
        el(
            'figcaption',
            '',
            el( 'strong', '', 'Spherical Voronoi mesh' ),
            'Illustration inspired by ',
            link( 'Du and Ju (2005)', '#publications/10.1137/s0036142903425410' ),
        ),
    );
    const text = el(
        'div',
        'intro',
        el( 'div', 'eyebrow', group.department ),
        el( 'h1', '', group.title ),
        el(
            'p',
            '',
            link( lead.name, '#people/' + lead.id ),
            ', the ',
            lead.academicTitle,
            ', leads the CM³ group at ',
            group.university,
            '. ',
            group.focus,
        ),
        el(
            'div',
            'actions',
            link( 'Explore research', '#research', 'primary arrow' ),
            link( 'Meet the group', '#people', 'arrow' ),
        ),
    );
    return el( 'section', 'hero', el( 'div', 'wrap hero-grid', text, figure ) );
}

function newsRow( item, tag = 'h3' ) {
    const thumbnail = item.images.length ? image( [ item.images[ 0 ][ 0 ], '' ], 'thumbnail' ) : null;
    if ( thumbnail && item.images[ 0 ][ 0 ] === lead.image ) thumbnail.classList.add( 'portrait' );
    return link(
        [ thumbnail, el( 'div', '', dateLabel( item.date ), el( tag, '', item.title ) ) ],
        '#news/' + item.id,
        'news-row',
    );
}

function areaRow( area, tag = 'h3' ) {
    const diagram = el( 'img' );
    diagram.src = 'img/icons/' + area.id + '.svg';
    diagram.alt = '';
    return link(
        [ diagram, el( 'div', '', el( tag, '', area.title ), copy( area.description ) ) ],
        '#research/' + area.id,
        'area-row',
    );
}

export function home() {
    const featured = publications.find( ( p ) => p.featured ) || publications[ 0 ];
    return [
        hero(),
        el(
            'div',
            'wrap highlights home-overview',
            el(
                'section',
                '',
                sectionTitle( 'Latest News', 'All news', '#news' ),
                news.slice( 0, 3 ).map( ( item ) => newsRow( item ) ),
            ),
            el(
                'section',
                '',
                sectionTitle( 'Research Areas', 'All research', '#research' ),
                areas.map( ( area ) => areaRow( area ) ),
            ),
        ),
        el(
            'section',
            'band',
            el(
                'div',
                'wrap',
                sectionTitle( 'Research Gallery', 'Full gallery', '#gallery' ),
                figureGrid( featuredGallery ),
            ),
        ),
        el(
            'div',
            'wrap highlights',
            el(
                'section',
                '',
                sectionTitle( 'Featured Projects', 'All projects', '#projects' ),
                projects.filter( ( p ) => p.featured ).map( ( item ) => projectRow( item ) ),
            ),
            featured &&
                el(
                    'section',
                    '',
                    sectionTitle( 'Selected Publication', 'Publications', '#publications' ),
                    publicationRow( featured, 'h3' ),
                ),
        ),
    ];
}

const researchTabs = [
    [ 'Overview', '#research' ],
    [ 'Funded projects', '#projects' ],
    [ 'Research gallery', '#gallery' ],
    [ 'Resources', '#resources' ],
];

function researchArea( area ) {
    const figure = gallery.find( ( item ) => item.id === area.figure );
    const topics = gallerySections.filter( ( topic ) => topic.areas.includes( area.id ) );
    const matches = projects.filter( ( project ) => project.areas?.includes( area.id ) );
    const papers = ( area.papers || [] ).map( ( id ) =>
        publications.find( ( p ) => publicationId( p ) === id ),
    );
    const projectLabel =
        'All ' + matches.length + ( matches.length === 1 ? ' project' : ' projects' );
    return el(
        'article',
        'wrap page research-area',
        backToList( '#research', 'Research overview' ),
        el( 'h1', '', area.title ),
        el(
            'div',
            'area-intro',
            el(
                'div',
                '',
                el( 'p', 'lede', area.description ),
                copy( area.examples ),
                area.topics?.length > 0 &&
                    el(
                        'div',
                        'topics',
                        area.topics.map( ( topic ) =>
                            link(
                                topic,
                                '#publications?' + new URLSearchParams( { q: topic } ),
                                'arrow',
                            ),
                        ),
                    ),
            ),
            figure && figureGrid( [ figure ] ),
        ),
        el(
            'div',
            'section-columns',
            papers.length > 0 &&
                el(
                    'section',
                    'area-work',
                    el(
                        'div',
                        'section-title',
                        heading( 'Selected publications' ),
                        bibliographyDownload( papers, 'cm3-' + area.id ),
                    ),
                    el(
                        'div',
                        'entries',
                        papers.map( ( paper ) => publicationRow( paper, 'h3' ) ),
                    ),
                ),
            matches.length > 0 &&
                el(
                    'section',
                    'area-work',
                    sectionTitle( 'Related projects', projectLabel, '#projects?area=' + area.id ),
                    matches.slice( 0, 3 ).map( ( project ) => projectRow( project ) ),
                ),
        ),
        topics.length > 0 &&
            section(
                'Research gallery',
                el(
                    'div',
                    'topics',
                    topics.map( ( topic ) => link( topic.title, '#gallery/' + topic.id, 'arrow' ) ),
                ),
            ),
    );
}

export function research( id ) {
    if ( id ) {
        const area = areas.find( ( item ) => item.id === id );
        return area
            ? researchArea( area )
            : page( 'Research area not found', link( 'Browse research areas', '#research', 'arrow' ) );
    }
    return page(
        'Research',
        tabs( researchTabs, '#research' ),
        el( 'p', 'lede', group.overview[ 0 ] ),
        el(
            'div',
            'area-list',
            areas.map( ( area ) => areaRow( area, 'h2' ) ),
        ),
        el(
            'div',
            'section-columns',
            section(
                'Collaborations',
                copy( group.overview[ 1 ] ),
                groupLinks( [
                    [ 'Collaborating institutions', '#people/collaborators' ],
                    [ 'Joint projects', jointProjects ],
                ] ),
            ),
            section(
                'Research opportunities',
                copy(
                    'High school and undergraduate students have worked with CM³ on research projects, including a study of subdivision invariant tetrahedra.',
                ),
                el(
                    'p',
                    '',
                    'For postdoctoral research opportunities, contact ',
                    link( lead.name, 'mailto:' + lead.email ),
                    ', ',
                    lead.academicTitle,
                    '. Past projects received support from AFOSR, the National Science Foundation and the Department of Energy.',
                ),
                link( 'Student and postdoctoral resources', '#resources', 'arrow' ),
            ),
        ),
    );
}

export function projectList( id ) {
    return id ? projectProfile( id ) : projectCatalog( tabs( researchTabs, '#projects' ) );
}

export function researchGallery( id ) {
    return galleryPage( id, tabs( researchTabs, '#gallery' ) );
}

export function resourceList() {
    return page(
        'Resources',
        tabs( researchTabs, '#resources' ),
        el(
            'div',
            'section-columns',
            section( 'At Columbia', groupLinks( resources.slice( 0, 5 ) ) ),
            section( 'For students and researchers', groupLinks( resources.slice( 5 ) ) ),
        ),
    );
}

export function newsArchive( id ) {
    const story = news.find( ( entry ) => entry.id === id );
    if ( story ) {
        const back = backToList( '#news', 'All news' );
        const related = gallery.filter( ( figure ) => figure.news === id );
        const relatedProjects = projects.filter( ( project ) => project.news?.includes( id ) );
        const headline = el( 'div', '', el( 'h1', '', story.title ), dateLabel( story.date ) );
        const body = el(
            'div',
            '',
            story.paragraphs.map( copy ),
            story.links.length > 0 && groupLinks( story.links ),
        );
        const photos = story.images.length > 0 && photoGrid( story.images );
        const sections = [
            related.length > 0 &&
                section(
                    'Research gallery',
                    groupLinks( related.map( ( figure ) => [ figure.caption, figureLink( figure ) ] ) ),
                ),
            relatedProjects.length > 0 &&
                section(
                    'Related projects',
                    groupLinks(
                        relatedProjects.map( ( project ) => [ project.title, projectLink( project ) ] ),
                    ),
                ),
            story.people?.length > 0 &&
                section(
                    'People at CM³',
                    el(
                        'div',
                        'topics',
                        story.people.map( ( id ) =>
                            link( researcherById.get( id ).name, '#people/' + id, 'arrow' ),
                        ),
                    ),
                ),
        ].filter( Boolean );
        return el(
            'article',
            'wrap page story',
            back,
            el(
                'div',
                'story-layout',
                story.images.length === 1
                    ? [ el( 'div', '', headline, body ), photos ]
                    : [ headline, body ],
            ),
            story.images.length > 1 && photos,
            sections.length > 0 && el( 'div', 'section-columns', sections ),
        );
    }
    return page(
        'News',
        el(
            'div',
            'news-list',
            catalog( {
                name: 'news item',
                items: news,
                text: ( item ) => [ item.title, item.date, ...item.paragraphs ].join( ' ' ),
                years: ( item ) => [ item.date.slice( 0, 4 ) ],
                placeholder: 'Search news by name or keyword',
                row: ( item ) => newsRow( item, 'h2' ),
            } ),
        ),
    );
}

const address = () =>
    el(
        'address',
        '',
        group.address.map( ( line ) => el( 'div', '', line ) ),
    );
const phone = () => link( group.phone, 'tel:' + group.phone.replace( /\D/g, '' ) );

export function contact() {
    return page(
        'Contact',
        el(
            'div',
            'split',
            el(
                'section',
                '',
                heading( lead.name ),
                copy( lead.academicTitle ),
                copy( group.title ),
                copy( group.department ),
                copy( group.university ),
                address(),
                el( 'p', '', email.cloneNode( true ), el( 'br' ), phone() ),
            ),
            el( 'section', '', heading( 'Columbia affiliations' ), groupLinks( group.affiliations ) ),
        ),
    );
}

export function footer() {
    return el(
        'div',
        'foot-columns',
        el(
            'section',
            '',
            heading( 'CM³' ),
            copy( group.title ),
            link( group.university, 'https://www.columbia.edu/' ),
        ),
        el( 'section', '', el( 'h3', '', 'Contact' ), address(), email, phone() ),
        el( 'section', '', el( 'h3', '', 'Columbia affiliations' ), groupLinks( group.affiliations ) ),
        el(
            'div',
            'foot-base',
            link(
                '© ' + new Date().getFullYear() + ' Columbia University',
                'https://www.columbia.edu/content/copyright',
            ),
            link( 'Accessibility', 'https://accessibility.columbia.edu/' ),
            link(
                'Nondiscrimination',
                'https://universitypolicies.columbia.edu/content/notice-nondiscrimination',
            ),
            link( 'Careers', 'https://careers.columbia.edu/' ),
        ),
    );
}
