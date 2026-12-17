import { meeting, semesters } from '../data/seminars.js';
import { dateText } from './dates.js';
import { readingId } from './urls.js';

export const archive = '#seminars/archive';
export const program = '#seminars/' + meeting.id;
export const archivePage = 'seminars/';
export const eventsPage = archivePage + 'events.html';
export const programPage = archivePage + meeting.id + '.html';
// The program has more than one session on each day.
export const sessionId = ( entry ) => entry.date + '-' + entry.start.replace( ':', '' );
export const termLink = ( term ) => archive + '?term=' + term.id;
export const seminarLink = ( entry ) =>
    archive + '?' + new URLSearchParams( { q: entry.date, term: entry.term.id } );
export const seminarDates = () =>
    semesters.flatMap( ( term ) => term.entries.map( ( entry ) => ( { ...entry, term } ) ) );
export const seminarLocation = ( entry ) => ( entry.online ? 'Online' : entry.room );

export function seminarsByTerm( entries ) {
    const groups = new Map();
    for ( const entry of entries ) {
        if ( !groups.has( entry.term ) ) groups.set( entry.term, [] );
        groups.get( entry.term ).push( entry );
    }
    return groups;
}

const locations = new Set( semesters.flatMap( ( term ) => term.entries.map( seminarLocation ) ) );
export const locationFilter = {
    key: 'location',
    field: 'Location',
    label: 'All locations',
    options: [ ...locations ].sort().map( ( location ) => [ location, location ] ),
    test: ( entry, location ) => seminarLocation( entry ) === location,
};

const dates = seminarDates();
const datesById = new Map( dates.map( ( entry ) => [ entry.date, entry ] ) );
const termsById = new Map( semesters.map( ( term ) => [ term.id, term ] ) );

// Both the archive and site search recognize a pasted date link. The site
// search can also open a term or the meeting program.
function scheduleTarget( query ) {
    const id = readingId( query, 'seminars' );
    if ( id === undefined ) return;
    if ( id === 'events' ) return { url: '#seminars' };
    if ( id === meeting.id ) return { url: program };
    if ( id === '' ) return { url: archive };
    let entry = datesById.get( id );
    let term = termsById.get( id );
    if ( id === 'archive' ) {
        const params = new URLSearchParams( query.trim().split( archive + '?' )[ 1 ] );
        if ( !params.size ) return { url: archive };
        term = termsById.get( params.get( 'term' ) );
        entry = datesById.get( params.get( 'q' ) );
        if ( params.has( 'term' ) && ( !term || ( entry && entry.term !== term ) ) ) return;
        if ( !entry && params.size > 1 ) return;
    }
    if ( entry ) return { entry, url: seminarLink( entry ) };
    if ( term ) return { url: termLink( term ) };
}

export const seminarDestination = ( query ) => scheduleTarget( query )?.url;

const months = [ ...new Set( dates.map( ( entry ) => entry.date.slice( 0, 7 ) ) ) ].sort();
export const archivePeriod = dateText( months[ 0 ] ) + ' to ' + dateText( months.at( -1 ) );
const monthFilter = {
    key: 'month',
    field: 'Month',
    label: 'All months',
    options: months.map( ( id ) => [ id, dateText( id ) ] ).reverse(),
    test: ( entry, month ) => entry.date.startsWith( month ),
};
const termFilter = {
    key: 'term',
    field: 'Term',
    label: 'All terms',
    options: semesters.map( ( term ) => [ term.id, term.term ] ),
    test: ( entry, id ) => entry.term.id === id,
};
export const seminarCatalog = {
    items: dates,
    lookup: ( query ) => scheduleTarget( query )?.entry,
    text: ( entry ) => 'Seminar ' + entry.term.term + ' ' + sessionText( entry ),
    years: ( entry ) => [ entry.date.slice( 0, 4 ) ],
    filters: [ termFilter, locationFilter, monthFilter ],
};

// Use the dates, including those that fall outside the term on the original schedule.
export function monthsByYear( entries, selected ) {
    const counts = new Map();
    for ( const entry of entries ) {
        const id = entry.date.slice( 0, 7 );
        counts.set( id, ( counts.get( id ) || 0 ) + 1 );
    }
    if ( selected && !counts.has( selected ) ) counts.set( selected, 0 );
    const maximum = Math.max( 1, ...counts.values() );
    const years = new Set( [ ...counts.keys() ].map( ( id ) => id.slice( 0, 4 ) ) );
    return [ ...years ]
        .sort()
        .reverse()
        .map( ( year ) => ( {
            year,
            months: Array.from( { length: 12 }, ( _, index ) => {
                const id = year + '-' + String( index + 1 ).padStart( 2, '0' );
                const count = counts.get( id ) || 0;
                const name = dateText( id );
                return {
                    id,
                    month: name.slice( 0, 3 ),
                    label: name + ', ' + count + ( count === 1 ? ' seminar' : ' seminars' ),
                    count,
                    share: ( count / maximum ) * 100 + '%',
                };
            } ),
        } ) );
}

const dateLabel = new Intl.DateTimeFormat( 'en-US', { dateStyle: 'long', timeZone: 'UTC' } );
const weekday = new Intl.DateTimeFormat( 'en-US', { weekday: 'long', timeZone: 'UTC' } );
export const seminarDateLabel = ( date ) => dateLabel.format( new Date( date ) );
export const seminarWeekday = ( date ) => weekday.format( new Date( date ) );

export function sessionText( entry ) {
    return [
        entry.date,
        seminarWeekday( entry.date ) + ', ' + seminarDateLabel( entry.date ),
        'at',
        entry.start,
        entry.end,
        entry.room,
        entry.online && 'Online',
        entry.speaker,
        entry.title,
    ]
        .filter( Boolean )
        .join( ' ' );
}

// Retain local wall-clock times and the original room for dates that moved online.
export function scheduleCsv( entries ) {
    const columns = [
        'term',
        'date',
        'weekday',
        'start_time',
        'end_time',
        'time_zone',
        'location',
        'original_room',
        'title',
        'speaker',
        'status',
    ];
    const quote = ( field = '' ) => '"' + field.replaceAll( '"', '""' ) + '"';
    const rows = entries.map( ( entry ) =>
        [
            entry.term?.term,
            entry.date,
            seminarWeekday( entry.date ),
            entry.start,
            entry.end,
            'America/New_York',
            seminarLocation( entry ),
            entry.online ? entry.room : '',
            entry.title,
            entry.speaker,
            entry.term ? 'Archive' : 'Tentative',
        ]
            .map( quote )
            .join( ',' ),
    );
    return [ columns.join( ',' ), ...rows, '' ].join( '\r\n' );
}
