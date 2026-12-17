import { h } from 'vue';
import { funders, projectLink, projects } from '../data/projects.js';
import { dateLabel, originalProjects, projectDetails, projectPage } from '../js/projects.js';
import { projectCatalog } from '../js/publication-lists.js';
import { link } from '../js/ui.js';
import { readingList, readingPagesPlugin } from './reading-pages.js';
import { paperList, renderResearchPage, researchTemplate } from './research-pages.js';

const archive = 'projects/';
const pages = new Map( [ [ archive + 'index.html', null ] ] );
for ( const project of projects ) {
    const path = projectPage( project );
    if ( !/^[a-z0-9-]+$/.test( project.id ) || pages.has( path ) )
        throw new Error( 'Invalid or duplicate project ID: ' + project.id );
    pages.set( path, project );
}
export const projectInputs = [ ...pages.keys() ];

function projectIndex() {
    return h(
        'ul',
        { class: 'links project-index' },
        projects.map( ( project ) => {
            const ids = ( project.awards || [] ).map( ( award ) => award.id ).filter( Boolean );
            const awards = ids.length && ( ids.length === 1 ? 'Award ' : 'Awards ' ) + ids.join( ', ' );
            return h( 'li', { id: project.id, tabindex: -1 }, [
                h( 'a', { href: '../' + projectPage( project ) }, [
                    h( 'span', { class: 'metadata' }, project.years ),
                    h( 'div', [
                        h( 'h2', project.title ),
                        h( 'small', [ project.sponsor, awards ].filter( Boolean ).join( ' · ' ) ),
                    ] ),
                ] ),
            ] );
        } ),
    );
}

function awardRecord( award ) {
    const time = ( date ) => h( 'time', { datetime: date }, dateLabel( date ) );
    return h( 'section', { class: 'award-record' }, [
        h( 'h3', [ link( award.label || 'Award ' + award.id, award.url ) ] ),
        h( 'dl', { class: 'grant-facts' }, [
            h( 'dt', award.role || 'Principal investigator' ),
            h( 'dd', award.pi ),
            award.coPi && h( 'dt', 'Co-principal investigator' ),
            award.coPi && h( 'dd', award.coPi ),
            h( 'dt', 'Institution' ),
            h( 'dd', award.institution ),
            h( 'dt', 'Funding period' ),
            h( 'dd', award.years || [ time( award.start ), ' – ', time( award.end ) ] ),
        ] ),
    ] );
}

function projectRecord( project ) {
    const { funder, awards, areaLinks, related, sources, paperTitle, note } =
        projectDetails( project );
    const papers = projectCatalog( project ).items;
    const index = projects.indexOf( project );
    const step = ( other, label, rel ) =>
        other && h( 'a', { href: '../' + projectPage( other ), rel }, [ h( 'span', label ), other.title ] );
    const section = ( title, links ) =>
        links.length > 0 && h( 'section', { class: 'block' }, [ h( 'h2', title ), readingList( links ) ] );
    return [
        h( 'div', { class: 'metadata' }, project.sponsor + ' · ' + project.years ),
        h( 'p', { class: 'lede' }, project.summary ),
        ...( project.paragraphs || [] ).map( ( text ) => h( 'p', text ) ),
        papers.length > 0 &&
            h(
                'a',
                { class: 'paper-jump', href: '#papers' },
                paperTitle + ' (' + papers.length + ') ↓',
            ),
        h( 'section', { class: 'block funding' }, [
            h( 'h2', 'Funding' ),
            h( 'p', funders[ funder ] ),
            h( 'div', { class: 'award-records' }, awards.map( awardRecord ) ),
            project.listedYears &&
                h( 'p', { class: 'archive-period' }, [
                    'The ',
                    link( 'original CM³ project list', originalProjects ),
                    ' gives the period as ' + project.listedYears + '.',
                ] ),
        ] ),
        h( 'div', { class: 'research-lists' }, [
            section( 'Research areas', areaLinks ),
            section( 'Related material', related ),
            section( 'Sources', sources ),
        ] ),
        papers.length > 0 &&
            h( 'section', { class: 'block', id: 'papers', tabindex: -1 }, [
                h( 'h2', paperTitle ),
                h( 'p', note ),
                paperList( papers, 'projects/cm3-' + project.id ),
            ] ),
        h( 'nav', { 'aria-label': 'Projects', class: 'project-steps' }, [
            step( projects[ index - 1 ], '← Previous project', 'prev' ),
            step( projects[ index + 1 ], 'Next project →', 'next' ),
        ] ),
    ];
}

export function renderProject( template, project ) {
    if ( !project ) {
        const description =
            'Browse ' +
            projects.length +
            ' funded CM³ projects, their award records and related publications.';
        return renderResearchPage(
            template,
            { title: 'Funded projects', description, type: 'website', path: archive },
            '#projects',
            'Search projects',
            [ projectIndex() ],
        );
    }
    return renderResearchPage(
        template,
        { title: project.title, description: project.summary, path: projectPage( project ) },
        projectLink( project ),
        'Interactive project',
        projectRecord( project ),
    );
}

export function projectPagesPlugin() {
    return readingPagesPlugin( 'projects', pages, researchTemplate, renderProject );
}
