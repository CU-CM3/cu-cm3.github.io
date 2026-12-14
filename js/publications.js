import { publications } from '../data/publications.js';
import { researcherById } from '../data/people.js';
import { element as el, link, copy } from './ui.js';
import { site } from './urls.js';
import {
    byline,
    venue,
    publicationLink,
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

export function PublicationSources( { paper: p, detail = false }, { slots } ) {
    const links = [];
    if ( p.doi ) links.push( [ detail ? 'DOI ' + p.doi : 'DOI', 'https://doi.org/' + p.doi ] );
    if ( p.arxiv )
        links.push( [ detail ? 'arXiv ' + p.arxiv : 'arXiv', 'https://arxiv.org/abs/' + p.arxiv ] );
    if ( p.url ) links.push( [ p.url.endsWith( '.pdf' ) ? 'PDF' : 'Article', p.url ] );
    if ( !detail ) {
        const url = publicationLink( p );
        const cite = p.preprintYear ? 'Cite preprint' : 'Cite';
        links.push( citationType( p ) ? [ cite, url + '?cite' ] : [ 'Details', url ] );
    }
    if ( !links.length && !slots.default ) return null;
    return el(
        'div',
        'sources',
        links.map( ( [ label, url ] ) =>
            link( label, url, { 'aria-label': detail ? undefined : label + ' for ' + p.title } ),
        ),
        slots.default?.(),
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

export function PublicationDescription( { paper: p, detail = false } ) {
    const recordUrl = !p.doi && !p.arxiv && !p.url && new URL( publicationLink( p ), site ).href;
    return el(
        'div',
        'description',
        copy( detail ? linkedByline( p ) : byline( p ) ),
        venue( p ) && el( 'p', 'venue', venue( p ) ),
        detail && p.isbn && el( 'p', 'isbn', 'ISBN ' + p.isbn ),
        recordUrl && link( 'CM³ record ' + recordUrl, recordUrl, 'print-only' ),
    );
}

export function PublicationMetadata( { paper: p } ) {
    return el(
        'span',
        'metadata',
        String( p.year ),
        ( p.book || p.status ) && el( 'span', 'paper-kind', p.book ? 'Book' : p.status ),
    );
}

export const citationFormats = [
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

export function downloadCitations( papers, filename, format ) {
    const { newline, mime, extension, encode } = format;
    const content =
        papers.map( encode ).join( newline + newline ) + newline.repeat( extension === 'ris' ? 2 : 1 );
    const anchor = document.createElement( 'a' );
    const file = URL.createObjectURL( new Blob( [ content ], { type: mime + ';charset=utf-8' } ) );
    anchor.href = file;
    anchor.download = filename + '.' + extension;
    anchor.click();
    setTimeout( () => URL.revokeObjectURL( file ), 1000 );
}
