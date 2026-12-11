import {
    lead,
    members,
    formerMembers,
    researcherById,
    visitors,
    collaborators,
    genealogy,
    jointProjects,
} from '../data/people.js';
import { dissertations } from '../data/dissertations.js';
import { news } from '../data/news.js';
import { publications } from '../data/publications.js';
import {
    element as el,
    link,
    image,
    copy,
    heading,
    page,
    tabs,
    dateLabel,
    backToList,
} from './ui.js';
import { publicationRow, worksByPerson, bibliographyDownload } from './publications.js';
import { catalog } from './catalog.js';

const sections = [
    [ 'Group', '#people' ],
    [ 'Alumni', '#people/alumni' ],
    [ 'Dissertations', '#people/dissertations' ],
    [ 'Visitors', '#people/visitors' ],
    [ 'Collaborators', '#people/collaborators' ],
];
const thesisByPerson = new Map( dissertations.map( ( thesis ) => [ thesis.person, thesis ] ) );
const profileLink = ( person ) => link( person.name, '#people/' + person.id );
const dissertationLink = ( thesis ) => link( thesis.title, 'https://doi.org/' + thesis.doi );

function publicationLink( person ) {
    if ( person.leader ) return link( 'All publications', '#publications', 'arrow' );
    const count = worksByPerson.get( person.id )?.length;
    if ( !count ) return null;
    const label = count + ( count === 1 ? ' publication' : ' publications' );
    const papers = link( label, '#publications?author=' + person.id, 'arrow' );
    papers.setAttribute( 'aria-label', label + ' by ' + person.name );
    return papers;
}

function contact( person, former ) {
    if ( !person.email && !person.office ) return null;
    if ( former ) {
        return el(
            'details',
            'past-contact',
            el( 'summary', '', 'Contact while at CM³' ),
            el( 'address', '', [ person.email, person.office ].filter( Boolean ).join( ' · ' ) ),
        );
    }
    return el(
        'address',
        '',
        person.email && link( person.email, 'mailto:' + person.email ),
        person.office && el( 'span', '', person.office ),
    );
}

function biography( person, detail = false ) {
    const former = formerMembers.includes( person );
    const portrait = person.image && image( [ person.image, person.name ] );
    if ( portrait ) portrait.loading = 'eager';
    const roles = {
        'PhD Student': 'Former doctoral student',
        'Undergraduate Student': 'Former undergraduate student',
        'Postdoctoral Researcher': 'Former postdoctoral researcher',
    };
    let role = former ? roles[ person.role ] : person.role;
    if ( person.leader ) role = 'Group leader';
    if ( person.phdYear ) role = 'Applied Mathematics PhD · ' + person.phdYear;
    const links = [
        person.url &&
            link( person.leader ? 'Faculty profile' : 'Academic profile', person.url, 'arrow' ),
        detail && person.orcid && link( 'ORCID', 'https://orcid.org/' + person.orcid, 'arrow' ),
        ...( detail ? ( person.links || [] ).map( ( [ label, url ] ) => link( label, url, 'arrow' ) ) : [] ),
        !detail && publicationLink( person ),
        person.leader && link( 'Contact', '#contact', 'arrow' ),
    ].filter( Boolean );
    return el(
        'div',
        'group-leader',
        portrait,
        el(
            'div',
            'leader-name',
            el( 'span', 'eyebrow', role ),
            detail ? el( 'h1', '', person.name ) : heading( profileLink( person ) ),
            person.academicTitle && copy( person.academicTitle ),
        ),
        el(
            'div',
            'leader-info',
            person.detail && copy( person.detail ),
            person.bio && copy( person.bio ),
            contact( person, former ),
            links.length > 0 && el( 'div', 'profile-links', links ),
        ),
    );
}

function personCard( person, former = false ) {
    const thesis = thesisByPerson.get( person.id );
    const papers = publicationLink( person );
    return el(
        'article',
        'person',
        person.image && image( [ person.image, '' ] ),
        el(
            'div',
            'person-name',
            !former && el( 'span', 'metadata', person.role ),
            person.phdYear && el( 'span', 'metadata', 'Columbia PhD · ' + person.phdYear ),
            el( former ? 'h3' : 'h2', '', profileLink( person ) ),
        ),
        el(
            'div',
            'person-info',
            ( person.detail || person.bio ) && copy( person.detail || person.bio ),
            !former && contact( person, false ),
            el(
                'div',
                'profile-links',
                papers,
                thesis && link( 'Dissertation', 'https://doi.org/' + thesis.doi, 'arrow' ),
                !papers && !thesis && link( 'Profile', '#people/' + person.id, 'arrow' ),
            ),
        ),
    );
}

function alumniSection( role, title ) {
    const records = formerMembers.filter( ( person ) => person.role === role );
    if ( !records.length ) return null;
    if ( role === 'PhD Student' ) {
        const year = ( person ) => person.phdYear || 0;
        records.sort( ( a, b ) => year( b ) - year( a ) );
    }
    return el(
        'section',
        'alumni-section',
        heading( title ),
        role === 'PhD Student' &&
            link( 'Doctoral students in the Mathematics Genealogy Project', genealogy ),
        el(
            'div',
            'member-list',
            records.map( ( person ) => personCard( person, true ) ),
        ),
    );
}

function dissertationRow( thesis, showAuthor = true ) {
    const person = researcherById.get( thesis.person );
    return el(
        'article',
        'record publication dissertation',
        el( 'span', 'metadata', thesis.year ),
        el(
            'div',
            '',
            el( 'h3', '', dissertationLink( thesis ) ),
            showAuthor && el( 'p', '', profileLink( person ) ),
            el(
                'div',
                'sources',
                link( 'DOI ' + thesis.doi, 'https://doi.org/' + thesis.doi ),
                person.newsId && link( 'Thesis defense', '#news/' + person.newsId ),
            ),
        ),
    );
}

