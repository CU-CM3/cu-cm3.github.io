import { funderId, funders } from '../data/projects.js';

export function normalize( text ) {
    return (
        text
            .normalize( 'NFKD' )
            .replace( /\p{M}/gu, '' )
            .toLowerCase()
            .replaceAll( 'γ', 'gamma' )
            // Keep dates inside DOI and arXiv identifiers out of calendar searches.
            .replace( /\b10\.\d{4,9}(?:\/\S+)?/gu, ( id ) => id.replace( /[^\p{L}\p{N}]/gu, '' ) )
            .replace( /\b(?:arxiv[:\s]+)?(\d{4})\.(\d{4,5})\b/gu, 'arxiv$1$2' )
            // PDF text can substitute the modifier letter apostrophe in names such as D’Elia.
            .replace( /(\p{L})['’ʼ](?=\p{L})/gu, '$1' )
            .replace( /\bnon[\p{Pd}\s]+(?=local)/gu, 'non' )
            .replace( /[^\p{L}\p{N}]+/gu, ' ' )
            .trim()
    );
}

// Before April 2007 an arXiv ID included the subject archive, as in cond-mat/0101370.
export function arxivId( text ) {
    const match =
        /^(?:arxiv[:\s]+|10\.48550\/arxiv\.)?(\d{4}\.\d{4,5}|[a-z]+(?:-[a-z]+)*(?:\.[a-z]{2})?\/\d{7})(?:v\d+)?(?:\.pdf)?\/?$/i.exec(
            text,
        );
    return match?.[ 1 ].toLowerCase();
}

function citationQuery( query ) {
    let value = query.trim().replace( /^doi(?:\s*:\s*|\s+(?=10\.))/i, '' );
    const orcid =
        /^(?:(?:https?:\/\/)?(?:www\.)?orcid\.org\/|orcid(?:\s+id)?[:\s]+)?(\d{4}-?\d{4}-?\d{4}-?\d{3}[\dx])\/?(?:[?#]\S*)?$/i.exec(
            value,
        );
    if ( orcid ) return orcid[ 1 ].replaceAll( '-', '' );
    const isbn = value.replace( /^isbn(?:-1[03])?[:\s]+/i, '' ).replace( /[-\s]/g, '' );
    if ( /^(?:97[89]\d{10}|\d{9}[\dx])$/i.test( isbn ) ) return isbn;
    const link =
        /^(?:https?:\/\/)?(?:(?:(?:dx|www)\.)?doi\.org\/|(?:www\.)?arxiv\.org\/(?:abs|pdf|html)\/)([^?#\s]+)(?:[?#]\S*)?$/i.exec(
            value,
        );
    // Pasted identifiers can retain URL escapes even without the resolver address.
    if ( link || /^10\.\d{4,9}(?:\/|%2f)/i.test( value ) ) {
        try {
            value = decodeURIComponent( link ? link[ 1 ] : value.split( /[?#]/, 1 )[ 0 ] );
        } catch {
            return value;
        }
    }
    // All versions of a preprint use the same record in the publication catalog.
    return arxivId( value ) || value;
}

const months = [
    'january',
    'february',
    'march',
    'april',
    'may',
    'june',
    'july',
    'august',
    'september',
    'october',
    'november',
    'december',
];

// Keep date parts together so a day such as March 1 cannot match a search for January.
function calendarDate( year, month, day ) {
    const last = new Date( Date.UTC( Number( year ) || 2000, month, 0 ) ).getUTCDate();
    if ( month < 1 || month > 12 || ( day && ( day < 1 || day > last ) ) ) return;
    return [ year, String( month ).padStart( 2, '0' ), day?.padStart( 2, '0' ) ].filter( Boolean ).join( ' ' );
}

const monthNumbers = new Map( [ [ 'sept', 9 ] ] );
months.forEach( ( month, index ) => {
    monthNumbers.set( month, index + 1 );
    monthNumbers.set( month.slice( 0, 3 ), index + 1 );
} );

// A date is one search condition, even in a query such as “Mudd March 3, 2020”.
function splitTerms( query ) {
    const us = /(?:^|\s)(\d{1,2})\/(\d{1,2})\/(\d{4})(?=$|[\s,;.])/.exec( query );
    const iso = /(?:^|\s)(\d{4})[-/](\d{1,2})(?:[-/](\d{1,2}))?(?=$|[\s,;.])/.exec( query );
    if ( us || iso ) {
        const date = us ? calendarDate( us[ 3 ], us[ 1 ], us[ 2 ] ) : calendarDate( iso[ 1 ], iso[ 2 ], iso[ 3 ] );
        const rest = query.replace( ( us || iso )[ 0 ], ' ' );
        return { terms: normalize( rest ).split( ' ' ).filter( Boolean ), dates: date ? [ date ] : [] };
    }
    const terms = normalize( query ).split( ' ' ).filter( Boolean );
    const at = terms.findIndex( ( word ) => monthNumbers.has( word ) );
    if ( at < 0 ) return { terms };
    const month = monthNumbers.get( terms[ at ] );
    const dayOfMonth = /^(\d{1,2})(?:st|nd|rd|th)?$/;
    const after = dayOfMonth.exec( terms[ at + 1 ] )?.[ 1 ];
    const before = !after && dayOfMonth.exec( terms[ at - 1 ] )?.[ 1 ];
    const day = after || before;
    const next = at + ( after ? 2 : 1 );
    const year = /^\d{4}$/.test( terms[ next ] ) ? terms[ next ] : '';
    if ( !day && !year ) return { terms };
    const numeric = calendarDate( year, month, day );
    if ( !numeric ) return { terms, dates: [] };
    const parts = [ months[ month - 1 ], day && Number( day ), year ].filter( Boolean );
    const phrase = terms.splice( before ? at - 1 : at, parts.length ).join( ' ' );
    const written = parts.join( ' ' );
    return { terms, dates: year ? [ phrase, written, numeric ] : [ phrase, written ] };
}

export function matchesQuery( query ) {
    if ( !query.trim() ) return () => true;
    // Bibliographies often use “Lan, L.” instead of “L. Lan”.
    const stripped = citationQuery( query ).replace(
        /^([\p{L}\p{M}’'-]+),\s*(\p{L}\.(?:[\s-]*\p{L}\.)*)(?=\s|,|$)/u,
        '$2 $1',
    );
    const phrase = normalize( stripped );
    if ( !phrase ) return () => false;
    if ( /^(10\.\d{4,9}\/|\d{4}\.\d{4,5}$)/.test( stripped ) ) {
        const exact = ' ' + phrase + ' ';
        return ( text ) => ( ' ' + text + ' ' ).includes( exact );
    }
    // Keep quoted phrases and a leading author with initials together.
    const phrases = [];
    const rest = stripped
        .replace( /["“]([^"“”]+)["”]/gu, ( _, text ) => {
            const part = normalize( text );
            if ( part ) phrases.push( ' ' + part + ' ' );
            return ' ';
        } )
        .trim();
    const author = /^(?:\p{L}\.[\s-]*)+\p{L}[\p{L}\p{M}’'-]*/u.exec( rest )?.[ 0 ];
    if ( author ) phrases.push( ' ' + normalize( author ) + ' ' );
    const { terms, dates } = splitTerms( author ? rest.slice( author.length ) : rest );
    return ( text ) => {
        const words = ' ' + text + ' ';
        return (
            ( !dates || dates.some( ( date ) => words.includes( ' ' + date + ' ' ) ) ) &&
            phrases.every( ( part ) => words.includes( part ) ) &&
            terms.every( ( term ) => words.includes( ' ' + term ) )
        );
    };
}

function yearRange( range ) {
    const [ first, last = first ] = range.split( /[–-]| to / ).map( Number );
    return Array.from( { length: last - first + 1 }, ( _, i ) => first + i );
}

const sentences = Intl.Segmenter && new Intl.Segmenter( 'en', { granularity: 'sentence' } );

// Prefer a single sentence, but retain the paragraph if the query spans sentences.
export function matchingPassage( paragraphs, includesMatch ) {
    const paragraph = paragraphs.find( ( text ) => text && includesMatch( text ) );
    if ( paragraph && sentences ) {
        for ( const { segment } of sentences.segment( paragraph ) ) {
            if ( includesMatch( segment ) ) return segment.trim();
        }
    }
    return paragraph;
}

export function phdLabel( person, columbiaDegree = 'Columbia PhD' ) {
    if ( person.phdInstitution ) return 'PhD ' + person.phdYear + ' · ' + person.phdInstitution;
    return columbiaDegree + ' · ' + person.phdYear;
}

export function abbreviatedName( name, family = name.split( ' ' ).at( -1 ) ) {
    const initials = name
        .slice( 0, -family.length )
        .split( /[\s.-]+/ )
        .filter( Boolean )
        .map( ( part ) => part[ 0 ] );
    return [ ...initials, family ].join( ' ' );
}

// A citation can omit middle initials, as in J. Scott for James M. Scott.
export function nameInitials( name ) {
    const full = abbreviatedName( name );
    const short = name[ 0 ] + ' ' + name.split( ' ' ).at( -1 );
    return full === short ? [ full ] : [ full, short ];
}

export function profileNames( person ) {
    const names = [ person.name, ...( person.publishedAs || [] ) ];
    return [ ...names, ...names.flatMap( nameInitials ) ];
}

export function directoryText( record ) {
    const text = [
        ...( record.id || record.detail ? profileNames( record ) : [ record.name ] ),
        record.role,
        record.academicTitle,
        record.orcid && 'ORCID ' + record.orcid.replaceAll( '-', '' ),
        record.phdYear && phdLabel( record ),
        record.detail,
        record.bio,
    ].join( ' ' );
    const ranges = text.match( /\b\d{4}(?:\s*[–-]\s*| to )\d{4}\b/g ) || [];
    return [ text, ...ranges.flatMap( yearRange ) ].join( ' ' );
}

export function projectYears( project ) {
    return yearRange( project.years );
}

export function projectText( project ) {
    const awards = ( project.awards || [] ).flatMap( ( award ) => [
        award.id,
        award.id?.replaceAll( '-', '' ),
        award.label,
        award.pi,
        award.coPi,
        award.institution,
    ] );
    return [
        project.title,
        project.sponsor,
        funders[ funderId( project ) ],
        project.summary,
        project.paperNote,
        ...awards,
        ...projectYears( project ),
        ...( project.paragraphs || [] ),
    ].join( ' ' );
}

export function filterSummary( search, ...labels ) {
    const query = search.trim();
    return [ query && 'Results for “' + query + '”', ...labels ].filter( Boolean ).join( ' · ' );
}

// Detail pages use the same validated filters and order as the list that opened them.
export function createCatalog(
    { items, text, match, lookup, years, filters = [], sortOptions = [] },
    params,
) {
    const entries = items.map( ( item, key ) => ( {
        item,
        key,
        years: years ? years( item ).map( String ).filter( Boolean ) : [],
    } ) );
    const selectors = [ ...filters ];
    if ( years ) {
        const dates = [ ...new Set( entries.flatMap( ( entry ) => entry.years ) ) ].sort().reverse();
        selectors.push( {
            key: 'year',
            field: 'Year',
            label: 'All years',
            options: dates.map( ( year ) => [ year, year ] ),
        } );
    }
    const selected = Object.fromEntries(
        selectors.map( ( { key, options } ) => {
            const initial = params.get( key );
            return [ key, options.some( ( [ value ] ) => value === initial ) ? initial : '' ];
        } ),
    );
    const search = params.get( 'q' ) || '';
    const sort = sortOptions.find( ( option ) => option.key === params.get( 'sort' ) )?.key || '';

    function find( query = search ) {
        if ( !query.trim() ) return entries;
        const record = lookup?.( query );
        if ( record ) return entries.filter( ( entry ) => entry.item === record );
        const test = matchesQuery( query );
        return entries.filter( ( entry ) => {
            if ( match ) return match( entry.item, test );
            entry.text ??= normalize( text( entry.item ) );
            return test( entry.text );
        } );
    }

    function filter( rows, choices = selected, order = sort ) {
        const results = rows.filter(
            ( entry ) =>
                ( !years || !choices.year || entry.years.includes( choices.year ) ) &&
                filters.every(
                    ( { key, test } ) => !choices[ key ] || test( entry.item, choices[ key ], choices ),
                ),
        );
        const compare = sortOptions.find( ( option ) => option.key === order )?.compare;
        return compare ? results.sort( ( a, b ) => compare( a.item, b.item ) ) : results;
    }
    // Offer a way out of an empty intersection without discarding unrelated choices.
    function alternatives( rows, choices = selected ) {
        const active = selectors.filter( ( { key } ) => choices[ key ] );
        if ( active.length < 2 ) return [];
        return active
            .map( ( { key, field } ) => ( {
                key,
                field,
                count: filter( rows, { ...choices, [ key ]: '' }, '' ).length,
            } ) )
            .filter( ( option ) => option.count );
    }
    function labels( choices = selected ) {
        return selectors
            .map( ( { key, options, summary } ) => {
                const option = options.find( ( [ value ] ) => value === choices[ key ] );
                if ( option ) return summary ? summary( option[ 0 ] ) : option[ 1 ];
            } )
            .filter( Boolean );
    }

    return { selectors, selected, search, sort, find, filter, alternatives, labels };
}
