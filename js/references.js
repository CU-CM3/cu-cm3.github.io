import { dissertations, dissertationLink } from '../data/dissertations.js';
import { publications } from '../data/publications.js';
import {
    bibtex,
    citationKey,
    citationText,
    preprintCitation,
    publicationById,
    recordText,
    ris,
    thesisCitation,
    venue,
    workFilename,
    workPage,
} from './bibliography.js';
import { site } from './urls.js';
import { arxivId, normalize } from './catalog.js';

const references = new Map( publicationById );
const files = new Map();
// Older exports still identify the catalog record after publication or withdrawal.
function earlierPreprint( record ) {
    if ( record.preprintWithdrawn ) return { ...record, preprintWithdrawn: undefined };
    const preprint = preprintCitation( record );
    if ( preprint ) return { ...preprint, id: undefined };
}

for ( const item of [ ...publications, ...dissertations ] ) {
    references.set( workPage( item ), item );
    const record = item.person ? thesisCitation( item ) : item;
    const preprint = preprintCitation( item );
    for ( const version of [ record, preprint ].filter( Boolean ) ) {
        const key = citationKey( version );
        if ( !key ) continue;
        references.set( key.toLowerCase(), item );
        files.set( 'works/' + workFilename( version ), item );
    }
    const earlier = earlierPreprint( item );
    const key = earlier && citationKey( earlier );
    if ( key ) references.set( key.toLowerCase(), item );
}
for ( const thesis of dissertations ) {
    references.set( thesis.doi.toLowerCase(), thesis );
    references.set( dissertationLink( thesis ), thesis );
}

// PDF viewers append a page number. Keep publisher parameters such as the article ID.
function sourceKey( address ) {
    const url = new URL( address );
    url.hash = '';
    url.protocol = 'https:';
    url.hostname = url.hostname.replace( /^www\./, '' );
    for ( const key of [ ...url.searchParams.keys() ] ) {
        if ( /^utm_/i.test( key ) ) url.searchParams.delete( key );
    }
    return decodeURI( url.href );
}

const sourcePapers = new Map();
for ( const paper of publications ) {
    for ( const url of [ paper.url, paper.manuscript, paper.previousUrl ] ) {
        if ( url ) sourcePapers.set( sourceKey( url ), paper );
    }
}

