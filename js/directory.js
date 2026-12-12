import { dissertations } from '../data/dissertations.js';
import { worksByPerson } from './publications.js';

export const peopleTabs = [
    [ 'Group', '#people' ],
    [ 'Alumni', '#people/alumni' ],
    [ 'Dissertations', '#people/dissertations' ],
    [ 'Visitors', '#people/visitors' ],
    [ 'Collaborators', '#people/collaborators' ],
];
export const thesisByPerson = new Map( dissertations.map( ( thesis ) => [ thesis.person, thesis ] ) );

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
