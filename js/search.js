import {
    normalize,
    createCatalog,
    matchesQuery,
    matchingPassage,
    directoryText,
    nameInitials,
    profileNames,
    projectText,
} from './catalog.js';
import { dateText } from './dates.js';
import { pastedLink } from './list-links.js';
import { offlineEdition } from './urls.js';
import {
    findProfileLink,
    profileCatalog,
    profileLabel,
    profileLink,
    profileMatch,
} from './directory.js';
import { findStoryLink, newsLink } from './news-archive.js';
import { findProjectLink } from './projects.js';
import { newsPreview } from './news-preview.js';
import { resolveReference } from './references.js';
import { areaListLink, readingAreas, versionsLink } from './publication-lists.js';
import { meshDescription, meshPath, shapeNames } from './mesh-shapes.js';
import { readingDestination, sections } from './sections.js';
import { lead, researchers, visitors, collaborators } from '../data/people.js';
import { dissertationLink, dissertations } from '../data/dissertations.js';
import {
    byline,
    displayName,
    journalName,
    publicationById,
    publicationLink,
    publicationText,
    thesisText,
} from './bibliography.js';
import { publications } from '../data/publications.js';
import {
    areas,
    bibliographies,
    group,
    groupLunch,
    icmLecture,
    resourceGroups,
    resources,
    seminar,
} from '../data/group.js';
import { news, newsText } from '../data/news.js';
import { projects, projectLink } from '../data/projects.js';
import { gallerySections, figureLink, lloydDemo } from '../data/gallery.js';
import { figureText, matchingGalleryGroups } from './gallery-filter.js';
import { meeting, semesters } from '../data/seminars.js';
import {
    archive,
    program,
    seminarCatalog,
    seminarDateLabel,
    seminarDates,
    seminarDestination,
    seminarLink,
    sessionText,
    termLink,
} from './seminar-schedule.js';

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
        shapeNames,
    ].join( ' ' ),
    '#research': [
        ...group.overview,
        'Collaborations',
        'Student and postdoctoral research opportunities',
    ].join( ' ' ),
    '#resources': resourceGroups.map( ( section ) => section.title ).join( ' ' ),
    '#people': 'Current members, faculty, postdocs and students',
    '#people/directory':
        'Find current members and alumni by name, research topic or degree year. People A–Z reading view.',
    '#people/dissertations': 'Doctoral dissertations',
    '#people/visitors': 'Visiting scientists and students',
    '#people/collaborators': 'Collaborating institutions',
    '#publications/saved':
        'Saved papers. Paste references, open a BibTeX, RIS or CSL JSON file and share a reading list.',
    '#publications': 'Full bibliography. ' + bibliographies.map( ( [ name ] ) => name ).join( ' ' ),
    '#news': 'RSS feed, reading view, stories by year, topic and person',
    '#news/images': 'Browse photos, diagrams and illustrations from news stories',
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
    [ archive ]:
        seminar.description + ' Browse by month, term or location. Download the schedule as CSV.',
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
        [
            'Site map',
            '#sitemap',
            'Page',
            'Navigation sitemap',
            offlineEdition ? 'Download offline edition ZIP' : '',
        ],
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
        ...readingAreas.map( ( area ) => [
            area.title,
            areaListLink( area ),
            'Reading list · Selected publications',
        ] ),
        [
            'Paper and preprint',
            versionsLink,
            'Publications',
            'Separate citation files for published papers and arXiv preprints. BibTeX, RIS and CSL JSON.',
        ],
        ...resources
            .filter( ( [ , href ] ) => !href.startsWith( '#' ) )
            .map( ( [ label, , terms ] ) => [ label, '#resources', 'Resources', terms ] ),
    ] );
    // Focus the video link for a lecture search. A title search should still find the paper first.
    const lectureTitle = publicationById.get( icmLecture.paper ).title;
    const lectureType = 'ICM 2018 lecture · Qiang Du';
    addRecord(
        'pages',
        icmLecture.action,
        '#resources',
        lectureType,
        [
            lectureTitle,
            lectureType,
            icmLecture.action,
            icmLecture.summary,
            'Video recording · International Congress of Mathematicians · Rio de Janeiro',
        ].join( ' ' ),
        { preview: () => lectureTitle },
    );
    for ( const person of researchers ) {
        const type = profileLabel( person );
        addRecord(
            'people',
            person.name,
            '#people/' + person.id,
            type,
            [ directoryText( person ), type, person.leader ? person.email : '' ].join( ' ' ),
            {
                person,
                preview: ( query ) => {
                    if ( !query ) return;
                    const passage = contextPreview( query, person.name + ' ' + type, [
                        person.detail,
                        person.bio,
                        person.academicTitle,
                    ] );
                    if ( passage ) return passage;
                    const match = profileMatch( person, matchesQuery( query ) );
                    if ( match?.title ) return match.kind + ' · ' + match.title;
                    return match?.excerpt;
                },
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
    add( 'gallery', [
        [
            lloydDemo.title,
            lloydDemo.path,
            'Interactive gallery',
            'Centroidal Voronoi tessellations, generators, centroids, mean squared distance. Edit starting points and move dots.',
        ],
    ] );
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
        const mesh = link === meshPath;
        addRecord(
            'publications',
            paper.title,
            link,
            [ kind, paper.year, paper.preprintWithdrawn && 'Preprint withdrawn', journalName( paper ) ]
                .filter( Boolean )
                .join( ' · ' ),
            publicationText( paper ),
            {
                preview: ( query ) =>
                    ( mesh && contextPreview( query, paper.title, [ meshDescription, shapeNames ] ) ) ||
                    byline( paper ),
            },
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

// The People, Gallery and Seminars sections also contain other pages. Count only
// the profiles, figures or dates that the destination can actually display.
export function catalogResult( scope, query, rows ) {
    if ( !rows.length || rows[ 0 ].href ) return;
    const params = new URLSearchParams();
    if ( query ) params.set( 'q', query );
    const suffix = params.size ? '?' + params : '';
    const link = ( path, count, noun ) =>
        count
            ? {
                  href: path + suffix,
                  label: 'View ' + count + ' ' + noun + ( count === 1 ? '' : 's' ),
              }
            : undefined;
    if ( scope === 'people' )
        return link(
            '#people/directory',
            createCatalog( profileCatalog, params ).find().length,
            'profile',
        );
    if ( scope === 'seminars' )
        return link( archive, createCatalog( seminarCatalog, params ).find().length, 'seminar date' );
    if ( scope === 'gallery' ) {
        const figures = matchingGalleryGroups( '', query ).reduce(
            ( sum, group ) => sum + group.figures.length,
            0,
        );
        return link( '#gallery', figures, 'figure' );
    }
    const section = scope || 'publications';
    if ( ![ 'publications', 'projects', 'news' ].includes( section ) ) return;
    const count = inSection( rows, section ).length;
    if ( !count || ( !scope && count <= 6 ) ) return;
    const noun = { publications: 'publication', projects: 'project', news: 'news item' }[ section ];
    const label = count === 1 ? 'View in ' + section : 'View all ' + count + ' ' + noun + 's';
    return { label, href: '#' + section + suffix };
}

export function findResults( index, query, scope = '' ) {
    if ( !query.trim() && !scope ) return index.filter( ( item ) => item.type === 'Page' );
    const linked = pastedLink( index, query );
    if ( linked ) return inSection( [ linked ], scope );
    const profile = findProfileLink( query );
    const story = findStoryLink( query );
    const project = findProjectLink( query );
    const destination =
        ( profile && profileLink( profile ) ) ||
        ( story && newsLink( story ) ) ||
        ( project && projectLink( project ) ) ||
        seminarDestination( query ) ||
        readingDestination( query );
    if ( destination ) {
        // A resource page has separate keyword entries for its links. Pasting
        // the page address should return the page once.
        const item = inSection( index, scope ).find( ( row ) => row.url === destination );
        return item ? [ item ] : [];
    }
    const reference = resolveReference( query );
    if ( reference ) {
        const url = reference.person ? dissertationLink( reference ) : publicationLink( reference );
        return inSection( index, scope ).filter( ( item ) => item.url === url );
    }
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
    // A title can identify a researcher whose biography omits that topic.
    // Rank these profiles after direct matches, including the papers themselves.
    const related = [];
    const results = inSection( index, scope ).filter( ( item ) => {
        if ( matches( item.text ) ) return true;
        if ( item.person && profileMatch( item.person, matches )?.title ) related.push( item );
        return false;
    } );
    if ( !exact ) return results;
    return results
        .map( ( item ) => ( { item, rank: rank( item ) } ) )
        .sort( ( a, b ) => b.rank - a.rank )
        .map( ( row ) => row.item )
        .concat( related );
}
