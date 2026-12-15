import {
    normalize,
    matchesQuery,
    matchingPassage,
    directoryText,
    nameInitials,
    phdLabel,
    profileNames,
    projectText,
} from './catalog.js';
import { dateText } from './dates.js';
import { newsPreview } from './news-preview.js';
import { meshPaperId } from './mesh-shapes.js';
import { sections } from './sections.js';
import { lead, researchers, formerMembers, visitors, collaborators } from '../data/people.js';
import { dissertationLink, dissertations } from '../data/dissertations.js';
import {
    byline,
    displayName,
    publicationLink,
    publicationText,
    thesisText,
} from './bibliography.js';
import { publications } from '../data/publications.js';
import { areas, bibliographies, group, groupLunch, resources, seminar } from '../data/group.js';
import { news, newsText } from '../data/news.js';
import { projects, projectLink } from '../data/projects.js';
import { gallerySections, figureLink } from '../data/gallery.js';
import { figureText } from './gallery-filter.js';
import { meeting, semesters } from '../data/seminars.js';
import {
    archive,
    program,
    seminarDateLabel,
    seminarDates,
    seminarLink,
    sessionText,
    termLink,
} from './seminar-schedule.js';

function profileLabel( person ) {
    if ( person.leader ) return 'Group leader';
    if ( !formerMembers.includes( person ) ) return person.academicTitle || person.role;
    return 'Alumni · ' + ( person.phdYear ? phdLabel( person ) : person.role );
}

function contextPreview( query, heading, details ) {
    if ( !query ) return;
    const matches = matchesQuery( query );
    const shown = normalize( heading );
    if ( matches( shown ) ) return;
    return matchingPassage( details, ( text ) => matches( shown + ' ' + normalize( text ) ) );
}

const pageDetails = {
    '#home': [
        'CM³ group website',
        group.title,
        group.department,
        group.university,
        group.focus,
        'Spherical Voronoi mesh with 128 cells. Compare cell distances and shortest paths.',
        'Sphere, ellipsoid, torus, cylinder, cone, hexagonal prism, square pyramid, tetrahedron, cube, octahedron, dodecahedron, and icosahedron.',
    ].join( ' ' ),
    '#research': [
        ...group.overview,
        'Collaborations',
        'Student and postdoctoral research opportunities',
    ].join( ' ' ),
    '#people': 'Current members, faculty, postdocs and students',
    '#people/dissertations': 'Doctoral dissertations',
    '#people/visitors': 'Visiting scientists and students',
    '#people/collaborators': 'Collaborating institutions',
    '#publications/saved': 'Saved papers',
    '#publications': bibliographies.map( ( [ name ] ) => name ).join( ' ' ),
    '#news': 'RSS feed',
    '#seminars': 'Seminars and events',
    '#contact': [
        'Email, office phone and address',
        lead.name,
        lead.email,
        group.phone,
        group.phone.replace( /\D/g, '' ),
        'Building map and accessibility',
        ...group.address,
        ...group.affiliations.map( ( [ name ] ) => name ),
    ].join( ' ' ),
    [ archive ]: seminar.description,
};

