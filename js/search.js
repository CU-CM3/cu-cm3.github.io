import { normalize, matchesQuery, directoryText, projectText } from './catalog.js';
import { sections } from './sections.js';
import { lead, researchers, formerMembers, visitors, collaborators } from '../data/people.js';
import { dissertationLink, dissertations } from '../data/dissertations.js';
import { publicationLink, publicationText, thesisText } from './bibliography.js';
import { publications } from '../data/publications.js';
import { areas, group, resources, seminar } from '../data/group.js';
import { news, newsText } from '../data/news.js';
import { projects, projectLink } from '../data/projects.js';
import { gallerySections, figureLink } from '../data/gallery.js';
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
    if ( !formerMembers.includes( person ) ) return person.role;
    return 'Alumni · ' + ( person.phdYear ? 'PhD ' + person.phdYear : person.role );
}

const pageDetails = {
    '#people/dissertations': 'Doctoral dissertations',
    '#people/visitors': 'Visiting scientists and students',
    '#people/collaborators': 'Collaborating institutions',
    '#publications/saved': 'Saved papers',
    [ archive ]: 'Weekly group seminar ' + seminar.description,
};

export function searchIndex() {
    const entries = [];
    function add( scope, rows, sectionPage = false ) {
        for ( const [ label, url, type, ...fields ] of rows ) {
            entries.push( {
                scope,
                sectionPage,
                label,
                url,
                type,
                title: normalize( label ),
                text: normalize( [ label, type, ...fields ].join( ' ' ) ),
            } );
        }
    }
    add( 'pages', [
        ...sections.map( ( [ name, url ] ) => [
            name,
            url,
            'Page',
            url === '#contact' ? [ lead.email, group.phone, ...group.address ].join( ' ' ) : '',
        ] ),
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
    add( 'people', [
        ...researchers.map( ( p ) => [
            p.name,
            '#people/' + p.id,
            profileLabel( p ),
            directoryText( p ),
            p.academicTitle,
            p.orcid,
            p.leader ? p.email : '',
        ] ),
        ...dissertations.map( ( thesis ) => [
            thesis.title,
            dissertationLink( thesis ),
            'Dissertation · ' + thesis.year,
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
    add(
        'news',
        news.map( ( story ) => [
            story.title,
            '#news/' + story.id,
            story.date ? 'News · ' + story.date.slice( 0, 4 ) : 'News',
            newsText( story ),
        ] ),
    );
    add(
        'projects',
        projects.map( ( p ) => [ p.title, projectLink( p ), 'Project · ' + p.years, projectText( p ) ] ),
    );
    add(
        'gallery',
        gallerySections.flatMap( ( section ) => [
            [ section.title, '#gallery/' + section.id, 'Gallery', section.label, section.summary ],
            ...section.photos.map( ( figure ) => [
                figure.caption,
                figureLink( figure ),
                'Figure · ' + ( section.label || section.title ),
                section.title,
                figure.description,
                figure.credit,
            ] ),
        ] ),
    );
    add( 'seminars', [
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
    // Use exactly the same matching text as the full publication list.
    for ( const paper of publications ) {
        entries.push( {
            scope: 'publications',
            label: paper.title,
            url: publicationLink( paper ),
            type: 'Publication · ' + paper.year,
            title: normalize( paper.title ),
            text: normalize( publicationText( paper ) ),
        } );
    }
    return entries;
}

const variants = new Map(
    researchers.flatMap( ( person ) =>
        ( person.publishedAs || [] ).map( ( name ) => [ normalize( name ), '#people/' + person.id ] ),
    ),
);

export function findResults( index, query, scope = '' ) {
    if ( !query.trim() && !scope ) return index.filter( ( item ) => item.type === 'Page' );
    const matches = matchesQuery( query );
    const exact = normalize( query );
    const profile = variants.get( exact );
    const rank = ( item ) => {
        if ( item.label === query.trim() ) return 4;
        if ( item.title === exact || profile === item.url ) return 3;
        if ( item.title.startsWith( exact ) ) return 2;
        return Number( matches( item.title ) );
    };
    const inScope = ( item ) =>
        !scope || scope === item.scope || ( scope === 'pages' && item.sectionPage );
    const results = index.filter( ( item ) => inScope( item ) && matches( item.text ) );
    return results.sort( ( a, b ) => rank( b ) - rank( a ) );
}
