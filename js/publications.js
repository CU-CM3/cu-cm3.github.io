import { publications } from '../data/publications.js';
import { lead, researcherById } from '../data/people.js';
import { element as el, link, copy, downloadText, printLink, SearchText } from './ui.js';
import { meshPath } from './mesh-shapes.js';
import { site } from './urls.js';
import {
    byline,
    venue,
    journalLink,
    journalName,
    publicationLink,
    workPage,
    workFilename,
    preprintCitation,
    citationHeading,
    citationText,
    citationType,
    bibtex,
    cslItem,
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
    if ( p.url ) {
        const label =
            p.urlLabel ||
            ( p.url.endsWith( '.pdf' ) ? 'PDF' : p.conference ? 'Proceedings' : 'Article' );
        links.push( [ label, p.url ] );
    }
    if ( p.manuscript ) links.push( [ 'Manuscript (PDF)', p.manuscript ] );
    if ( p.arxiv ) {
        const label = detail ? 'arXiv ' + p.arxiv : 'arXiv';
        links.push( [
            p.preprintWithdrawn ? label + ' (withdrawn preprint)' : label,
            'https://arxiv.org/abs/' + p.arxiv,
        ] );
    }
    if ( !detail ) {
        const url = publicationLink( p );
        const cite = p.preprintYear ? 'Cite preprint' : 'Cite';
        links.push( citationType( p ) ? [ cite, url + '?cite' ] : [ 'Details', url ] );
        if ( url === meshPath ) links.push( [ 'Interactive mesh', meshPath + '?mesh=sphere' ] );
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

const profileAnchor = ( person, name = person.name ) => link( name, printLink( '#people/' + person.id ) );

export function linkedByline( p, anchor = profileAnchor ) {
    if ( p.coauthors && !p.editors ) {
        const person = researcherById.get( p.collaboratorId );
        return [ anchor( lead, lead.name ), ' with ', person ? anchor( person ) : p.coauthors ];
    }
    const names = p.authors || p.editorNames;
    if ( !names ) return byline( p );
    const parts = p.editorNames ? [ 'Edited by ' ] : [];
    for ( const [ index, name ] of names.entries() ) {
        if ( index ) parts.push( p.editorNames && index === names.length - 1 ? ' and ' : ', ' );
        const person = authorProfile( name );
        parts.push( person ? anchor( person, displayName( name ) ) : displayName( name ) );
    }
    return parts;
}

export function PublicationDescription( { paper: p, detail = false, query = '' } ) {
    const recordUrl = !p.doi && !p.arxiv && !p.url && new URL( workPage( p ), site ).href;
    const source = venue( p );
    const journal = detail && journalName( p );
    const highlight = ( text ) => ( query ? SearchText( { text, query } ) : text );
    return el(
        'div',
        'description',
        copy( detail ? linkedByline( p ) : highlight( byline( p ) ) ),
        source &&
            el(
                'p',
                'venue',
                journal
                    ? [
                          link( source.slice( 0, journal.length ), printLink( journalLink( p ) ), {
                              'aria-label': 'Browse publications in ' + journal,
                          } ),
                          source.slice( journal.length ),
                      ]
                    : highlight( source ),
            ),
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
    {
        name: 'CSL JSON',
        extension: 'json',
        mime: 'application/json',
        encode: cslItem,
    },
];

// Static downloads and interactive exports use the same encoders and line endings.
export function citationFile( papers, { newline, extension, encode } ) {
    const entries = papers.map( encode ).filter( Boolean );
    if ( extension === 'json' ) return JSON.stringify( entries, null, 2 ) + '\n';
    return entries.join( newline + newline ) + newline.repeat( extension === 'ris' ? 2 : 1 );
}

export function downloadCitations( papers, filename, format ) {
    downloadText( filename + '.' + format.extension, format.mime, citationFile( papers, format ) );
}

// Let a narrow column wrap the URL at path boundaries without changing the copied text.
export function CitationLine( { text } ) {
    const scheme = ' https://';
    const at = text.lastIndexOf( scheme );
    if ( at < 0 ) return el( 'p', 'citation-text', text );
    const path = text.slice( at + scheme.length ).split( '/' );
    return el(
        'p',
        'citation-text',
        text.slice( 0, at + scheme.length ),
        path.map( ( part, index ) => ( index ? [ '/', el( 'wbr' ), part ] : part ) ),
    );
}

// Both views link to the same files. The main export keeps the published version.
export function PreprintCitation( { paper, root = './' }, { slots } ) {
    const record = preprintCitation( paper );
    if ( !record ) return null;
    const filename = root + 'works/' + workFilename( record );
    return el(
        'details',
        'preprint-citation',
        el( 'summary', '', citationHeading( record ) ),
        CitationLine( { text: citationText( record ) } ),
        el(
            'div',
            'citation-bar',
            slots.default?.( { record } ),
            el(
                'div',
                'sources',
                citationFormats.map( ( format ) =>
                    el(
                        'a',
                        {
                            href: filename + '.' + format.extension,
                            download: '',
                            'aria-label': 'Download ' + format.name + ' for the preprint',
                        },
                        format.name,
                    ),
                ),
            ),
        ),
    );
}
