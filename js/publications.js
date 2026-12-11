import { publications } from '../data/publications.js';
import { projects, projectLink } from '../data/projects.js';
import { gallery, gallerySections, figureLink } from '../data/gallery.js';
import { areas, bibliographies } from '../data/group.js';
import { lead, researchers, researcherById } from '../data/people.js';
import {
    element as el,
    link,
    copy,
    heading,
    page,
    groupLinks,
    backToList,
    copyControl,
} from './ui.js';
import { catalog } from './catalog.js';
import { readingLink, saveControl, readingList } from './reading-list.js';
import {
    byline,
    venue,
    publicationId,
    publicationLink,
    publicationText,
    citationType,
    bibtex,
    ris,
    displayName,
    authorProfile,
    paperResearchers,
} from './bibliography.js';

export const worksByPerson = new Map();
for ( const paper of publications ) {
    for ( const person of paperResearchers( paper ) ) {
        if ( !worksByPerson.has( person.id ) ) worksByPerson.set( person.id, [] );
        worksByPerson.get( person.id ).push( paper );
    }
}

const authorOptions = researchers
    .filter( ( p ) => !p.leader && worksByPerson.has( p.id ) )
    .map( ( p ) => [ p.id, p.name ] )
    .sort( ( a, b ) => a[ 1 ].localeCompare( b[ 1 ] ) );

function sources( p, detail = false, action = null ) {
    const links = [];
    if ( p.doi ) links.push( [ detail ? 'DOI ' + p.doi : 'DOI', 'https://doi.org/' + p.doi ] );
    if ( p.arxiv )
        links.push( [ detail ? 'arXiv ' + p.arxiv : 'arXiv', 'https://arxiv.org/abs/' + p.arxiv ] );
    if ( p.url ) links.push( [ p.url.endsWith( '.pdf' ) ? 'PDF' : 'Article', p.url ] );
    if ( !detail ) links.push( [ citationType( p ) ? 'Cite' : 'Details', publicationLink( p ) ] );
    if ( !links.length && !action ) return null;
    return el(
        'div',
        'sources',
        links.map( ( [ label, url ] ) => {
            const anchor = link( label, url );
            if ( !detail ) anchor.setAttribute( 'aria-label', label + ' for ' + p.title );
            return anchor;
        } ),
        action,
    );
}

function linkedByline( p ) {
    if ( p.collaboratorId ) {
        const person = researcherById.get( p.collaboratorId );
        return [ 'Qiang Du with ', link( person.name, '#people/' + person.id ) ];
    }
    const names = p.authors || p.editorNames;
    if ( !names ) return byline( p );
    const parts = p.editorNames ? [ 'Edited by ' ] : [];
    for ( const [ index, name ] of names.entries() ) {
        if ( index ) parts.push( p.editorNames && index === names.length - 1 ? ' and ' : ', ' );
        const person = authorProfile( name );
        parts.push( person ? link( displayName( name ), '#people/' + person.id ) : displayName( name ) );
    }
    return parts;
}

function description( p, detail = false ) {
    return el(
        'div',
        'description',
        copy( detail ? linkedByline( p ) : byline( p ) ),
        venue( p ) && el( 'p', 'venue', venue( p ) ),
    );
}

function metadata( p ) {
    return el(
        'span',
        'metadata',
        String( p.year ),
        ( p.book || p.status ) && el( 'span', 'paper-kind', p.book ? 'Book' : p.status ),
    );
}

export function publicationRow( p, tag = 'h2', action = saveControl( p ) ) {
    return el(
        'article',
        'record publication',
        metadata( p ),
        el(
            'div',
            '',
            el( tag, '', link( p.title, publicationLink( p ) ) ),
            description( p ),
            sources( p, false, action ),
        ),
    );
}

const formats = [
    {
        name: 'BibTeX',
        extension: 'bib',
        mime: 'application/x-bibtex',
        encode: bibtex,
        newline: '\n',
    },
    {
        name: 'RIS',
        extension: 'ris',
        mime: 'application/x-research-info-systems',
        encode: ris,
        newline: '\r\n',
    },
];

function downloadFile( papers, filename, format ) {
    const { newline, mime, extension, encode } = format;
    const content =
        papers.map( encode ).join( newline + newline ) + newline.repeat( extension === 'ris' ? 2 : 1 );
    const anchor = el( 'a' );
    const file = URL.createObjectURL( new Blob( [ content ], { type: mime + ';charset=utf-8' } ) );
    anchor.href = file;
    anchor.download = filename + '.' + extension;
    anchor.click();
    setTimeout( () => URL.revokeObjectURL( file ), 1000 );
}

function citation( p ) {
    const source = bibtex( p );
    if ( !source )
        return el(
            'p',
            'citation-note',
            'Citation download unavailable. The source does not confirm the full byline and publication details.',
        );
    const filename = publicationId( p ).replace( /[^a-z0-9.-]/gi, '-' );
    const downloads = formats.map( ( format ) => {
        const button = el( 'button', format.extension + '-single', 'Download .' + format.extension );
        button.onclick = () => downloadFile( [ p ], filename, format );
        return button;
    } );
    return el(
        'section',
        'block citation',
        heading( p.preprintYear ? 'Cite the arXiv preprint' : 'Cite this work' ),
        el(
            'div',
            'citation-bar',
            copyControl( 'Copy BibTeX', source ),
            el( 'div', 'citation-downloads', downloads ),
        ),
        el( 'pre', '', el( 'code', '', source ) ),
    );
}

