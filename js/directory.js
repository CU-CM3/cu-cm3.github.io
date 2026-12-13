import { dissertations } from '../data/dissertations.js';
import { worksByPerson } from './publications.js';

export const thesisByPerson = new Map( dissertations.map( ( thesis ) => [ thesis.person, thesis ] ) );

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

export function memberGroups( people ) {
    return memberRoles.map( ( group ) => {
        const members = people.filter( ( person ) => person.role === group.role );
        if ( group.key === 'doctoral' ) members.sort( ( a, b ) => ( b.phdYear || 0 ) - ( a.phdYear || 0 ) );
        return { ...group, members };
    } );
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
