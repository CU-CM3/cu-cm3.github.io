import { Fragment, h } from 'vue';
import { colloquium, groupLunch, seminar } from '../data/group.js';
import { projects } from '../data/projects.js';
import { projectPage } from '../js/projects.js';
import { meeting, scheduleSource, semesters } from '../data/seminars.js';
import {
    archive,
    archivePage,
    archivePeriod,
    eventsPage,
    program,
    programPage,
    seminarCatalog,
    seminarDateLabel,
    seminarLocation,
    seminarWeekday,
    sessionId,
} from '../js/seminar-schedule.js';
import { dateLabel, link } from '../js/ui.js';
import { imageUrl } from '../js/urls.js';
import { photoSizes } from './news-images.js';
import { readingMetadata, readingPage, readingPagesPlugin } from './reading-pages.js';

const pages = new Map( [
    [ archivePage + 'index.html', null ],
    [ eventsPage, eventsPage ],
    [ programPage, meeting ],
] );
export const seminarInputs = [ ...pages.keys() ];
const dates = seminarCatalog.items;
if ( new Set( dates.map( ( entry ) => entry.date ) ).size !== dates.length )
    throw new Error( 'Each seminar date needs a unique link in the archive.' );

const archiveTitle = 'Seminar archive';
const period = dates.length + ' seminar dates from ' + archivePeriod;
const localTime = 'All times are local to New York.';

function actions( record ) {
    const file = 'cm3-' + ( record ? record.id : 'seminars' ) + '.csv';
    return h( 'div', { class: 'reader-actions' }, [
        h( 'a', { href: '../' + file, download: '' }, 'Download CSV' ),
        h(
            'a',
            { class: 'arrow', href: '../' + ( record ? program : archive ) },
            record ? 'Interactive program' : 'Search seminars',
        ),
    ] );
}

function row( entry, inArchive ) {
    const { date, start, end } = entry;
    const id = inArchive ? date : sessionId( entry );
    const time = ( value ) => h( 'time', { datetime: date + 'T' + value }, value );
    return h( 'li', { class: 'schedule-row', id, tabindex: -1 }, [
        h( 'a', { class: 'schedule-date', href: '#' + id }, [
            h( 'time', { datetime: date }, seminarDateLabel( date ) ),
            h( 'span', seminarWeekday( date ) ),
        ] ),
        h( 'span', { class: 'schedule-time' }, [ time( start ), '–', time( end ) ] ),
        h( 'span', { class: 'schedule-place' }, [
            seminarLocation( entry ),
            entry.online && h( 'small', 'Originally ' + entry.room ),
        ] ),
        entry.title &&
            h( 'div', { class: 'schedule-topic' }, [
                h( 'strong', entry.title ),
                entry.speaker && h( 'span', entry.speaker ),
            ] ),
    ] );
}

function schedule() {
    return h( 'div', { class: 'wrap page seminar-index' }, [
        h( 'div', { class: 'reader-heading' }, [ h( 'h1', archiveTitle ), actions() ] ),
        h( 'p', [
            'The ',
            link( 'original CM³ schedule', scheduleSource ),
            ' lists ' + period + '. Each date stays under its original term. ' + localTime,
        ] ),
        h( 'nav', { class: 'event-links', 'aria-label': 'Seminars and events' }, [
            h( 'a', { href: '../' + eventsPage }, 'Seminars and events' ),
            h(
                'a',
                { class: 'program-link', href: '../' + programPage },
                'DyGenAI tentative program · ' + meeting.date,
            ),
        ] ),
        h(
            'nav',
            { id: 'terms', 'aria-label': 'Seminar terms', tabindex: -1 },
            semesters.map( ( term ) => h( 'a', { href: '#' + term.id }, term.term ) ),
        ),
        ...semesters.map( ( term ) =>
            h( 'section', { class: 'schedule-group', id: term.id, tabindex: -1 }, [
                h( 'div', { class: 'schedule-heading' }, [
                    h( 'h2', term.term ),
                    h( 'a', { href: '#terms' }, 'All terms ↑' ),
                ] ),
                term.note && h( 'p', { class: 'schedule-note' }, term.note ),
                h(
                    'ul',
                    term.entries.map( ( entry ) => row( entry, true ) ),
                ),
            ] ),
        ),
    ] );
}

