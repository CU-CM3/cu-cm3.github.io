import { dissertations } from '../data/dissertations.js';
import { formerMembers, lead, members, researcherById } from '../data/people.js';
import { thesisText } from './bibliography.js';
import { createCatalog, directoryText } from './catalog.js';
import { worksByPerson } from './publications.js';

export const thesisByPerson = new Map( dissertations.map( ( thesis ) => [ thesis.person, thesis ] ) );
export const profileLink = ( person ) => '#people/' + person.id;
export const portraitOwner = ( record ) => researcherById.get( record.person ) || record;

export function portraitsInList( records ) {
    return records.map( portraitOwner ).filter( ( person ) => person.image );
}

export const recentWork = dissertations
    .map( ( thesis ) => ( { thesis, author: researcherById.get( thesis.person ) } ) )
    .filter( ( { author } ) => formerMembers.includes( author ) )
    .sort( ( a, b ) => ( b.author.phdYear || b.thesis.year ) - ( a.author.phdYear || a.thesis.year ) )
    .slice( 0, 3 );

export const memberRoles = [
    {
        key: 'doctoral',
        role: 'PhD Student',
        label: 'PhD',
        current: 'PhD students',
        alumni: 'PhD alumni',
    },
    { key: 'ms', role: 'MS Student', label: 'MS', current: 'MS students', alumni: 'MS alumni' },
    {
        key: 'undergraduate',
        role: 'Undergraduate Student',
        label: 'Undergrad',
        current: 'Undergraduates',
        alumni: 'Undergraduate alumni',
    },
    {
        key: 'postdoc',
        role: 'Postdoctoral Researcher',
        label: 'Postdoc',
        current: 'Postdocs',
        alumni: 'Former postdocs',
    },
];

const faculty = { key: 'faculty', role: 'Faculty', current: 'Faculty' };

export const roleFilter = {
    key: 'role',
    field: 'Role',
    label: 'All',
    options: memberRoles.map( ( group ) => [ group.key, group.label ] ),
    test: ( person, key ) =>
        memberRoles.some( ( group ) => group.key === key && group.role === person.role ),
};

function alumniText( person ) {
    const thesis = thesisByPerson.get( person.id );
    const group = memberRoles.find( ( group ) => group.role === person.role );
    return [ directoryText( person ), group.alumni, thesis && thesisText( thesis ) ].join( ' ' );
}

export const alumniCatalog = { items: formerMembers, text: alumniText, filters: [ roleFilter ] };

export function memberGroups( people ) {
    return [ ...memberRoles, faculty ].flatMap( ( group ) => {
        const members = people.filter( ( person ) => !person.leader && person.role === group.role );
        if ( group.key !== 'doctoral' ) return { ...group, members };
        members.sort( ( a, b ) => ( b.phdYear || 0 ) - ( a.phdYear || 0 ) );
        return [
            { ...group, members: members.filter( ( person ) => !person.phdInstitution ) },
            {
                key: 'other-doctoral',
                alumni: 'Qiang Du’s PhD advisees at other institutions',
                members: members.filter( ( person ) => person.phdInstitution ),
            },
        ];
    } );
}

// The portrait viewer and profile links follow the same order as each directory.
export const currentProfiles = [ lead, ...memberGroups( members ).flatMap( ( group ) => group.members ) ];
export const recentGraduates = recentWork.map( ( { author } ) => author );

export function profilesFromList( url, person ) {
    const [ path, query ] = url.split( '?' );
    if ( path === '#people' )
        return formerMembers.includes( person ) ? recentGraduates : currentProfiles;
    if ( path !== '#people/alumni' ) return [];
    const catalog = createCatalog( alumniCatalog, new URLSearchParams( query ) );
    const results = catalog.filter( catalog.find() ).map( ( entry ) => entry.item );
    return memberGroups( results ).flatMap( ( group ) => group.members );
}

export function publicationReference( person ) {
    if ( person.leader ) return { label: 'All publications', href: '#publications' };
    const count = worksByPerson.get( person.id )?.length;
    if ( !count ) return null;
    const label = count + ( count === 1 ? ' publication' : ' publications' );
    return {
        label,
        href: '#publications?author=' + person.id,
        ariaLabel: label + ' by ' + person.name,
    };
}
