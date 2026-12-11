import { meeting, semesters, scheduleSource } from '../data/seminars.js';
import { seminar, colloquium } from '../data/group.js';
import { projects } from '../data/projects.js';
import {
    element as el,
    link,
    copy,
    heading,
    page,
    tabs,
    dateLabel,
    backToList,
    photoGrid,
    copyControl,
} from './ui.js';
import { catalog } from './catalog.js';
import { projectRow } from './projects.js';

const archive = '#seminars/archive';
const program = '#seminars/' + meeting.id;
const navigation = [
    [ 'Overview', '#seminars' ],
    [ 'Seminar archive', archive ],
];
const termLink = ( term ) => archive + '?term=' + term.id;
const dates = semesters.flatMap( ( term ) => term.entries.map( ( entry ) => ( { ...entry, term } ) ) );
const longDate = new Intl.DateTimeFormat( 'en-US', { dateStyle: 'full', timeZone: 'UTC' } );

function sessionText( entry ) {
    return [
        entry.date,
        longDate.format( new Date( entry.date ) ),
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

export const seminarSearch = [
    [ 'Seminar archive', archive, 'Seminars', 'Weekly group seminar', seminar.description ],
    [
        meeting.title,
        program,
        'Events',
        meeting.date,
        ...meeting.paragraphs,
        ...meeting.sessions.map( sessionText ),
    ],
    ...dates
        .filter( ( entry ) => entry.title )
        .map( ( entry ) => [
            entry.title,
            archive + '?' + new URLSearchParams( { q: entry.title } ),
            'Seminars',
            sessionText( entry ),
        ] ),
    ...semesters.map( ( term ) => [
        term.term,
        termLink( term ),
        'Seminars',
        term.note,
        ...term.entries.filter( ( entry ) => !entry.title ).map( sessionText ),
    ] ),
];

function scheduleRow( entry ) {
    const { date, start, end, room, term, title, speaker } = entry;
    const from = el( 'time', '', start );
    const to = el( 'time', '', end );
    from.dateTime = date + 'T' + start;
    to.dateTime = date + 'T' + end;
    return el(
        'div',
        'schedule-row',
        dateLabel( date ),
        el( 'span', 'schedule-time', from, '–', to ),
        el(
            'span',
            'schedule-place',
            entry.online ? 'Online' : room,
            entry.online && el( 'small', '', room + ' in the original schedule' ),
        ),
        term && link( term.term, termLink( term ), 'schedule-term' ),
        title &&
            el(
                'div',
                'schedule-topic',
                el( 'strong', '', title ),
                speaker && el( 'span', '', speaker ),
            ),
    );
}

function seminarArchive() {
    return page(
        'Seminar Archive',
        tabs( navigation, archive ),
        el(
            'p',
            'schedule-source',
            'The ',
            link( 'original CM³ schedule', scheduleSource ),
            ' groups meetings by term. The year filter uses the meeting date. All times are local to New York.',
        ),
        el(
            'div',
            'seminar-archive',
            catalog( {
                name: 'seminar',
                items: dates,
                limit: 40,
                text: ( entry ) => entry.term.term + ' ' + sessionText( entry ),
                years: ( entry ) => [ entry.date.slice( 0, 4 ) ],
                filters: [
                    {
                        key: 'term',
                        label: 'All terms',
                        options: semesters.map( ( t ) => [ t.id, t.term ] ),
                        test: ( entry, id ) => entry.term.id === id,
                    },
                ],
                placeholder: 'Search by date, speaker, topic or room',
                resultAction: () => copyControl( 'Copy link', () => location.href ),
                row: scheduleRow,
            } ),
        ),
    );
}

function meetingProgram() {
    const project = projects.find( ( p ) => p.id === meeting.id );
    return el(
        'article',
        'wrap page meeting',
        backToList( '#seminars', 'Seminars & Events' ),
        el( 'span', 'metadata', meeting.date ),
        el( 'h1', '', meeting.title ),
        meeting.paragraphs.map( copy ),
        el(
            'div',
            'section-columns meeting-details',
            el(
                'section',
                'block',
                heading( 'Tentative program' ),
                copy( 'All times are local to New York.' ),
                el( 'div', 'meeting-program', meeting.sessions.map( scheduleRow ) ),
            ),
            el(
                'div',
                '',
                project && el( 'section', 'block', heading( 'Research project' ), projectRow( project ) ),
                link( 'CM³ meeting announcement', meeting.source, 'arrow' ),
                photoGrid( [ meeting.photo ] ),
            ),
        ),
    );
}

export function seminars( id ) {
    if ( id === 'archive' ) return seminarArchive();
    if ( id === meeting.id ) return meetingProgram();
    if ( id )
        return page( 'Meeting not found', link( 'Browse seminars and events', '#seminars', 'arrow' ) );
    return page(
        'Seminars & Events',
        tabs( navigation, '#seminars' ),
        el(
            'div',
            'split seminar-overview',
            el(
                'div',
                '',
                el(
                    'section',
                    '',
                    heading( 'Weekly group seminar' ),
                    copy( seminar.description ),
                    el(
                        'p',
                        '',
                        'We help host the ',
                        link( ...colloquium ),
                        ' and participate in the Numerical Analysis Research Club.',
                    ),
                ),
                el(
                    'section',
                    'block',
                    heading( 'Meetings' ),
                    el( 'span', 'metadata', meeting.date ),
                    el( 'h3', '', link( meeting.title, program ) ),
                ),
            ),
            photoGrid( [ seminar.photo ] ),
        ),
        el(
            'section',
            'block',
            heading( 'Past seminars' ),
            link( 'Browse all ' + dates.length + ' seminar dates', archive, 'arrow' ),
            el(
                'div',
                'term-list',
                semesters.map( ( term ) =>
                    el(
                        'section',
                        '',
                        el( 'h3', '', link( term.term, termLink( term ) ) ),
                        el(
                            'span',
                            'metadata',
                            term.entries.length +
                                ( term.entries.length === 1 ? ' seminar' : ' seminars' ),
                        ),
                        term.note && copy( term.note ),
                    ),
                ),
            ),
        ),
    );
}
