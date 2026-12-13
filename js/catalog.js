import { funderId, funders } from '../data/projects.js';

export function normalize( text ) {
    return text
        .normalize( 'NFKD' )
        .replace( /\p{M}/gu, '' )
        .toLowerCase()
        .replace( /[^\p{L}\p{N}]+/gu, ' ' )
        .trim();
}

function citationQuery( query ) {
    let value = query.trim().replace( /^doi:\s*/i, '' );
    const link =
        /^(?:https?:\/\/)?(?:(?:dx\.)?doi\.org\/|(?:www\.)?arxiv\.org\/(?:abs|pdf|html)\/)([^?#\s]+)(?:[?#]\S*)?$/i.exec(
            value,
        );
    if ( link ) {
        try {
            value = decodeURIComponent( link[ 1 ] );
        } catch {
            return value;
        }
    }
    // All versions of a preprint use the same record in the publication catalog.
    return value.replace(
        /^(?:arxiv:\s*|10\.48550\/arxiv\.)?(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?\/?$/i,
        '$1',
    );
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
function datePhrase( query, phrase ) {
    if ( /^\d{4}-(0[1-9]|1[0-2])(-\d{2})?$/.test( query ) ) return phrase;
    const parts = /^([a-z]+) (?:(\d{1,2})( \d{4})?|(\d{4}))$/.exec( phrase );
    if ( !parts ) return;
    const [ , name, day, year = '', monthYear ] = parts;
    const month = months.findIndex( ( word ) => word === name || word.slice( 0, 3 ) === name );
    if ( month < 0 ) return;
    if ( monthYear ) return monthYear + ' ' + String( month + 1 ).padStart( 2, '0' );
    return months[ month ] + ' ' + Number( day ) + year;
}

export function matchesQuery( query ) {
    if ( !query.trim() ) return () => true;
    const stripped = citationQuery( query );
    const phrase = normalize( stripped );
    if ( !phrase ) return () => false;
    const date = datePhrase( stripped, phrase );
    if (
        date ||
        /^["“].*["”]$/.test( stripped ) ||
        /^\p{L}\.\s*\p{L}/u.test( stripped ) ||
        /^(10\.\d{4,9}\/|\d{4}\.\d{4,5}$)/.test( stripped )
    ) {
        const exact = ' ' + phrase + ' ';
        const alternate = date && date !== phrase ? ' ' + date + ' ' : '';
        return ( text ) => {
            const words = ' ' + text + ' ';
            return words.includes( exact ) || ( Boolean( alternate ) && words.includes( alternate ) );
        };
    }
    const terms = phrase.split( ' ' );
    return ( text ) => terms.every( ( term ) => ( ' ' + text ).includes( ' ' + term ) );
}

function yearRange( range ) {
    const [ first, last = first ] = range.split( /[–-]| to / ).map( Number );
    return Array.from( { length: last - first + 1 }, ( _, i ) => first + i );
}

export function phdLabel( person, columbiaDegree = 'Columbia PhD' ) {
    if ( person.phdInstitution ) return 'PhD ' + person.phdYear + ' · ' + person.phdInstitution;
    return columbiaDegree + ' · ' + person.phdYear;
}

export function directoryText( record ) {
    const text = [
        record.name,
        record.role,
        record.phdYear && phdLabel( record ),
        record.detail,
        record.bio,
        ...( record.publishedAs || [] ),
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