function photo( [ file, caption ] ) {
    const src = '../' + imageUrl( file );
    return h( 'figure', [
        h( 'a', { href: src, 'aria-label': 'Open photo, ' + caption }, [
            h( 'img', { src, alt: caption, ...photoSizes[ file ] } ),
        ] ),
        h( 'figcaption', caption ),
    ] );
}

function events( template ) {
    const title = 'Seminars and events';
    const metadata = readingMetadata( {
        title,
        path: eventsPage,
        description: seminar.description,
        image: groupLunch.photo[ 0 ],
        caption: groupLunch.photo[ 1 ],
        type: 'website',
    } );
    const body = h( 'article', { class: 'wrap page event-overview' }, [
        h( 'div', { class: 'reader-heading' }, [
            h( 'h1', title ),
            h( 'div', { class: 'reader-actions' }, [
                h( 'a', { href: '../#seminars', class: 'arrow' }, 'Interactive site' ),
            ] ),
        ] ),
        h( 'section', [
            h( 'div', [
                h( 'h2', 'Group lunch' ),
                dateLabel( groupLunch.date ),
                h(
                    'p',
                    'During a visit to Columbia, ' +
                        groupLunch.guest +
                        ' joined the group for lunch at ' +
                        groupLunch.venue +
                        '.',
                ),
            ] ),
            photo( groupLunch.photo ),
        ] ),
        h( 'section', [
            h( 'div', [
                h( 'h2', 'Meetings' ),
                h( 'span', { class: 'metadata' }, meeting.date ),
                h( 'a', { href: '../' + programPage }, meeting.title + ' · Tentative program' ),
            ] ),
            photo( meeting.photo ),
        ] ),
        h( 'section', [
            h( 'div', [
                h( 'h2', 'Group seminars' ),
                h( 'p', seminar.description ),
                h( 'p', [
                    'We help host the ',
                    link( ...colloquium ),
                    ' and participate in the Numerical Analysis Research Club.',
                ] ),
                h( 'a', { href: './' }, 'Browse ' + period ),
            ] ),
            photo( seminar.photo ),
        ] ),
    ] );
    return readingPage( template, 'seminars', eventsPage, h( Fragment, metadata ), body );
}

function meetingProgram( record ) {
    const project = projects.find( ( item ) => item.id === record.id );
    return h( 'article', { class: 'wrap page meeting' }, [
        h( 'div', { class: 'reader-heading' }, [
            h( 'a', { href: './' }, '← ' + archiveTitle ),
            actions( record ),
        ] ),
        h( 'p', { class: 'metadata' }, record.date ),
        h( 'h1', record.title ),
        ...record.paragraphs.map( ( text ) => h( 'p', text ) ),
        h( 'section', { class: 'block' }, [
            h( 'h2', 'Tentative program' ),
            h( 'p', localTime ),
            h(
                'ul',
                { class: 'meeting-program' },
                record.sessions.map( ( entry ) => row( entry, false ) ),
            ),
        ] ),
        h( 'p', [
            link( 'CM³ meeting announcement', record.source ),
            project && [
                ' · ',
                h( 'a', { href: '../' + projectPage( project ) }, 'DyGenAI research project' ),
            ],
        ] ),
        photo( record.photo ),
    ] );
}

export function renderSeminars( template, record ) {
    if ( record === eventsPage ) return events( template );
    const path = record ? programPage : archivePage;
    const metadata = readingMetadata( {
        title: record?.title || archiveTitle,
        path,
        type: record ? 'article' : 'website',
        description: record
            ? 'Tentative program for the ' +
              record.title +
              ' at Columbia University, ' +
              record.date +
              '.'
            : 'Browse ' + period + ' in the CM³ archive at Columbia University.',
        image: record?.photo[ 0 ],
        caption: record?.photo[ 1 ],
    } );
    return readingPage(
        template,
        'seminars',
        path,
        h( Fragment, metadata ),
        record ? meetingProgram( record ) : schedule(),
    );
}

export function seminarPagesPlugin() {
    return readingPagesPlugin(
        'seminars',
        pages,
        new URL( './seminars.html', import.meta.url ),
        renderSeminars,
    );
}
