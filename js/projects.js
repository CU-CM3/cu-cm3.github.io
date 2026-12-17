import { funders, funderId, projectLink, projectPapersLink, projects } from '../data/projects.js';
import { gallerySections } from '../data/gallery.js';
import { news } from '../data/news.js';
import { readingId } from './urls.js';
import { areas } from '../data/group.js';
import { projectText, projectYears } from './catalog.js';
import { element as el, link, printLink } from './ui.js';

export { projectPapersLink };

export { projectPage } from './urls.js';
const byId = new Map( projects.map( ( project ) => [ project.id, project ] ) );
export const findProjectLink = ( query ) => byId.get( readingId( query, 'projects' ) );

export const originalProjects = 'https://cm3.apam.columbia.edu/content/funded-projects';
const awardDate = new Intl.DateTimeFormat( 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
} );
export const dateLabel = ( date ) => awardDate.format( new Date( date ) );

// Show each source only once, even when the project URL points to an award record.
export function projectDetails( project ) {
    const funder = funderId( project );
    const awards = project.awards || [];
    const areaLinks = areas
        .filter( ( area ) => project.areas?.includes( area.id ) )
        .map( ( area ) => [ area.title, '#research/' + area.id ] );
    const stories = news
        .filter( ( story ) => project.news?.includes( story.id ) )
        .map( ( story ) => [ story.title, '#news/' + story.id ] );
    const topics = gallerySections
        .filter( ( section ) => section.project === project.id )
        .map( ( section ) => [ section.title + ' in the research gallery', '#gallery/' + section.id ] );
    const references = [ ...stories, ...( project.links || [] ), ...topics ];
    if ( project.url ) references.push( [ 'Project website', project.url ] );
    const related = [];
    const sources = [ [ 'CM³ funded projects', originalProjects ] ];
    const seen = new Set( [ originalProjects, ...awards.map( ( award ) => award.url ) ] );
    for ( const entry of references ) {
        const [ , url ] = entry;
        if ( seen.has( url ) ) continue;
        seen.add( url );
        if ( url.startsWith( '#' ) ) related.push( entry );
        else sources.push( entry );
    }
    const paperTitle = project.reading ? 'Related reading' : 'Project publications';
    const note =
        project.paperNote ||
        'The award records and the CM³ bibliography both list these publications.';
    return { funder, awards, areaLinks, related, sources, paperTitle, note };
}

function institutionName( name ) {
    return name === 'The Pennsylvania State University' ? 'Pennsylvania State University' : name;
}

export function awardProjectsLink( key, value ) {
    const name = key === 'institution' ? institutionName( value ) : value;
    return '#projects?' + new URLSearchParams( { [ key ]: name } );
}

const awards = projects.flatMap( ( project ) => project.awards || [] );

function nameOptions( names ) {
    return [ ...new Set( names.filter( Boolean ) ) ]
        .sort( ( a, b ) => a.localeCompare( b ) )
        .map( ( name ) => [ name, name ] );
}

// A project can have several awards. Both selections must match the same award.
function matchesAward( project, _, { investigator, institution } ) {
    return project.awards?.some(
        ( award ) =>
            ( !investigator || award.pi === investigator || award.coPi === investigator ) &&
            ( !institution || institutionName( award.institution ) === institution ),
    );
}

export const awardFilters = [
    {
        key: 'investigator',
        field: 'Investigator',
        label: 'All investigators',
        options: nameOptions( awards.flatMap( ( award ) => [ award.pi, award.coPi ] ) ),
        test: matchesAward,
    },
    {
        key: 'institution',
        field: 'Institution',
        label: 'All institutions',
        options: nameOptions( awards.map( ( award ) => institutionName( award.institution ) ) ),
        test: matchesAward,
    },
];

const names = { columbia: funders.columbia, sandia: 'Sandia Labs' };
export const fundedProjectCatalog = {
    items: projects,
    text: projectText,
    lookup: findProjectLink,
    years: projectYears,
    filters: [
        {
            key: 'area',
            field: 'Research area',
            label: 'All research areas',
            options: areas.map( ( area ) => [ area.id, area.title ] ),
            test: ( project, area ) => project.areas?.includes( area ),
        },
        {
            key: 'funder',
            field: 'Funder',
            label: 'All funders',
            options: Object.keys( funders )
                .filter( ( key ) => projects.some( ( project ) => funderId( project ) === key ) )
                .map( ( key ) => [ key, names[ key ] || key.toUpperCase() ] ),
            test: ( project, key ) => funderId( project ) === key,
        },
        ...awardFilters,
    ],
};

export function ProjectRow( { project, tag = 'h3' } ) {
    const title = el( tag, '', link( project.title, printLink( projectLink( project ) ) ) );
    if ( tag !== 'h2' ) {
        return el(
            'article',
            'record project-row',
            el( 'span', 'metadata', project.years + ' · ' + project.sponsor ),
            title,
        );
    }
    const numbers = ( project.awards || [] ).map( ( award ) => award.id ).filter( Boolean );
    const details = [
        project.sponsor,
        numbers.length && ( numbers.length === 1 ? 'Award ' : 'Awards ' ) + numbers.join( ', ' ),
    ];
    const count = ( project.papers || project.reading || [] ).length;
    const label = project.reading
        ? 'Related reading'
        : count + ( count === 1 ? ' publication' : ' publications' );
    const papers =
        count > 0 &&
        link( label, printLink( projectPapersLink( project ) ), {
            class: 'arrow',
            'aria-label': label + ' for ' + project.title,
        } );
    return el(
        'article',
        'record project-row',
        el( 'span', 'metadata', project.years ),
        el( 'div', '', title, el( 'p', 'project-info', details.filter( Boolean ).join( ' · ' ), papers ) ),
    );
}