let cachedIndex;
export function searchIndex() {
    if ( cachedIndex ) return cachedIndex;
    const entries = [];
    // Collections with a results link must match the same records as their catalog.
    function addRecord( scope, label, url, type, text, options ) {
        entries.push( {
            scope,
            label,
            url,
            type,
            text: normalize( text ),
            title: normalize( label ),
            ...options,
        } );
    }
    function add( scope, rows, sectionPage = false ) {
        for ( const [ label, url, type, ...fields ] of rows ) {
            addRecord( scope, label, url, type, [ label, type, ...fields ].join( ' ' ), { sectionPage } );
        }
    }
    add( 'pages', [
        ...sections.map( ( [ name, url ] ) => [ name, url, 'Page', pageDetails[ url ] ] ),
        [ 'Site map', '#sitemap', 'Page', 'Navigation sitemap' ],
    ] );
    for ( const [ name, path, pages ] of sections ) {
        if ( !pages ) continue;
        // Keep the directories and archive in their original search scopes as well as Pages.
        const scope = [ '#people', '#seminars' ].includes( path ) ? path.slice( 1 ) : 'pages';
        add(
            scope,
            pages.map( ( [ label, url ] ) => [ label, url, name, pageDetails[ url ] ] ),
            true,
        );
    }
    add( 'pages', [
        ...areas.map( ( a ) => [
            a.title,
            '#research/' + a.id,
            'Research',
            a.description,
            a.examples,
            ...( a.topics || [] ),
        ] ),
        ...resources.map( ( [ label ] ) => [ label, '#resources', 'Resources' ] ),
    ] );
    for ( const person of researchers ) {
        const type = profileLabel( person );
        addRecord(
            'people',
            person.name,
            '#people/' + person.id,
            type,
            [ directoryText( person ), type, person.leader ? person.email : '' ].join( ' ' ),
            {
                preview: ( query ) =>
                    contextPreview( query, person.name + ' ' + type, [
                        person.detail,
                        person.bio,
                        person.academicTitle,
                    ] ),
            },
        );
    }
    add( 'people', [
        ...dissertations.map( ( thesis ) => [
            thesis.title,
            dissertationLink( thesis ),
            'Dissertation · ' + thesis.year + ' · ' + displayName( thesis.author ),
            thesisText( thesis ),
        ] ),
        ...visitors.map( ( p ) => [
            p.name,
            '#people/visitors?' + new URLSearchParams( { q: p.name } ),
            'Visitors',
            directoryText( p ),
        ] ),
        ...collaborators.map( ( p ) => [
            p.name,
            '#people/collaborators?' + new URLSearchParams( { q: p.name } ),
            'Collaborators',
            directoryText( p ),
        ] ),
    ] );
    for ( const story of news ) {
        addRecord(
            'news',
            story.title,
            '#news/' + story.id,
            story.date ? 'News · ' + dateText( story.date ) : 'News',
            newsText( story ),
            { preview: ( query ) => newsPreview( story, query )?.text },
        );
    }
    for ( const project of projects ) {
        const type = [ 'Project', project.years, project.sponsor ].join( ' · ' );
        addRecord( 'projects', project.title, projectLink( project ), type, projectText( project ), {
            preview: ( query ) =>
                contextPreview( query, project.title + ' ' + type, [
                    ...( project.awards || [] ).map( ( award ) =>
                        [
                            award.label || 'Award ' + award.id,
                            award.pi,
                            award.coPi,
                            award.institution,
                        ]
                            .filter( Boolean )
                            .join( ' · ' ),
                    ),
                    project.summary,
                    ...( project.paragraphs || [] ),
                    project.paperNote,
                ] ),
        } );
    }
    add(
        'gallery',
        gallerySections.flatMap( ( section ) => [
            [ section.title, '#gallery/' + section.id, 'Gallery', section.label, section.summary ],
            ...section.photos.map( ( figure ) => [
                figure.caption,
                figureLink( figure ),
                'Figure · ' + ( section.label || section.title ),
                figureText( section, figure ),
            ] ),
        ] ),
    );
    add( 'seminars', [
        [
            'Group lunch',
            '#seminars',
            'Events · ' + seminarDateLabel( groupLunch.date ) + ' · ' + groupLunch.guest,
            groupLunch.date,
            groupLunch.venue,
            groupLunch.photo[ 1 ],
            ...nameInitials( groupLunch.guest.replace( /^Prof\. /, '' ) ),
        ],
        [
            meeting.title,
            program,
            'Events',
            meeting.date,
            ...meeting.paragraphs,
            ...meeting.sessions.map( sessionText ),
        ],
        ...semesters.map( ( term ) => [ term.term, termLink( term ), 'Seminars', term.note ] ),
        ...seminarDates().map( ( entry ) => {
            const date = seminarDateLabel( entry.date );
            const details = [
                'Seminar',
                entry.title && date,
                entry.start,
                entry.online ? 'Online' : entry.room,
                entry.speaker,
            ];
            return [
                entry.title || date,
                seminarLink( entry ),
                details.filter( Boolean ).join( ' · ' ),
                entry.term.term,
                sessionText( entry ),
            ];
        } ),
    ] );
    for ( const paper of publications ) {
        const kind = paper.book ? 'Book' : paper.status || 'Publication';
        const link = publicationLink( paper );
        const mesh =
            link === '#publications/' + meshPaperId
                ? ' Open the interactive Voronoi mesh in full screen. Change the cell count from 16 to 512 cells.'
                : '';
        addRecord(
            'publications',
            paper.title,
            link,
            [ kind, paper.year, paper.journal ].filter( Boolean ).join( ' · ' ),
            publicationText( paper ) + mesh,
            { preview: () => byline( paper ) },
        );
    }
    cachedIndex = entries;
    return entries;
}

// Keep the search ranking while moving between records of the same kind.
export function searchSequence( items, link, query ) {
    if ( !query?.trim() ) return items;
    const records = new Map( items.map( ( item ) => [ link( item ), item ] ) );
    return findResults( searchIndex(), query )
        .map( ( result ) => records.get( result.url ) )
        .filter( Boolean );
}

const profileTerms = new Map(
    researchers.map( ( person ) => [
        '#people/' + person.id,
        new Set( profileNames( person ).map( normalize ) ),
    ] ),
);

export function inSection( rows, scope ) {
    if ( !scope ) return rows;
    return rows.filter( ( item ) => scope === item.scope || ( scope === 'pages' && item.sectionPage ) );
}

export function findResults( index, query, scope = '' ) {
    if ( !query.trim() && !scope ) return index.filter( ( item ) => item.type === 'Page' );
    const matches = matchesQuery( query );
    const exact = normalize( query );
    const words = ' ' + exact + ' ';
    const rank = ( item ) => {
        if ( item.label === query.trim() ) return 5;
        if ( item.title === exact || profileTerms.get( item.url )?.has( exact ) ) return 4;
        // Prefer a complete word (Lin) over the start of a different name (Ling).
        if ( ( ' ' + item.title + ' ' ).includes( words ) ) return 3;
        if ( item.title.startsWith( exact ) ) return 2;
        return Number( matches( item.title ) );
    };
    const results = inSection( index, scope ).filter( ( item ) => matches( item.text ) );
    if ( !exact ) return results;
    return results
        .map( ( item ) => ( { item, rank: rank( item ) } ) )
        .sort( ( a, b ) => b.rank - a.rank )
        .map( ( row ) => row.item );
}