// A single-line search field can remove every line break from a pasted record.
// Index a format only when a reader first uses it. Match the actual export, not a guessed title.
const formats = new Map();
const bibStart = /^@\w+\s*([{(])/;
const risStart = /^TY[ \t]*-[ \t]*[A-Z]+/;
const compact = ( text ) => text.replace( /\s+/g, '' ).replace( /[’ʼ]/g, "'" ).toLowerCase();
const unnumber = ( text ) => text.trim().replace( /^(?:\d+\.|\[\d+\])\s+/, '' );
function matchExport( text, format ) {
    if ( !formats.has( format ) ) {
        const entries = new Map();
        for ( const item of [ ...publications, ...dissertations ] ) {
            const record = item.person ? thesisCitation( item ) : item;
            function remember( version ) {
                const value = format( version, site );
                if ( value ) entries.set( compact( value ), item );
            }
            remember( record );
            // Earlier chapter records included only the publisher's table of contents.
            if ( record.manuscript ) remember( { ...record, isbn: undefined, manuscript: undefined } );
            // An old reading list can contain both the DOI and a retired PDF link.
            if ( record.previousUrl ) remember( { ...record, url: record.previousUrl } );
            if ( record.previousYear ) {
                remember( { ...record, year: record.previousYear, arxiv: undefined } );
            }
            const preprint = earlierPreprint( record );
            if ( preprint ) {
                // Older plain-text lists gave the announced venue without the journal issue.
                if ( format === recordText ) preprint.venue = venue( { ...record, issue: null } );
                remember( preprint );
            }
        }
        formats.set( format, entries );
    }
    return formats.get( format ).get( compact( text ) );
}

export function resolveReference( input ) {
    const text = unnumber( input );
    if ( !text ) return;
    const records = parseCsl( text );
    if ( records !== undefined ) return records?.length === 1 ? resolveCsl( records[ 0 ] ) : undefined;
    const format = bibStart.test( text ) ? bibtex : risStart.test( text ) && ris;
    if ( format ) return matchExport( text, format ) || matchCitation( text, format );
    const direct = resolveIdentifier( text );
    if ( direct ) return direct;
    if ( text.length > 35 && /\d{4}/.test( text ) ) {
        return matchExport( text, citationText ) || matchExport( text, recordText );
    }
}

// A manager can change the field order, citation key, capitalization and line breaks.
// Read literal values only. Keep commas inside quoted titles and nested braces.
function readBibtex( text, fields ) {
    const header = bibStart.exec( text );
    const close = header[ 1 ] === '{' ? '}' : ')';
    let depth = 0;
    let quoted = false;
    let from = header[ 0 ].length;
    for ( let i = from; i < text.length; i++ ) {
        const ch = text[ i ];
        if ( ch === '\\' ) i++;
        else if ( !depth && ch === '"' ) quoted = !quoted;
        else if ( ch === '{' ) depth++;
        else if ( ch === '}' && depth ) depth--;
        else if ( !depth && !quoted && ( ch === ',' || ch === close ) ) {
            if ( fields && from > header[ 0 ].length ) {
                const field = text.slice( from, i ).trim();
                const at = field.indexOf( '=' );
                if ( at > 0 ) {
                    const name = field.slice( 0, at ).trim().toLowerCase();
                    const value = field
                        .slice( at + 1 )
                        .trim()
                        .replace( /^"|"$/g, '' )
                        .replace( /[{}]/g, '' );
                    fields.set( name, value.trim() );
                }
            }
            if ( ch === close ) return i + 1;
            from = i + 1;
        }
    }
}

function matchCitation( text, format ) {
    let title, date;
    if ( format === bibtex ) {
        const fields = new Map();
        if ( readBibtex( text, fields ) !== text.length ) return;
        if ( fields.get( 'doi' ) ) return lookupDoi( fields.get( 'doi' ) );
        const source = fields.get( 'eprint' ) || fields.get( 'url' );
        if ( source ) return resolveIdentifier( source );
        if ( /^@(?:phdthesis|mastersthesis|thesis)\b/i.test( text ) ) return;
        title = fields.get( 'title' );
        date = fields.get( 'year' ) || fields.get( 'date' );
    } else {
        const doi = /^DO[ \t]*-[ \t]*(.+)$/im.exec( text )?.[ 1 ];
        if ( doi ) return lookupDoi( doi );
        const url = /^UR[ \t]*-[ \t]*(.+)$/im.exec( text )?.[ 1 ];
        if ( url ) return resolveIdentifier( url.trim() );
        if ( /^TY\s*-\s*THES\b/i.test( text ) ) return;
        title = /^(?:TI|T1)[ \t]*-[ \t]*(.+)$/im.exec( text )?.[ 1 ];
        date = /^(?:PY|Y1|DA)[ \t]*-[ \t]*(.+)$/im.exec( text )?.[ 1 ];
    }
    // Without an identifier require both the full title and the year.
    const year = /^(\d{4})(?:[-/]|$)/.exec( date?.trim() )?.[ 1 ];
    if ( title && year ) return resolvePublicationTitle( title + ' ' + year );
}

function trimPunctuation( text ) {
    let end = text.length;
    while ( end && '.,;:)]}'.includes( text[ end - 1 ] ) ) end--;
    return text.slice( 0, end );
}

function resolveIdentifier( text ) {
    // Accept a link copied with its label from the printed bibliography.
    const source =
        /^(?:(?:PDF|Article|Proceedings|(?:Book contents|Manuscript) \(PDF\))\s+)?<?(https?:\/\/[^\s<>]+)>?$/i.exec(
            trimPunctuation( text ),
        );
    if ( source ) {
        text = source[ 1 ];
        try {
            const paper = sourcePapers.get( sourceKey( text ) );
            if ( paper ) return paper;
        } catch {
            return;
        }
    }
    const page = /(?:^|\/)(works\/[a-z0-9.-]+)\.(html|bib|ris|json)(?:[?#]\S*)?$/i.exec( text );
    if ( page ) {
        const path = page[ 1 ].toLowerCase();
        return page[ 2 ].toLowerCase() === 'html' ? references.get( path + '.html' ) : files.get( path );
    }
    const local = /#(publications|people\/dissertations)\/([^\s?#]+)/i.exec( text );
    let id = local ? local[ 2 ] : text;
    if ( id.includes( '%' ) ) {
        try {
            id = decodeURIComponent( id );
        } catch {
            return;
        }
    }
    if ( local?.[ 1 ].toLowerCase() === 'people/dissertations' ) {
        return references.get( '#people/dissertations/' + id.toLowerCase() );
    }
    const direct = references.get( id ) || references.get( id.replace( /^@/, '' ).toLowerCase() );
    if ( direct ) return direct;
    const doi = /(?:^|\bdoi(?:\.org\/|:\s*)|\s)(10\.\d{4,9}\/[^\s?#]+)/i.exec( id );
    if ( doi ) {
        const key = doi[ 1 ].toLowerCase();
        const record = references.get( key ) || references.get( trimPunctuation( key ) );
        if ( record ) return record;
    }
    const directId = arxivId( trimPunctuation( id ) );
    if ( directId ) return publicationById.get( 'arxiv-' + directId );
    const sources =
        /(?:\barxiv(?:\.org\/(?:abs|pdf|html)\/|[:\s]+)|10\.48550\/arxiv\.)([^\s?#,)]+)/gi;
    for ( const [ , token ] of id.matchAll( sources ) ) {
        const arxiv = arxivId( trimPunctuation( token ) );
        if ( arxiv ) return publicationById.get( 'arxiv-' + arxiv );
    }
}

function lookupDoi( value ) {
    if ( typeof value !== 'string' ) return;
    let doi = value.trim().replace( /^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, '' );
    try {
        doi = decodeURIComponent( doi.split( /[?#]/, 1 )[ 0 ] ).toLowerCase();
    } catch {
        return;
    }
    if ( doi.startsWith( '10.48550/arxiv.' ) && arxivId( doi ) ) return resolveIdentifier( doi );
    if ( /^10\.\d{4,9}\/\S+$/.test( doi ) ) return references.get( doi );
}

// Parse the whole object or array. A broken file must not import isolated DOI lines.
// Numbered references such as “[1] Title” still belong to the plain text reader.
export const looksLikeCsl = ( text ) => /^\s*(?:\{|\[(?!\d+\]\s))/.test( text );
export function parseCsl( text ) {
    if ( !looksLikeCsl( text ) ) return;
    try {
        const entries = JSON.parse( text.trim() );
        return Array.isArray( entries ) ? entries : [ entries ];
    } catch {
        return null;
    }
}

export function resolveCsl( item ) {
    if ( !item || typeof item !== 'object' || Array.isArray( item ) ) return;
    // An unknown DOI is a different record, even if it has the same title.
    if ( item.DOI ) return lookupDoi( item.DOI );
    if ( typeof item.URL === 'string' ) {
        const source = resolveIdentifier( item.URL );
        if ( source || /^https?:\/\/(?:(?:dx\.)?doi|(?:www\.)?arxiv)\.org\//i.test( item.URL ) )
            return source;
    }
    const key = typeof item.id === 'string' && references.get( item.id.toLowerCase() );
    if ( key ) return key;
    if ( typeof item.title !== 'string' || item.type === 'thesis' ) return;
    const year = item.issued?.[ 'date-parts' ]?.[ 0 ]?.[ 0 ];
    if ( year == null ) return resolvePublicationTitle( item.title );
    if ( ( typeof year === 'number' || typeof year === 'string' ) && /^\d{4}$/.test( year ) )
        return resolvePublicationTitle( item.title + ' ' + year );
}

// Only the import preview accepts a title as an identifier. Leave ambiguous titles
// unmatched unless the reader supplies a year that identifies one publication.
const titles = new Map();
export function resolvePublicationTitle( input ) {
    if ( !titles.size ) {
        for ( const paper of publications ) {
            for ( const title of [
                paper.title,
                paper.preprintTitle,
                paper.preprint?.title,
                paper.alternateTitle,
            ] ) {
                if ( !title ) continue;
                const name = normalize( title );
                const keys = [ name, name + ' ' + paper.year ];
                if ( paper.previousYear && title === paper.title )
                    keys.push( name + ' ' + paper.previousYear );
                if ( paper.preprintYear && title === ( paper.preprintTitle || paper.title ) )
                    keys.push( name + ' ' + paper.preprintYear );
                if ( paper.preprint && title === ( paper.preprint.title || paper.title ) )
                    keys.push( name + ' ' + paper.preprint.year );
                for ( const key of keys ) {
                    const ambiguous = titles.has( key ) && titles.get( key ) !== paper;
                    titles.set( key, ambiguous ? null : paper );
                }
            }
        }
    }
    return titles.get( normalize( unnumber( input ) ) );
}

// A list copied before a preprint link was added or corrected can still identify the
// published work. Check the entire record, including its DOI, before grouping its lines.
function matchesReadingRecord( block ) {
    const text = block.replace( /https?:\/\/\S+?(?=#publications\/)/, site );
    if ( matchExport( text, recordText ) ) return true;
    const source = /\nhttps:\/\/doi\.org\/(\S+)(?:\nhttps:\/\/arxiv\.org\/abs\/([^\s?#]+))?$/.exec(
        text,
    );
    const paper = source && lookupDoi( source[ 1 ] );
    if ( paper?.arxiv && ( !source[ 2 ] || arxivId( source[ 2 ] ) ) )
        return compact( text ) === compact( recordText( { ...paper, arxiv: source[ 2 ] }, site ) );
}

// A CM³ reading list puts each link on a separate line. Keep a paper and
// its earlier preprint together when the complete record matches an export.
function* plainReferences( text ) {
    // A PDF can wrap a year and source link onto their own line, as in “2025. https://…”.
    const blocks = text.split( /\n[ \t]*\n+|\n(?=[ \t]*(?!\d{4}\.\s+https?:\/\/)\d+\.\s+)/ );
    for ( const raw of blocks ) {
        const block = unnumber( raw );
        const record =
            block.includes( '\n' ) &&
            ( matchExport( block, citationText ) || matchesReadingRecord( block ) );
        for ( const reference of record ? [ block ] : block.split( '\n' ) ) {
            if ( reference.trim() ) yield reference.trim();
        }
    }
}

// An abstract or note can contain blank lines, numbered paragraphs and other DOIs.
// Separate structured records before applying the rules for a plain-text list.
export function* referenceLines( value ) {
    let text = value.trim().replace( /\r\n?/g, '\n' );
    while ( text ) {
        text = unnumber( text );
        let end;
        if ( bibStart.test( text ) ) {
            // Only the closing delimiter outside all the fields ends this record.
            end = readBibtex( text ) || text.length;
        } else if ( risStart.test( text ) ) {
            // Some files omit ER. In those files the next TY starts a new record.
            const marker = /\n[ \t]*(?:ER[ \t]*-[ \t]*$|(?=TY[ \t]*-[ \t]*[A-Z]))/m.exec( text );
            end = marker ? marker.index + marker[ 0 ].length : text.length;
        } else {
            const next = text.search(
                /\n(?=[ \t]*(?:(?:\d+\.|\[\d+\])[ \t]+)?(?:@\w+\s*[{(]|TY[ \t]*-[ \t]*[A-Z]))/,
            );
            yield* plainReferences( next < 0 ? text : text.slice( 0, next ) );
            if ( next < 0 ) return;
            text = text.slice( next ).trimStart();
            continue;
        }
        yield text.slice( 0, end ).trimEnd();
        text = text.slice( end ).trimStart();
    }
}
