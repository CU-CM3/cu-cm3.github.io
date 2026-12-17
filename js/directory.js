import { h } from 'vue';
import { dissertationLink, dissertations } from '../data/dissertations.js';
import { formerMembers, lead, members, researcherById, researchers } from '../data/people.js';
import { publications } from '../data/publications.js';
import { authorProfile, publicationLink, thesisText } from './bibliography.js';
import {
    createCatalog,
    directoryText,
    matchingPassage,
    normalize,
    phdLabel,
    profileNames,
} from './catalog.js';
import { worksByPerson } from './publications.js';
import { profileLink, profilePage, readingId } from './urls.js';

export const thesisByPerson = new Map( dissertations.map( ( thesis ) => [ thesis.person, thesis ] ) );
export { profileLink, profilePage };
export const findProfileLink = ( query ) => researcherById.get( readingId( query, 'people' ) );
export const portraitOwner = ( record ) => researcherById.get( record.person ) || record;

// A shared name alone does not establish a match. Link only people named in the record.
export function BiographyText( { person, text, root } ) {
    if ( !person.mentions ) return text;
    const mentions = person.mentions.map( ( id ) => researcherById.get( id ) );
    const parts = [];
    let start = 0;
    for ( const other of mentions ) {
        const index = text.indexOf( other.name, start );
        if ( index < 0 ) continue;
        const href = root ? root + profilePage( other ) : profileLink( other );
        parts.push( text.slice( start, index ), h( 'a', { href }, other.name ) );
        start = index + other.name.length;
    }
    return [ ...parts, text.slice( start ) ];
}

export function portraitInitials( person ) {
    const parts = person.name.trim().split( /\s+/ );
    return ( parts[ 0 ][ 0 ] + ( parts.length > 1 ? parts.at( -1 )[ 0 ] : '' ) ).toUpperCase();
}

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

export const alumniCatalog = {
    items: formerMembers,
    text: alumniText,
    lookup: findProfileLink,
    filters: [ roleFilter ],
};

const formerRoles = {
    'PhD Student': 'Former doctoral student',
    'MS Student': 'Former MS student',
    'Undergraduate Student': 'Former undergraduate student',
    'Postdoctoral Researcher': 'Former postdoctoral researcher',
};

export function profileRole( person ) {
    if ( person.phdYear ) return phdLabel( person, 'Applied Mathematics PhD' );
    if ( person.leader ) return 'Group leader';
    return formerMembers.includes( person ) ? formerRoles[ person.role ] : person.role;
}

export function academicLinks( person, detail = true ) {
    const links = [];
    if ( person.url )
        links.push( {
            label: person.leader ? 'Faculty profile' : 'Academic profile',
            href: person.url,
        } );
    if ( detail ) {
        if ( person.orcid ) links.push( { label: 'ORCID', href: 'https://orcid.org/' + person.orcid } );
        for ( const [ label, href ] of person.links || [] ) links.push( { label, href } );
    }
    return links;
}

export function profileLabel( person ) {
    if ( person.leader ) return 'Group leader';
    if ( !formerMembers.includes( person ) ) return person.academicTitle || person.role;
    return 'Alumni · ' + ( person.phdYear ? phdLabel( person ) : person.role );
}

const profiles = new Map();

// Test one title at a time. Two unrelated papers must not jointly satisfy a search.
function profileEntries( person ) {
    if ( profiles.has( person ) ) return profiles.get( person );
    const label = profileLabel( person );
    const identity = normalize( [ ...profileNames( person ), label, person.role ].join( ' ' ) );
    const bio = normalize( [ directoryText( person ), label ].join( ' ' ) );
    const titles = [];
    function add( kind, record, url ) {
        const text = [ record.title, record.doi, record.arxiv ].filter( Boolean ).join( ' ' );
        titles.push( { text: identity + ' ' + normalize( text ), kind, title: record.title, url } );
    }
    const thesis = thesisByPerson.get( person.id );
    if ( thesis ) add( 'Dissertation', thesis, dissertationLink( thesis ) );
    for ( const paper of worksByPerson.get( person.id ) || [] ) {
        add( 'Publication', paper, publicationLink( paper ) );
    }
    const entry = { identity, bio, titles };
    profiles.set( person, entry );
    return entry;
}

export function profileMatch( person, test ) {
    const { identity, bio, titles } = profileEntries( person );
    if ( test( identity ) ) return {};
    if ( test( bio ) ) {
        if ( person.orcid && test( 'orcid ' + person.orcid.replaceAll( '-', '' ) ) )
            return { excerpt: 'ORCID ' + person.orcid };
        const details = [ person.detail, person.bio ];
        const excerpt = matchingPassage( details, ( text ) => test( identity + ' ' + normalize( text ) ) );
        return { excerpt: excerpt || person.detail || person.bio };
    }
    return titles.find( ( title ) => test( title.text ) );
}

