import { projects, funders, funderId, projectLink } from '../data/projects.js';
import { areas } from '../data/group.js';
import { news } from '../data/news.js';
import { gallerySections } from '../data/gallery.js';
import { publications } from '../data/publications.js';
import {
    element as el,
    heading,
    link,
    copy,
    groupLinks,
    backToList,
    page,
    copyControl,
} from './ui.js';
import { publicationId, publicationText } from './bibliography.js';
import { publicationRow, bibliographyDownload } from './publications.js';
import { catalog, projectText, projectYears } from './catalog.js';

const originalProjects = 'https://cm3.apam.columbia.edu/content/funded-projects';
const awardDate = new Intl.DateTimeFormat( 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
} );

export function projectRow( project, tag = 'h3' ) {
    const title = el( tag, '', link( project.title, projectLink( project ) ) );
    if ( tag !== 'h2' ) {
        return el(
            'article',
            'record project-row',
            el( 'span', 'metadata', project.years + ' · ' + project.sponsor ),
            title,
        );
    }
    const numbers = ( project.awards || [] ).map( ( award ) => award.id ).filter( Boolean );
    const count = project.papers?.length;
    const details = [
        project.sponsor,
        numbers.length && ( numbers.length === 1 ? 'Award ' : 'Awards ' ) + numbers.join( ', ' ),
        count && count + ( count === 1 ? ' publication' : ' publications' ),
    ];
    return el(
        'article',
        'record project-row',
        el( 'span', 'metadata', project.years ),
        el( 'div', '', title, el( 'p', 'project-info', details.filter( Boolean ).join( ' · ' ) ) ),
    );
}

export function projectCatalog( menu ) {
    const names = { columbia: funders.columbia, sandia: 'Sandia Labs' };
    const options = Object.keys( funders )
        .filter( ( key ) => projects.some( ( p ) => funderId( p ) === key ) )
        .map( ( key ) => [ key, names[ key ] || key.toUpperCase() ] );
    return page(
        'Funded Projects',
        menu,
        el(
            'div',
            'project-list',
            catalog( {
                name: 'project',
                items: projects,
                text: projectText,
                years: projectYears,
                searchLabel: 'Search projects',
                placeholder: 'Title, award or investigator',
                filters: [
                    {
                        key: 'area',
                        field: 'Research area',
                        label: 'All research areas',
                        options: areas.map( ( a ) => [ a.id, a.title ] ),
                        test: ( project, area ) => project.areas?.includes( area ),
                    },
                    {
                        key: 'funder',
                        field: 'Funder',
                        label: 'All funders',
                        options,
                        test: ( project, key ) => funderId( project ) === key,
                    },
                ],
                row: ( project ) => projectRow( project, 'h2' ),
                resultAction: () => copyControl( 'Copy link', () => location.href ),
            } ),
        ),
    );
}

function awardRecord( award ) {
    const period =
        award.years ||
        awardDate.format( new Date( award.start ) ) + ' – ' + awardDate.format( new Date( award.end ) );
    const name = award.label || 'Award ' + award.id;
    return el(
        'section',
        'award-record',
        el( 'h3', '', link( name, award.url ) ),
        el(
            'dl',
            'grant-facts',
            el( 'dt', '', award.role || 'Principal investigator' ),
            el( 'dd', '', award.pi ),
            award.coPi && [ el( 'dt', '', 'Co-principal investigator' ), el( 'dd', '', award.coPi ) ],
            el( 'dt', '', 'Institution' ),
            el( 'dd', '', award.institution ),
            el( 'dt', '', 'Funding period' ),
            el( 'dd', '', period ),
        ),
    );
}