export function bibliographyDownload( papers, filename = 'cm3-publications' ) {
    const eligible = papers.filter( citationType );
    const count = eligible.length;
    const buttons = formats.map( ( format ) => {
        const button = el( 'button', format.extension + '-download', format.name );
        button.disabled = !count;
        button.setAttribute(
            'aria-label',
            'Download ' +
                format.name +
                ' for ' +
                count +
                ' verified ' +
                ( count === 1 ? 'citation' : 'citations' ) +
                ' in these results',
        );
        button.onclick = () => downloadFile( eligible, filename, format );
        return button;
    } );
    const omitted = papers.length - count;
    return el(
        'div',
        'bib-export',
        el( 'span', '', 'Export ' + count + ( count === 1 ? ' citation' : ' citations' ) ),
        buttons,
        omitted > 0 && el( 'span', 'bib-omitted', omitted + ' unavailable' ),
    );
}

function detail( p ) {
    const permalink = new URL( publicationLink( p ), location.href );
    const id = publicationId( p );
    const fields = areas.filter( ( area ) => area.papers?.includes( id ) );
    const related = projects.filter(
        ( project ) => project.papers?.includes( id ) || project.reading?.includes( id ),
    );
    const from = history.state?.from;
    const back =
        from === '#publications/saved'
            ? 'Reading list'
            : from?.startsWith( '#projects/' )
              ? 'Back to project'
              : 'All publications';
    const figures = gallery
        .filter( ( figure ) => figure.paper === id )
        .map( ( figure ) => [ figure.caption, figureLink( figure ) ] );
    const topics = gallerySections
        .filter( ( section ) => section.papers?.includes( id ) )
        .map( ( section ) => [ section.title, '#gallery/' + section.id ] );
    return el(
        'article',
        'wrap page paper',
        backToList( '#publications', back ),
        el(
            'div',
            'detail-overview',
            el(
                'div',
                '',
                metadata( p ),
                el( 'h1', '', p.title ),
                description( p, true ),
                el(
                    'div',
                    'paper-actions',
                    sources( p, true ),
                    copyControl( 'Copy link', permalink.href ),
                    saveControl( p ),
                ),
            ),
            citation( p ),
        ),
        el(
            'div',
            'detail-links',
            fields.length > 0 &&
                el(
                    'section',
                    'block',
                    heading( 'Research areas' ),
                    groupLinks( fields.map( ( area ) => [ area.title, '#research/' + area.id ] ) ),
                ),
            ( figures.length > 0 || topics.length > 0 ) &&
                el(
                    'section',
                    'block',
                    heading( 'Research gallery' ),
                    groupLinks( [ ...figures, ...topics ] ),
                ),
            related.length > 0 &&
                el(
                    'section',
                    'block',
                    heading( 'Related projects' ),
                    groupLinks( related.map( ( project ) => [ project.title, projectLink( project ) ] ) ),
                ),
        ),
        link(
            'Browse publications from ' + p.year,
            '#publications?year=' + p.year,
            'arrow research-link',
        ),
    );
}

export function publicationList( id ) {
    if ( id === 'saved' ) return readingList( publicationRow, bibliographyDownload );
    if ( id ) {
        const key = id.toLowerCase();
        const paper = publications.find(
            ( p ) => publicationId( p ) === key || p.doi?.toLowerCase() === key,
        );
        if ( paper ) return detail( paper );
        return page(
            'Publication not found',
            link( 'Browse all publications', '#publications', 'arrow' ),
        );
    }
    return el(
        'div',
        'wrap page publication-list',
        el( 'div', 'publication-header', el( 'h1', '', 'Publications' ), readingLink() ),
        el(
            'div',
            'bibliography',
            copy(
                'Research by ' + lead.name + ', ' + lead.academicTitle + ', and his collaborators.',
            ),
            groupLinks( bibliographies ),
        ),
        catalog( {
            name: 'publication',
            items: publications,
            text: publicationText,
            years: ( p ) => [ p.year ],
            searchLabel: 'Search publications',
            placeholder: 'Title, author, journal or DOI',
            limit: 20,
            filters: [
                {
                    key: 'collection',
                    field: 'Collection',
                    label: 'All publications',
                    options: [
                        [ 'selected', 'Representative works' ],
                        [ 'book', 'Books' ],
                        [ 'unpublished', 'Preprints and submissions' ],
                        [ 'forthcoming', 'Forthcoming' ],
                    ],
                    test: ( p, key ) => {
                        if ( key === 'unpublished' )
                            return [ 'Submitted', 'Preprint' ].includes( p.status );
                        if ( key === 'forthcoming' ) return p.status === 'Forthcoming';
                        return p[ key ];
                    },
                },
                {
                    key: 'author',
                    field: 'CM³ coauthor',
                    label: 'All CM³ coauthors',
                    options: authorOptions,
                    test: ( paper, id ) => worksByPerson.get( id ).includes( paper ),
                },
            ],
            row: ( p ) => publicationRow( p ),
            resultAction: bibliographyDownload,
        } ),
        link( 'Explore research areas', '#research', 'arrow research-link' ),
    );
}
