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

const faculty = { key: 'faculty', role: 'Faculty', current: 'Faculty' };

export function memberGroups( people ) {
    return [ faculty, ...memberRoles ].flatMap( ( group ) => {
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