function thesisArchive( menu ) {
    return page(
        'People',
        menu,
        heading( 'Doctoral dissertations' ),
        copy(
            'Dissertations at Columbia University, listed by citation year. Select a title to open the record in Academic Commons.',
        ),
        catalog( {
            name: 'dissertation',
            items: dissertations,
            years: ( thesis ) => [ thesis.year ],
            placeholder: 'Search by author, title or DOI',
            text: ( thesis ) =>
                [
                    thesis.title,
                    thesis.author,
                    researcherById.get( thesis.person ).name,
                    thesis.doi,
                    thesis.year,
                ].join( ' ' ),
            row: dissertationRow,
            resultAction: ( rows ) =>
                bibliographyDownload(
                    rows.map( ( thesis ) => ( {
                        ...thesis,
                        authors: [ thesis.author ],
                        school: 'Columbia University',
                    } ) ),
                    'cm3-dissertations',
                ),
        } ),
    );
}

function profile( person ) {
    const thesis = thesisByPerson.get( person.id );
    const papers = person.leader ? publications : worksByPerson.get( person.id ) || [];
    const stories = news.filter( ( n ) => n.people?.includes( person.id ) && n.id !== person.newsId );
    const storyLink = ( story ) =>
        el( 'li', '', dateLabel( story.date ), link( story.title, '#news/' + story.id ) );
    const previous = history.state?.from?.split( '?' )[ 0 ];
    const fallback = formerMembers.includes( person ) ? '#people/alumni' : '#people';
    const [ label, path ] =
        sections.find( ( [ , path ] ) => path === previous ) ||
        sections.find( ( [ , path ] ) => path === fallback );
    const work = [
        thesis &&
            el(
                'section',
                'block',
                heading( 'Doctoral dissertation' ),
                el( 'div', 'entries', dissertationRow( thesis, false ) ),
            ),
        !thesis && person.newsId && link( 'Thesis defense', '#news/' + person.newsId, 'arrow' ),
        papers.length > 0 &&
            el(
                'section',
                'block',
                el( 'div', 'section-title', heading( 'Publications' ), publicationLink( person ) ),
                el(
                    'div',
                    'entries',
                    papers.slice( 0, 3 ).map( ( p ) => publicationRow( p, 'h3' ) ),
                ),
            ),
        stories.length > 0 &&
            el(
                'section',
                'block',
                heading( 'Group news' ),
                el( 'ul', 'links profile-news', stories.slice( 0, 4 ).map( storyLink ) ),
                stories.length > 4 &&
                    el(
                        'details',
                        '',
                        el( 'summary', '', 'Earlier news' ),
                        el( 'ul', 'links profile-news', stories.slice( 4 ).map( storyLink ) ),
                    ),
            ),
    ].filter( Boolean );
    return el(
        'article',
        'wrap page researcher',
        backToList( path, label ),
        el(
            'div',
            'researcher-layout',
            biography( person, true ),
            work.length > 0 && el( 'div', 'researcher-work', work ),
        ),
    );
}

function listing( records ) {
    return el(
        'div',
        'directory people-list',
        records.map( ( { name, url, detail, person } ) =>
            el(
                'article',
                'record',
                el(
                    'h3',
                    '',
                    person ? profileLink( researcherById.get( person ) ) : url ? link( name, url ) : name,
                ),
                detail && copy( detail ),
            ),
        ),
    );
}

export function directory( id ) {
    const person = researcherById.get( id );
    if ( person ) return profile( person );
    const path = id ? '#people/' + id : '#people';
    const menu = tabs( sections, path );
    if ( id === 'alumni' ) {
        return page(
            'People',
            menu,
            alumniSection( 'PhD Student', 'Doctoral alumni' ),
            alumniSection( 'Postdoctoral Researcher', 'Former postdoctoral researchers' ),
            alumniSection( 'Undergraduate Student', 'Undergraduate alumni' ),
        );
    }
    if ( id === 'dissertations' ) return thesisArchive( menu );
    if ( id === 'visitors' ) {
        return page( 'People', menu, heading( 'Visiting scientists and students' ), listing( visitors ) );
    }
    if ( id === 'collaborators' ) {
        return page(
            'People',
            menu,
            heading( 'Collaborating institutions' ),
            link( 'Joint research projects', jointProjects, 'arrow' ),
            listing( collaborators ),
        );
    }
    if ( id ) return page( 'Profile not found', link( 'Browse the directory', '#people', 'arrow' ) );
    return page(
        'People',
        menu,
        biography( lead ),
        el(
            'div',
            'member-list',
            members.filter( ( p ) => !p.leader ).map( ( p ) => personCard( p ) ),
        ),
        el(
            'section',
            'recent-graduates',
            el(
                'div',
                'section-title',
                heading( 'Recent doctoral work' ),
                link( 'All dissertations', '#people/dissertations', 'arrow' ),
            ),
            el(
                'div',
                'graduate-grid',
                dissertations.slice( 0, 3 ).map( ( thesis ) => {
                    const author = researcherById.get( thesis.person );
                    return link(
                        [
                            author.image && image( [ author.image, '' ] ),
                            el( 'h3', '', author.name ),
                            copy( thesis.title ),
                        ],
                        '#people/' + author.id,
                    );
                } ),
            ),
        ),
        link( 'Meet our alumni', '#people/alumni', 'arrow' ),
    );
}
