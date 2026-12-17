import { publications } from '../data/publications.js';
import { researchers, researcherById } from '../data/people.js';
import { lloydDemo } from '../data/gallery.js';
import { abbreviatedName } from './catalog.js';
import { dateText } from './dates.js';
import { meshDescription, meshPaperId, shapeNames } from './mesh-shapes.js';

// Match the full published name or a verified variant. Different people can share a surname.
const profiles = new Map();
for ( const person of researchers ) {
    for ( const name of [ person.name, ...( person.publishedAs || [] ) ] ) profiles.set( name, person );
}

export const displayName = ( name ) => name.split( ', ' ).reverse().join( ' ' );
export const authorProfile = ( name ) => profiles.get( displayName( name ) );

function authorTerms( name ) {
    const [ family, given ] = name.split( ', ' );
    const terms = [
        given[ 0 ] + ' ' + family,
        given.split( ' ' )[ 0 ] + ' ' + family,
        abbreviatedName( displayName( name ), family ),
    ];
    // Also match citations that replace the apostrophe with a space, as in “M. D Elia”.
    if ( /['’]/.test( family ) ) {
        const spaced = family.replace( /['’]/g, ' ' );
        terms.push( given + ' ' + spaced, given[ 0 ] + ' ' + spaced );
    }
    return terms;
}

export function thesisCitation( thesis ) {
    return { ...thesis, authors: [ thesis.author ], school: 'Columbia University' };
}

// Only offer another citation when the preprint's year and byline are known.
// Give it a separate key, even when both versions appeared in the same year.
export function preprintCitation( paper ) {
    const { preprint, arxiv } = paper;
    if ( !preprint || !arxiv || paper.preprintWithdrawn ) return;
    return {
        id: 'arxiv-' + arxiv + '-preprint',
        year: preprint.year,
        preprintYear: preprint.year,
        title: preprint.title || paper.title,
        authors: preprint.authors || paper.authors,
        arxiv,
    };
}

export function thesisText( thesis ) {
    const person = researcherById.get( thesis.person );
    return [
        thesis.title,
        thesis.author,
        displayName( thesis.author ),
        ...authorTerms( thesis.author ),
        person.name,
        ...( person.publishedAs || [] ),
        thesis.doi,
        thesis.year,
    ].join( ' ' );
}

export function paperResearchers( p ) {
    const names = p.authors || p.editorNames || [];
    const people = names.map( authorProfile ).filter( Boolean );
    if ( p.collaboratorId ) people.push( researcherById.get( p.collaboratorId ) );
    return people;
}

// Older CM³ records identify collaborators without specifying an author order.
export function byline( p ) {
    if ( p.authors ) return p.authors.map( displayName ).join( ', ' );
    if ( p.editorNames ) {
        const editors = p.editorNames.map( displayName );
        return 'Edited by ' + new Intl.ListFormat( 'en' ).format( editors );
    }
    if ( p.editors && p.coauthors ) return 'Edited by Qiang Du and ' + p.coauthors;
    return p.coauthors ? 'Qiang Du with ' + p.coauthors : 'Listed in Qiang Du’s bibliography';
}

export function venue( p ) {
    if ( p.venue ) return p.venue;
    let parts;
    if ( p.journal ) {
        const volume = p.volume && ( p.issue ? p.volume + ' (' + p.issue + ')' : p.volume );
        parts = [ p.journal, volume || 'Online', p.pages, p.year ];
    } else if ( p.booktitle || p.book ) {
        parts = [
            p.booktitle,
            p.series,
            p.volume && 'Vol. ' + p.volume,
            p.chapter && 'Ch. ' + p.chapter,
            p.pages && 'pp. ' + p.pages,
            p.publisher,
            p.year,
        ];
    } else return '';
    const description = parts.filter( Boolean ).join( ', ' );
    // Only bibliographic notes belong in citations. Keep web highlights on the site.
    const notes = [ p.note, p.highlight ].filter( Boolean ).join( ' ' );
    return notes ? description + '. ' + notes : description;
}

// A listed venue can refer to a later version than the preprint we can cite.
export function journalName( p ) {
    const name = p.journal || ( p.venueType === 'journal' && p.venue.split( ',' )[ 0 ] );
    return name ? name.replace( ' - ', ' – ' ) : '';
}

export function journalLink( p ) {
    return '#publications?' + new URLSearchParams( { journal: journalName( p ) } );
}

export function publicationText( p ) {
    const names = ( p.authors || p.editorNames || [] ).flatMap( authorTerms );
    const preprint = preprintCitation( p );
    const id = publicationId( p );
    return [
        p.title,
        p.alternateTitle,
        p.preprintTitle,
        p.preprint?.title,
        byline( p ),
        ...names,
        ...paperResearchers( p ).flatMap( ( person ) => [ person.name, abbreviatedName( person.name ) ] ),
        p.authors ? '' : 'Q Du',
        p.journal,
        p.booktitle,
        p.book && 'Books',
        p.publisher,
        p.isbn && 'ISBN ' + p.isbn.replaceAll( '-', '' ),
        p.preprintYear && 'Preprint ' + p.preprintYear,
        p.preprintWithdrawn && 'Withdrawn preprint ' + p.preprintWithdrawn,
        preprint && 'Preprint ' + preprint.year + ' ' + byline( preprint ),
        venue( p ),
        p.year,
        p.previousYear,
        p.status,
        p.id?.startsWith( '10.' ) ? p.id : '',
        p.doi && 'DOI ' + p.doi,
        p.arxiv && 'arXiv ' + p.arxiv,
        id === meshPaperId ? meshDescription + ' ' + shapeNames : '',
        id === lloydDemo.paper ? lloydDemo.title : '',
    ].join( ' ' );
}

export function publicationId( p ) {
    if ( p.id ) return p.id;
    if ( p.doi ) return p.doi.toLowerCase();
    if ( p.arxiv ) return 'arxiv-' + p.arxiv;
    return (
        p.year +
        '-' +
        p.title
            .toLowerCase()
            .replace( /[^a-z0-9]+/g, '-' )
            .replace( /-$/, '' )
    );
}

// A paper can gain a DOI after readers have saved its arXiv link or its original record ID.
export const publicationById = new Map();
for ( const paper of publications ) {
    publicationById.set( publicationId( paper ), paper );
    if ( paper.doi ) publicationById.set( paper.doi.toLowerCase(), paper );
    if ( paper.arxiv ) publicationById.set( 'arxiv-' + paper.arxiv, paper );
}
export const publicationLink = ( p ) => '#publications/' + publicationId( p );
// Reuse the existing citation filenames for permanent pages and individual downloads.
export const workFilename = ( p ) => publicationId( p ).replace( /[^a-z0-9.-]/gi, '-' );
export const workPage = ( p ) => 'works/' + workFilename( p ) + '.html';

function sourceLinks( paper ) {
    return [
        paper.doi && 'https://doi.org/' + paper.doi,
        paper.url,
        paper.arxiv && 'https://arxiv.org/abs/' + paper.arxiv,
    ].filter( Boolean );
}

function withdrawalNotice( paper ) {
    return (
        'arXiv lists the ' +
        paper.preprintYear +
        ' preprint as withdrawn on ' +
        dateText( paper.preprintWithdrawn ) +
        '.'
    );
}

// Plain text can show the available details without assuming an author order.
export function recordText( paper, baseUrl ) {
    const links = sourceLinks( paper );
    if ( !links.length ) links.push( new URL( publicationLink( paper ), baseUrl ).href );
    return [
        paper.title,
        byline( paper ),
        venue( paper ) || [ paper.status, paper.year ].filter( Boolean ).join( ', ' ),
        paper.isbn && 'ISBN ' + paper.isbn,
        paper.preprintWithdrawn && withdrawalNotice( paper ),
        ...links,
        paper.manuscript && 'Manuscript (PDF) ' + paper.manuscript,
    ]
        .filter( Boolean )
        .join( '\n' );
}

export function readingListText( papers, baseUrl ) {
    return papers.map( ( paper, index ) => index + 1 + '. ' + recordText( paper, baseUrl ) ).join( '\n\n' );
}

function tex( text ) {
    return String( text )
        .replace( /[&%#_$]/g, '\\$&' )
        .replaceAll( '–', '--' )
        .replaceAll( 'Γ', '$\\Gamma$' )
        .replaceAll( 'ᵖ', '$^p$' )
        .replaceAll( 'ₚ', '$_p$' )
        .replaceAll( '³', '$^3$' )
        .replaceAll( '²', '$^2$' );
}

export function citationType( p ) {
    if ( p.school && p.authors ) return 'phdthesis';
    if ( p.book && p.publisher && ( p.authors || p.editorNames ) ) return 'book';
    if ( !p.authors ) return null;
    if ( p.journal ) return 'article';
    if ( p.booktitle ) return p.conference ? 'inproceedings' : 'incollection';
    if ( p.preprintYear && p.arxiv && !p.preprintWithdrawn ) return 'misc';
    return null;
}

export function citationIssue( p ) {
    if ( p.preprintWithdrawn ) return withdrawalNotice( p ) + ' The journal citation is incomplete.';
    if ( p.coauthors ) return 'This record does not specify the order of the authors.';
    if ( !p.authors && !p.editorNames )
        return 'This record does not include the full list of authors.';
    return 'Some publication details are missing.';
}

export function citationHeading( p ) {
    if ( !citationType( p ) ) return 'Incomplete citation';
    if ( p.preprintYear ) return 'Cite the ' + p.preprintYear + ' arXiv preprint';
    if ( p.preprint ) {
        if ( p.conference ) return 'Cite the conference paper';
        return p.booktitle ? 'Cite the book chapter' : 'Cite the journal article';
    }
    return p.school ? 'Cite this dissertation' : 'Cite this work';
}

// Cite the same version as the downloads. A reading list can include other versions.
export function citationText( p ) {
    const kind = citationType( p );
    if ( !kind ) return null;
    let source;
    if ( kind === 'phdthesis' ) source = 'Doctoral dissertation, ' + p.school + ', ' + p.year;
    else if ( kind === 'misc' ) source = 'arXiv preprint, ' + p.preprintYear;
    else source = venue( { ...p, highlight: null } );
    const parts = [ byline( p ), p.preprintTitle || p.title, source, p.isbn && 'ISBN ' + p.isbn ]
        .filter( Boolean )
        .map( ( part ) => ( /[.?!]$/.test( part ) ? part : part + '.' ) );
    const [ link ] = sourceLinks( p );
    if ( link ) parts.push( link );
    return parts.join( ' ' );
}

export function citationKey( p ) {
    if ( !citationType( p ) ) return null;
    const first = ( p.authors || p.editorNames )[ 0 ].split( ',' )[ 0 ].replace( /[^a-zA-Z]/g, '' );
    // Preserve keys already used in manuscripts when we correct an issue year.
    const year = p.preprintYear || p.previousYear || p.year;
    return first + year + '-' + publicationId( p ).replace( /[^a-zA-Z0-9]/g, '' );
}

export function bibtex( p ) {
    const kind = citationType( p );
    if ( !kind ) return null;
    const key = citationKey( p );
    const fields = {
        author: p.authors?.join( ' and ' ),
        editor: p.editorNames?.join( ' and ' ),
        title: '{' + ( p.preprintTitle || p.title ) + '}',
        year: p.preprintYear || p.year,
        journal: p.journal,
        booktitle: p.booktitle && '{' + p.booktitle + '}',
        publisher: p.publisher,
        school: p.school,
        series: p.series && '{' + p.series + '}',
        volume: p.volume,
        number: p.issue,
        chapter: p.chapter,
        pages: p.pages,
        isbn: p.isbn,
        doi: p.doi,
        // Traditional BibTeX styles ignore eprint and archivePrefix.
        howpublished: p.preprintYear && 'arXiv:' + p.arxiv,
        archivePrefix: p.arxiv && 'arXiv',
        eprint: p.arxiv,
        url: !p.doi && p.url,
        note: p.note,
    };
    const lines = Object.entries( fields )
        .filter( ( [ , value ] ) => value )
        .map(
            ( [ name, value ] ) =>
                '    ' +
                name +
                ' = {' +
                ( name === 'doi' || name === 'url' ? value : tex( value ) ) +
                '}',
        );
    return '@' + kind + '{' + key + ',\n' + lines.join( ',\n' ) + '\n}';
}

const risTypes = {
    article: 'JOUR',
    book: 'BOOK',
    incollection: 'CHAP',
    inproceedings: 'CONF',
    phdthesis: 'THES',
    misc: 'MANSCPT',
};

export const pageRange = ( p ) => String( p.pages || '' ).split( /\s*(?:–|--?)\s*/ );

// A preprint can have an earlier date and a different title from the published work.
export function ris( p ) {
    const kind = citationType( p );
    if ( !kind ) return null;
    const [ start, end ] = pageRange( p );
    const fields = {
        TY: risTypes[ kind ],
        TI: p.preprintTitle || p.title,
        AU: p.authors,
        ED: p.editorNames,
        PY: p.preprintYear || p.year,
        JF: p.journal,
        BT: p.booktitle,
        // Zotero uses C3 for proceedings. Other readers use the book title.
        C3: p.conference && p.booktitle,
        T3: p.series,
        VL: p.volume,
        IS: p.issue,
        SP: start,
        EP: end,
        SE: p.chapter,
        PB: p.school || p.publisher,
        SN: p.isbn,
        M3: p.school ? 'Doctoral dissertation' : p.preprintYear && 'Preprint',
        DO: p.doi,
        UR: sourceLinks( p )[ 0 ],
        N1: [ p.arxiv && 'arXiv:' + p.arxiv, p.note ],
    };
    const lines = [];
    for ( const [ tag, values ] of Object.entries( fields ) ) {
        for ( const value of [ values ].flat() ) {
            if ( value ) lines.push( tag + '  - ' + String( value ).replace( /[\r\n]+/g, ' ' ) );
        }
    }
    return lines.join( '\r\n' ) + '\r\nER  - ';
}

const cslTypes = {
    article: 'article-journal',
    book: 'book',
    incollection: 'chapter',
    inproceedings: 'paper-conference',
    phdthesis: 'thesis',
    misc: 'article',
};

function cslName( name ) {
    const [ family, given ] = name.split( ', ' );
    return { family, given };
}

// Keep the same keys in both formats so references in a manuscript stay valid.
export function cslItem( p ) {
    const kind = citationType( p );
    if ( !kind ) return null;
    const item = {
        id: citationKey( p ),
        type: cslTypes[ kind ],
        title: p.preprintTitle || p.title,
        issued: { 'date-parts': [ [ p.preprintYear || p.year ] ] },
        author: p.authors?.map( cslName ),
        editor: p.editorNames?.map( cslName ),
        'container-title': p.journal || p.booktitle,
        'collection-title': p.series,
        publisher: p.school || p.publisher,
        volume: p.volume,
        issue: p.issue,
        page: p.pages,
        'chapter-number': p.chapter,
        ISBN: p.isbn,
        DOI: p.doi,
        URL: sourceLinks( p )[ 0 ],
        note: p.note,
    };
    if ( p.school ) item.genre = 'Doctoral dissertation';
    if ( kind === 'misc' ) {
        item.genre = 'Preprint';
        item.archive = 'arXiv';
        item.archive_location = p.arxiv;
    }
    return item;
}