function projectPapers( project ) {
    const ids = new Set( project.papers || project.reading || [] );
    if ( !ids.size ) return null;
    const papers = publications.filter( ( paper ) => ids.has( publicationId( paper ) ) );
    const title = project.reading ? 'Related reading' : 'Project publications';
    const note = copy(
        project.paperNote ||
            'The award records and the group bibliography both list these publications.',
    );
    const download = ( items ) => bibliographyDownload( items, 'cm3-' + project.id );
    const row = ( paper ) => publicationRow( paper, 'h3' );
    if ( papers.length <= 5 ) {
        return el(
            'section',
            'block project-papers',
            el( 'div', 'section-title', heading( title ), download( papers ) ),
            note,
            el( 'div', 'entries', papers.map( row ) ),
        );
    }
    return el(
        'section',
        'block project-papers',
        heading( title ),
        note,
        catalog( {
            name: 'publication',
            items: papers,
            text: publicationText,
            years: ( paper ) => [ paper.year ],
            placeholder: 'Search by title, author or DOI',
            limit: 10,
            row,
            resultAction: download,
        } ),
    );
}

export function projectProfile( id ) {
    const project = projects.find( ( item ) => item.id === id );
    if ( !project )
        return page( 'Project not found', link( 'Browse funded projects', '#projects', 'arrow' ) );

    const awards = project.awards || [];
    const areaLinks = areas
        .filter( ( a ) => project.areas?.includes( a.id ) )
        .map( ( a ) => [ a.title, '#research/' + a.id ] );
    const stories = news
        .filter( ( n ) => project.news?.includes( n.id ) )
        .map( ( n ) => [ n.title, '#news/' + n.id ] );
    const topics = gallerySections
        .filter( ( section ) => section.project === project.id )
        .map( ( section ) => [ section.title + ' in the research gallery', '#gallery/' + section.id ] );
    const references = [ ...stories, ...( project.links || [] ), ...topics ];
    if ( project.url ) references.push( [ 'Project website', project.url ] );
    const related = [],
        sources = [ [ 'CM³ funded projects', originalProjects ] ];
    const seen = new Set( [ originalProjects, ...awards.map( ( a ) => a.url ) ] );
    for ( const entry of references ) {
        const [ , url ] = entry;
        if ( seen.has( url ) ) continue;
        seen.add( url );
        if ( url.startsWith( '#' ) ) related.push( entry );
        else sources.push( entry );
    }
    const funder = funderId( project );
    const paperList = projectPapers( project );
    const jump =
        paperList &&
        el(
            'button',
            'jump-papers',
            project.reading ? 'Related reading ↓' : 'Project publications ↓',
        );
    if ( jump )
        jump.onclick = () => {
            const title = paperList.querySelector( 'h2' );
            title.tabIndex = -1;
            title.focus( { preventScroll: true } );
            paperList.scrollIntoView();
        };
    return el(
        'article',
        'wrap page project-profile',
        backToList( '#projects', 'All funded projects' ),
        el(
            'div',
            'detail-overview',
            el(
                'div',
                'project-intro',
                el( 'span', 'metadata', project.sponsor + ' · ' + project.years ),
                el( 'h1', '', project.title ),
                el( 'p', 'lede', project.summary ),
                ( project.paragraphs || [] ).map( copy ),
                el(
                    'div',
                    'project-actions',
                    copyControl( 'Copy link', () => location.href ),
                    jump,
                ),
            ),
            el(
                'section',
                'block funding',
                heading( 'Funding' ),
                el( 'p', '', link( funders[ funder ], '#projects?funder=' + funder ) ),
                el( 'div', 'award-records', awards.map( awardRecord ) ),
                project.listedYears &&
                    el(
                        'p',
                        'archive-period',
                        'The ',
                        link( 'original CM³ project list', originalProjects ),
                        ' gives the period as ',
                        project.listedYears,
                        '.',
                    ),
            ),
        ),
        el(
            'div',
            'detail-links',
            areaLinks.length > 0 &&
                el( 'section', 'block', heading( 'Research areas' ), groupLinks( areaLinks ) ),
            related.length > 0 &&
                el( 'section', 'block', heading( 'Related material' ), groupLinks( related ) ),
            el( 'section', 'block', heading( 'Sources' ), groupLinks( sources ) ),
        ),
        paperList,
    );
}