const directoryRoles = [ { ...faculty, label: 'Faculty' }, ...memberRoles ];
const degreeYears = [ ...new Set( researchers.map( ( person ) => person.phdYear ).filter( Boolean ) ) ];
export const surname = ( person ) => person.name.split( ' ' ).at( -1 );
export const surnameInitial = ( person ) => surname( person )[ 0 ].toUpperCase();
const initials = [ ...new Set( researchers.map( surnameInitial ) ) ].sort();
const names = new Map();
for ( const person of researchers ) {
    for ( const name of [ person.name, ...( person.publishedAs || [] ) ] ) {
        const key = normalize( name );
        if ( names.has( key ) && names.get( key ) !== person ) names.set( key, null );
        else names.set( key, person );
    }
}
export const profileCatalog = {
    items: [ ...researchers ].sort(
        ( a, b ) => surname( a ).localeCompare( surname( b ), 'en' ) || a.name.localeCompare( b.name, 'en' ),
    ),
    // An exact full name identifies the profile even when other biographies mention it.
    lookup: ( query ) => findProfileLink( query ) || names.get( normalize( query ) ),
    match: profileMatch,
    filters: [
        {
            key: 'group',
            field: 'Membership',
            label: 'All members',
            options: [
                [ 'current', 'Current members' ],
                [ 'alumni', 'Alumni' ],
            ],
            test: ( person, key ) => formerMembers.includes( person ) === ( key === 'alumni' ),
        },
        {
            key: 'role',
            field: 'Role at CM³',
            label: 'All roles',
            options: directoryRoles.map( ( group ) => [ group.key, group.label ] ),
            test: ( person, key ) =>
                directoryRoles.some( ( group ) => group.key === key && group.role === person.role ),
        },
        {
            key: 'phd',
            field: 'PhD year',
            label: 'All years',
            summary: ( year ) => 'PhD in ' + year,
            options: degreeYears.sort( ( a, b ) => b - a ).map( ( year ) => [ String( year ), String( year ) ] ),
            test: ( person, year ) => String( person.phdYear ) === year,
        },
        {
            key: 'initial',
            field: 'Last name',
            label: 'All initials',
            summary: ( letter ) => 'Last name starts with ' + letter,
            options: initials.map( ( letter ) => [ letter, 'Starts with ' + letter ] ),
            test: ( person, letter ) => surnameInitial( person ) === letter,
        },
    ],
};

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
    if ( path === '#people/directory' ) {
        const catalog = createCatalog( profileCatalog, new URLSearchParams( query ) );
        return catalog.filter( catalog.find() ).map( ( entry ) => entry.item );
    }
    if ( path !== '#people/alumni' ) return [];
    const catalog = createCatalog( alumniCatalog, new URLSearchParams( query ) );
    const results = catalog.filter( catalog.find() ).map( ( entry ) => entry.item );
    return memberGroups( results ).flatMap( ( group ) => group.members );
}

// Only current members have publication lists on People pages. Keep all bylines searchable.
export function profilePublications( person ) {
    if ( !members.some( ( member ) => member.id === person.id ) ) return [];
    return person.leader ? publications : worksByPerson.get( person.id ) || [];
}

export function publicationReference( person ) {
    const count = profilePublications( person ).length;
    if ( !count ) return null;
    if ( person.leader ) return { label: 'All publications', href: '#publications' };
    const label = count + ( count === 1 ? ' publication' : ' publications' );
    return {
        label,
        href: '#publications?author=' + person.id,
        ariaLabel: label + ' by ' + person.name,
    };
}

// Count only bylines that identify both authors. The group leader already has a
// link to the full bibliography. Do not infer authorship from a name in a title.
export function coauthoredPapers( person ) {
    if ( person.leader ) return [];
    const counts = new Map();
    for ( const paper of worksByPerson.get( person.id ) || [] ) {
        if ( !paper.authors ) continue;
        const authors = new Set( paper.authors.map( authorProfile ).filter( Boolean ) );
        if ( !authors.has( researcherById.get( person.id ) ) ) continue;
        for ( const other of authors ) {
            if ( other.id === person.id || other.leader ) continue;
            counts.set( other, ( counts.get( other ) || 0 ) + 1 );
        }
    }
    return Array.from( counts, ( [ other, count ] ) => ( {
        other,
        count,
        href: '#publications?' + new URLSearchParams( { q: other.name, author: person.id } ),
        label: count === 1 ? '1 paper' : count + ' papers',
    } ) ).sort( ( a, b ) => b.count - a.count || a.other.name.localeCompare( b.other.name ) );
}
