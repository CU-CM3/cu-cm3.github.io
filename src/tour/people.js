import { formerMembers, researchers, visitors } from '../../data/people.js';
import { dissertationLink, dissertations } from '../../data/dissertations.js';
import { news } from '../../data/news.js';
import { createCatalog, directoryText } from '../../js/catalog.js';
import {
    currentProfiles,
    memberGroups,
    portraitInitials,
    portraitOwner,
    profileLink,
    profilesFromList,
    thesisByPerson,
} from '../../js/directory.js';
import { recordsFromList } from '../../js/publication-lists.js';
import { linkedByline, worksByPerson } from '../../js/publications.js';
import { searchSequence } from '../../js/search.js';

// Follow the order in the directory. A visitor may also have a member profile.
// Keep both records, including the institution and dates of the visit.
const alumni = memberGroups( formerMembers ).flatMap( ( group ) => group.members );
export const groups = [
    { title: 'Current members', label: 'Members', entries: currentProfiles },
    { title: 'Alumni', label: 'Alumni', entries: alumni },
    { title: 'Visitors', label: 'Visitors', entries: visitors, visits: true },
];

function groupPortraits( group ) {
    return group.entries.map( ( entry, offset ) => {
        const person = portraitOwner( entry );
        return {
            group,
            person,
            visit: group.visits ? entry.detail : undefined,
            index: group.start + offset,
            papers: worksByPerson.get( person.id ) || [],
        };
    } );
}

export const portraits = [];
for ( const group of groups ) {
    group.start = portraits.length;
    portraits.push( ...groupPortraits( group ) );
}

export function portraitIndex( id ) {
    if ( !id ) return;
    if ( id === 'alumni' ) return groups[ 1 ].start;
    if ( id === 'visitors' ) return groups[ 2 ].start;
    const profile = id.replace( /^dissertations\//, '' );
    return portraits.find( ( { person } ) => person.id === profile )?.index;
}

function directoryList( path, person, thesis, search ) {
    const [ address, query ] = path.split( '?' );
    if ( thesis || ( !person && address === '#people/dissertations' ) ) {
        const papers = search
            ? searchSequence( dissertations, dissertationLink, search.searchQuery )
            : recordsFromList( address === '#people/dissertations' ? path : '#people/dissertations' );
        return { title: 'Theses', entries: papers.map( portraitOwner ), theses: true };
    }
    if ( search )
        return {
            title: 'Results',
            entries: searchSequence( researchers, profileLink, search.searchQuery ),
        };
    if ( address === '#people/visitors' ) {
        const catalog = createCatalog(
            { items: visitors, text: directoryText },
            new URLSearchParams( query ),
        );
        return { title: 'Results', entries: catalog.find().map( ( row ) => row.item ), visits: true };
    }
    if ( address === '#people' && !person ) return;
    const entries = profilesFromList( path, person );
    if ( address === '#people' ) return { title: 'Recent PhDs', label: 'Recent', entries };
    const year = new URLSearchParams( query ).get( 'phd' );
    if ( year && entries.length && entries.every( ( person ) => String( person.phdYear ) === year ) )
        return { title: 'PhD in ' + year, label: year, entries };
    return { title: query ? 'Results' : 'Directory', entries };
}

// A filtered directory belongs to one visit. Append its cards after the
// permanent groups so that credits and bylines keep their original indices.
export function openDirectory( id, path = '', origin ) {
    const index = portraitIndex( id );
    const person = id !== 'alumni' && id !== 'visitors' ? portraits[ index ]?.person : undefined;
    const thesis = id?.startsWith( 'dissertations/' );
    if ( thesis && !thesisByPerson.has( person?.id ) ) return {};
    const from = person ? origin?.from || '' : path;
    const search = person && origin?.fromSearch ? origin : undefined;
    const result = directoryList( from, person, thesis, search );
    if ( !result?.entries.length ) return { index: person ? index : undefined };
    const offset = person
        ? result.entries.findIndex( ( entry ) => portraitOwner( entry ) === person )
        : 0;
    if ( offset < 0 ) return { index };
    const same = groups.find(
        ( group ) =>
            group.entries.length === result.entries.length &&
            group.entries.every( ( entry, i ) => entry === result.entries[ i ] ),
    );
    if ( same ) return { index: same.start + offset };
    const extra = { label: result.title, ...result, start: portraits.length };
    return { index: extra.start + offset, extra };
}

export function portraitBoard( extra ) {
    if ( !extra ) return { groups, portraits };
    return { groups: [ ...groups, extra ], portraits: [ ...portraits, ...groupPortraits( extra ) ] };
}

// Preserve the printed name, including initials in older records.
// Each linked portrait also lists this publication.
export function portraitByline( paper ) {
    const parts = linkedByline( paper, ( person, name = paper.coauthors || person.name ) => {
        const entry = portraits[ portraitIndex( person.id ) ];
        return entry?.papers.includes( paper ) ? { name, index: entry.index } : name;
    } );
    return Array.isArray( parts ) ? parts : [ parts ];
}

// The story lists the graduates and their photographs in different orders.
// Pair each named photograph with the matching directory record.
export const graduation = news.find( ( item ) => item.id === 'graduation-celebtration' );
export const graduates = [
    [ 'zirui-xu', 'news/Zirui--hooding_0.webp' ],
    [ 'ling-lan', 'news/Ling-hooding_0.webp' ],
    [ 'edith-jin-zhang', 'news/Edith-hooding.webp' ],
    [ 'madison-ann-ihrig', 'news/Madison-hooding_0.webp' ],
].map( ( [ id, file ] ) => ( {
    profile: portraits[ portraitIndex( id ) ],
    photo: graduation.images.find( ( image ) => image[ 0 ] === file ),
    thesis: thesisByPerson.get( id ),
} ) );

// Only the board needs these fields. Keep biographies and publications
// on the main thread. Use the directory's crop for each square print.
export function portraitCards( path, entries = portraits ) {
    return entries.map( ( { group, person } ) => ( {
        group: group.title,
        start: group.start,
        count: group.entries.length,
        name: person.name,
        initials: portraitInitials( person ),
        file: path( person.image ),
        position: person.imagePosition,
        scale: person.imageScale,
    } ) );
}
