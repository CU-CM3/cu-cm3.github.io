import { projectLink, projects } from '../data/projects.js';
import { element as el, link } from './ui.js';

export const projectPapersLink = ( project ) => projectLink( project ) + '?papers';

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

export function ProjectRow( { project, tag = 'h3' } ) {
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
        link( label, projectPapersLink( project ), {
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
