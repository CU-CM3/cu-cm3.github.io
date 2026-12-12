import { publications } from '../data/publications.js';
import { researchers, researcherById } from '../data/people.js';

// Match the full published name or a verified variant. Different people can share a surname.
const profiles = new Map();
for ( const person of researchers ) {
    for ( const name of [ person.name, ...( person.publishedAs || [] ) ] ) profiles.set( name, person );
}

export const displayName = ( name ) => name.split( ', ' ).reverse().join( ' ' );
export const authorProfile = ( name ) => profiles.get( displayName( name ) );

export function thesisCitation( thesis ) {
    return { ...thesis, authors: [ thesis.author ], school: 'Columbia University' };
}

export function thesisText( thesis ) {
    const person = researcherById.get( thesis.person );
    return [
        thesis.title,
        thesis.author,
        displayName( thesis.author ),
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
    return p.note ? description + '. ' + p.note : description;
}

export function publicationText( p ) {
    const names = ( p.authors || p.editorNames || [] ).flatMap( ( name ) => {
        const [ family, given ] = name.split( ', ' );
        return [ given[ 0 ] + ' ' + family, given.split( ' ' )[ 0 ] + ' ' + family ];
    } );
    return [
        p.title,
        p.alternateTitle,
        p.preprintTitle,
        byline( p ),
        ...names,
        ...paperResearchers( p ).map( ( person ) => person.name ),
        p.authors ? '' : 'Q Du',
        p.journal,
        venue( p ),
        p.year,
        p.status,
        p.doi && 'DOI ' + p.doi,
        p.arxiv && 'arXiv ' + p.arxiv,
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

export const publicationById = new Map( publications.map( ( paper ) => [ publicationId( paper ), paper ] ) );
export const publicationLink = ( p ) => '#publications/' + publicationId( p );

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
    if ( p.preprintYear && p.arxiv ) return 'misc';
    return null;
}

export function bibtex( p ) {
    const kind = citationType( p );
    if ( !kind ) return null;
    const first = ( p.authors || p.editorNames )[ 0 ].split( ',' )[ 0 ].replace( /[^a-zA-Z]/g, '' );
    const key =
        first + ( p.preprintYear || p.year ) + '-' + publicationId( p ).replace( /[^a-zA-Z0-9]/g, '' );
    const fields = {
        author: p.authors?.join( ' and ' ),
        editor: p.editorNames?.join( ' and ' ),
        title: '{' + ( p.preprintTitle || p.title ) + '}',
        year: p.preprintYear || p.year,
        journal: p.journal,
        booktitle: p.booktitle,
        publisher: p.publisher,
        school: p.school,
        series: p.series,
        volume: p.volume,
        number: p.issue,
        chapter: p.chapter,
        pages: p.pages,
        isbn: p.isbn,
        doi: p.doi,
        archivePrefix: p.arxiv && 'arXiv',
        eprint: p.arxiv,
        url: !p.doi && !p.arxiv && p.url,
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

// A preprint can have an earlier date and a different title from the published work.
export function ris( p ) {
    const kind = citationType( p );
    if ( !kind ) return null;
    const [ start, end ] = String( p.pages || '' ).split( /\s*(?:–|--?)\s*/ );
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
        UR: p.doi
            ? 'https://doi.org/' + p.doi
            : p.arxiv
              ? 'https://arxiv.org/abs/' + p.arxiv
              : p.url,
        N1: [ p.preprintYear && 'arXiv:' + p.arxiv, p.note ],
    };
    const lines = [];
    for ( const [ tag, values ] of Object.entries( fields ) ) {
        for ( const value of [ values ].flat() ) {
            if ( value ) lines.push( tag + '  - ' + String( value ).replace( /[\r\n]+/g, ' ' ) );
        }
    }
    return lines.join( '\r\n' ) + '\r\nER  - ';
}
