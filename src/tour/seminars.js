import { meeting } from '../../data/seminars.js';
import { createCatalog } from '../../js/catalog.js';
import { dateText } from '../../js/dates.js';
import { seminarCatalog, seminarLocation, seminarWeekday } from '../../js/seminar-schedule.js';
import { archiveEntry, archiveGroups, archiveList, searchEntry } from './archives.js';

const groups = archiveGroups( seminarCatalog, 'All seminars' );
const program = { label: 'DyGenAI meeting', items: meeting.sessions };
groups.splice( 1, 0, program );
export const latestSeminar = archiveEntry( groups[ 0 ] );
export const meetingProgram = archiveEntry( program );

function inTerm( item ) {
    const group = groups.find( ( g ) => g.key === 'term' && g.value === item.term.id );
    return archiveEntry( group, group.items.indexOf( item ) );
}

// The chalkboard and the projector refer to the same talk.
export const featuredSeminar = inTerm(
    seminarCatalog.items.find( ( item ) => item.date === '2016-08-15' && item.speaker ),
);

function fromArchive( path ) {
    const params = new URLSearchParams( path.split( '?' )[ 1 ] );
    if ( !params.size ) return latestSeminar;
    const catalog = createCatalog( seminarCatalog, params );
    const items = catalog.filter( catalog.find() ).map( ( row ) => row.item );
    // A seminar permalink identifies a day in its original term. Keep
    // the other dates in that term within reach.
    if (
        items.length === 1 &&
        items[ 0 ].date === params.get( 'q' ) &&
        [ ...params.keys() ].every( ( key ) => key === 'q' || key === 'term' )
    )
        return inTerm( items[ 0 ] );
    return searchEntry( groups, params, items, 'Seminar results' );
}

export function openSeminars( id, path = '', saved ) {
    let entry = saved;
    if ( !entry && id === meeting.id ) entry = meetingProgram;
    if ( !entry && id === 'archive' ) entry = fromArchive( path );
    return archiveList( groups, entry );
}

export function seminarLabel( item ) {
    return dateText( item.date ) + ' · ' + item.start + ' · ' + ( item.title || seminarLocation( item ) );
}

const sessions = meeting.sessions.map( ( item ) => ( {
    day: seminarWeekday( item.date ).slice( 0, 3 ) + ' ' + Number( item.date.slice( 8 ) ),
    hours: item.start + '–' + item.end,
    title: item.title,
    room: seminarLocation( item ),
} ) );

export function seminarDisplay( { group, item, index } ) {
    const { date, start, end } = item;
    if ( group === program ) return { index, start, sessions, date: meeting.date };
    const month = date.slice( 0, 7 );
    const first = new Date( month + '-01' );
    const last = new Date( first );
    last.setUTCMonth( first.getUTCMonth() + 1, 0 );
    const dates = [];
    let earlier, later;
    // The archive runs from newest to oldest. The arrows on the calendar
    // move in calendar order and skip months with no matching dates.
    group.items.forEach( ( entry, i ) => {
        const other = entry.date.slice( 0, 7 );
        if ( other < month ) earlier ??= i;
        else if ( other > month ) later = i;
        else dates.push( { day: Number( entry.date.slice( 8 ) ), index: i } );
    } );
    return {
        index,
        start,
        end,
        room: seminarLocation( item ),
        term: item.term.term,
        month: dateText( month ),
        firstWeekday: first.getUTCDay(),
        daysInMonth: last.getUTCDate(),
        weekday: seminarWeekday( date ),
        selectedDay: Number( date.slice( 8 ) ),
        dates,
        earlier,
        later,
    };
}
