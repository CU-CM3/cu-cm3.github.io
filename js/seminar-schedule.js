import { meeting, semesters } from '../data/seminars.js';

export const archive = '#seminars/archive';
export const program = '#seminars/' + meeting.id;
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
