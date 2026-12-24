import { figureLink, gallery } from '../../data/gallery.js';
import { news } from '../../data/news.js';
import { meeting } from '../../data/seminars.js';
import { matchesQuery, normalize } from '../../js/catalog.js';
import { dateText } from '../../js/dates.js';
import { newsLink } from '../../js/news-archive.js';
import { newsPreview } from '../../js/news-preview.js';
import { findResults, searchIndex } from '../../js/search.js';
import { program, sessionId, sessionText } from '../../js/seminar-schedule.js';
import { siteLocation } from '../../js/urls.js';
import { archiveEntry, openNews } from './archives.js';
import { globeVisit } from './cells.js';
import { times } from './coarsening.js';
import { initialProbe } from './energy.js';
import { guidedLink, guides } from './guides.js';
import { linkedVisit } from './links.js';
import { stepTime } from './pendulum.js';
import { portraitIndex, portraits } from './people.js';
import { openPublication, publicationPage, yearPages } from './publications.js';
import { guideCover, researchView, roomExhibits, rooms } from './rooms.js';
import { meetingProgram, openSeminars, seminarLabel } from './seminars.js';
import { cornerAt } from './view.js';

// Search the objects visitors see as well as the research topics in the guide.
export function exhibitGuide( room ) {
    return roomExhibits( room ).map( ( entry, index ) => {
        const label = entry.model ?? entry.title;
        const type = room.name + ' · Exhibit ' + ( index + 1 );
        const fields = [
            type,
            room.location,
            label,
            entry.title,
            entry.text,
            entry.keywords,
            entry.area?.description,
            entry.area?.topics,
            entry.names,
            entry.links?.map( ( [ name ] ) => name ),
            Array.isArray( entry.board ) && entry.board.join( ' ' ),
        ];
        return {
            label,
            type,
            detail: entry.model && entry.title,
            scope: 'exhibits',
            title: normalize( [ room.name, label, entry.model && entry.title ].join( ' ' ) ),
            text: normalize( fields.filter( Boolean ).join( ' ' ) ),
            url: entry.area && '#research/' + entry.area.id,
            item: entry.sample,
            room: room.id,
            index,
        };
    } );
}

// A visitor can have a separate alumni card. The search result determines
// which of the two records to put on the portrait board.
function profile( row ) {
    if ( row.url.startsWith( '#people/visitors?' ) )
        return portraits.find( ( entry ) => entry.visit && entry.person.name === row.label );
    if ( row.person || row.url.startsWith( '#people/dissertations/' ) )
        return portraits[ portraitIndex( row.url.slice( '#people/'.length ) ) ];
}

function destination( row ) {
    const { scope, url } = row;
    if ( scope === 'people' ) {
        const card = profile( row );
        if ( card )
            return { room: 'people', index: 0, portrait: card.index, file: card.person.image };
    }
    if ( scope === 'gallery' ) {
        const view = researchView( url );
        const file = gallery.find( ( figure ) => figureLink( figure ) === url )?.file;
        if ( view.index !== undefined ) return { room: 'research', ...view, file };
    }
    if ( scope === 'publications' ) return { room: 'publications', index: 1 };
    if ( scope === 'news' ) {
        const story = news.find( ( item ) => newsLink( item ) === url );
        return { room: 'news', index: 0, article: story };
    }
    if ( scope === 'seminars' && url.startsWith( '#seminars/archive?' ) )
        return { room: 'seminars', index: 2 };
}

// Keep a route together in the results. A visitor who remembers a stop
// by name can also open that stop directly, with its original settings.
function guideResult( guide, stop ) {
    const { room, number } = guide.stops[ stop ?? 0 ];
    const count = guide.stops.length;
    return {
        scope: 'guides',
        room,
        index: number - 1,
        url: guidedLink( guide, stop ?? 0 ),
        still: guideCover( guide.id ),
        type:
            stop == null
                ? 'Guided tour · ' + count + ' stops'
                : 'Stop ' + ( stop + 1 ) + ' of ' + count + ' · ' + guide.title,
        label: stop == null ? guide.title : guide.stops[ stop ].title,
        detail: stop == null ? guide.description : guide.stops[ stop ].cue,
    };
}

let index;
function buildIndex() {
    const rows = rooms.flatMap( exhibitGuide );
    for ( const guide of guides ) {
        const subjects = guide.stops.map(
            ( step ) =>
                rows.find( ( row ) => row.room === step.room && row.index === step.number - 1 ).label,
        );
        const titles = guide.stops.map( ( stop ) => normalize( stop.title ) );
        rows.push( {
            ...guideResult( guide ),
            guide,
            titles,
            title: normalize( guide.title ),
            text: normalize(
                [ 'Guided tours', guide.title, guide.description, ...subjects, ...titles ].join( ' ' ),
            ),
        } );
    }
    for ( const row of searchIndex() ) {
        const stop = destination( row );
        if ( stop ) rows.push( { ...row, ...stop } );
    }
    // The projector shows each meeting session on a separate line.
    meeting.sessions.forEach( ( session, i ) => {
        const type = [
            meetingProgram.group.label,
            dateText( session.date ),
            session.start,
            session.room,
        ].join( ' · ' );
        rows.push( {
            label: session.title,
            title: normalize( session.title ),
            text: normalize( [ type, meeting.title, sessionText( session ) ].join( ' ' ) ),
            type,
            scope: 'seminars',
            url: program + '?section=' + sessionId( session ),
            room: 'seminars',
            index: 2,
            session: i,
        } );
    } );
    return rows;
}

function cellLabel( { cellPath: path, item, byLength, connected } ) {
    const cell = 'Cell ' + ( item + 1 );
    if ( !path ) return connected ? cell + ' · Delaunay triangles' : cell;
    if ( path.length === 1 ) return 'Start cell ' + ( item + 1 );
    const route = 'Cell ' + ( path[ 0 ] + 1 ) + ' to cell ' + ( path.at( -1 ) + 1 );
    return [ route, item !== path.at( -1 ) && cell, byLength && 'Shortest distance' ]
        .filter( Boolean )
        .join( ' · ' );
}

// A pasted tour link may describe one of many records on the same screen.
// Preview the resolved record and measurements, including the selected photo.
function sharedPreview( visit, room ) {
    const { exhibit, item, story, seminar, pendulum } = visit;
    if ( exhibit === null ) {
        const side = visit.yaw === undefined ? 'room' : cornerAt( visit.yaw ).name;
        const names = {
            room: 'Starting view',
            back: 'Opposite view',
            left: 'Left view',
            right: 'Right view',
        };
        return { still: room.stills[ side ], detail: names[ side ] };
    }
    if ( visit.portrait !== undefined ) {
        const card = portraits[ visit.portrait ];
        return { label: card.person.name, detail: card.group.title, file: card.person.image };
    }
    if ( visit.page !== undefined ) {
        const paper = publicationPage( visit.page );
        return {
            label: paper.title,
            detail: item === 'cards' ? 'Index cards · ' + paper.year : paper.source,
        };
    }
    if ( story ) {
        const [ file, caption ] = story.item.images[ story.photo ] ?? [];
        return { label: story.item.title, file, detail: caption || dateText( story.item.date ) };
    }
    if ( seminar )
        return {
            label: seminarLabel( seminar.item ),
            detail: item === 'clock' ? 'Seminar clock' : seminar.group.label,
        };
    if ( room.id === 'home' && exhibit === 1 && item !== undefined )
        return { detail: cellLabel( visit ) };
    if ( visit.gyroid )
        return { detail: 'Height ' + visit.gyroid.height + '% · Turn ' + visit.gyroid.turn + '°' };
    if ( visit.diffusion ) {
        const { step, reach, site } = visit.diffusion;
        return { detail: 'Step ' + step + ' · Reach ' + reach + ' · Site ' + site };
    }
    if ( visit.sample ) {
        const { stage, depth, gold } = visit.sample;
        return {
            detail:
                'Time ' +
                times[ stage ] +
                ' · Cut ' +
                depth +
                ' · ' +
                ( gold ? 'Gold' : 'Blue' ) +
                ' phase',
        };
    }
    if ( room.id === 'research' && exhibit === 1 )
        return {
            detail:
                'Angle ' +
                ( visit.degrees ?? 0 ) +
                '° · Position ' +
                ( visit.probe ?? initialProbe ) +
                '%',
        };
    if ( pendulum ) {
        const view = item === 'graphs' ? 'Graphs' : item === 'rods' ? 'Rods' : 'Full setup';
        const time = ( pendulum.tick * stepTime ).toFixed( 3 );
        return {
            detail: view + ' · ' + time + ' s' + ( pendulum.comparing ? ' · Compare releases' : '' ),
        };
    }
    if ( room.id === 'research' && exhibit === 4 )
        return {
            detail:
                visit.cutDepth === 0
                    ? 'Whole vesicle'
                    : 'Cut depth ' +
                      ( visit.cutDepth ?? 100 ) +
                      '% · Position ' +
                      ( visit.across ?? 50 ) +
                      '%',
        };
    const entry = roomExhibits( room, visit.topic )[ exhibit ];
    const person = entry.people?.[ item ?? 0 ];
    if ( person ) return { file: person.image, detail: person.name };
    if ( entry.artwork && item )
        return {
            detail:
                ( entry.assembly ? 'Emblem' : 'Lettering' ) +
                ' · Frame ' +
                item +
                ' of ' +
                entry.artwork.count,
        };
    if ( entry.slideshow && !entry.photos )
        return { detail: visit.slide ? 'CU CM³ lettering' : 'CM³ emblem' };
    const photo = entry.photos?.[ visit.slide ?? item ?? 0 ];
    if ( photo ) return { file: photo[ 0 ], detail: photo[ 1 ] };
}

function sharedResult( visit ) {
    const room = rooms[ visit.room ];
    const row = exhibitGuide( room )[ visit.exhibit ];
    const guided = visit.guided;
    const type = row?.type ?? room.name;
    return {
        ...row,
        room: room.id,
        scope: 'exhibits',
        label: row?.label ?? room.location,
        type: guided ? `${type} · ${guided.guide.title} · Stop ${guided.index + 1}` : type,
        ...sharedPreview( visit, room ),
        shared: visit,
    };
}

// Decode each saved position once when the list changes. Typing a
// filter should not solve a path or reopen an archive on each letter.
export function recentExhibits( links ) {
    return links.map( ( link ) => {
        const row = sharedResult( linkedVisit( link ) );
        const paper = new URLSearchParams( link.split( '?' )[ 1 ] ).get( 'paper' );
        const text = normalize( [ row.type, row.label, row.detail, paper ].join( ' ' ) );
        return { ...row, text, recent: link };
    } );
}

export function recentMatches( rows, query ) {
    const matches = matchesQuery( query );
    return rows.filter( ( row ) => matches( row.text ) );
}

export function tourMatches( query ) {
    // Open a copied room or exhibit in this tour, leaving the article
    // underneath the dialog and the browser's Back button untouched.
    if ( query.includes( '#home?tour=' ) ) {
        const visit = linkedVisit( siteLocation( query )?.hash ?? '' );
        if ( visit ) return [ sharedResult( visit ) ];
    }
    index ??= buildIndex();
    if ( !query ) return index;
    const term = normalize( query );
    // A year alone still searches every record. "Index cards 2018" opens
    // that year's first card on the rack instead of the reading desk.
    const cards = /^(?:(\d{4}) )?(?:index cards?|card catalog|cards)(?: (?:for )?(\d{4}))?$/.exec(
        term,
    );
    if ( cards && !( cards[ 1 ] && cards[ 2 ] ) ) {
        const year = cards[ 1 ] || cards[ 2 ];
        const pages = year && yearPages.get( Number( year ) );
        if ( year && !pages ) return [];
        const shelf = index.find( ( row ) => row.room === 'publications' && row.index === 0 );
        return [
            {
                ...shelf,
                label: year ? 'Index cards · ' + year : 'Index cards',
                detail: pages
                    ? pages.length + ( pages.length === 1 ? ' publication' : ' publications' )
                    : 'Browse publications by year',
                item: 'cards',
                book: pages && { page: pages[ 0 ] },
            },
        ];
    }
    // A pasted link can also resolve to a filtered page with no exhibit.
    const rows = findResults( index, query ).filter( ( row ) => row.room );
    const route = rows.findIndex( ( row ) => row.titles?.includes( term ) );
    if ( route >= 0 ) {
        const [ row ] = rows.splice( route, 1 );
        rows.unshift( guideResult( row.guide, row.titles.indexOf( term ) ) );
    }
    const mesh = rows[ 0 ]?.href && globeVisit( rows[ 0 ].href );
    if ( mesh ) {
        const globe = index.find( ( row ) => row.room === 'home' && row.index === 1 );
        return [ { ...globe, ...mesh, detail: cellLabel( mesh ) }, ...rows ];
    }
    // A wall label can mention everyone at a ceremony. Prefer the actual
    // photograph when the visitor enters its caption. Preserve the order
    // of stories on the archive monitor.
    if ( rows[ 0 ]?.scope === 'exhibits' ) {
        const first = rows.findIndex( ( row ) => row.article );
        const caption = term;
        if (
            first > 0 &&
            normalize( rows[ 0 ].label ) !== caption &&
            rows[ first ].article.images.some( ( [ , text ] ) => text && normalize( text ) === caption )
        )
            rows.unshift( ...rows.splice( first, 1 ) );
    }
    return rows;
}

// A caption match can point to a different photo than the story's cover.
export function tourPreview( row, query ) {
    if ( row.article ) {
        const preview = newsPreview( row.article, query );
        const file = preview?.image ?? row.article.images[ 0 ]?.[ 0 ];
        return { ...row, file, detail: preview?.text };
    }
    return row.preview ? { ...row, detail: row.preview( query ) } : row;
}

// Resolve a collection only when a result is opened. Keep the order of
// the matching papers or stories when turning pages in the room.
export function tourStop( row, query ) {
    const origin = { fromSearch: true, searchQuery: query };
    const { scope, url, session } = row;
    if ( scope === 'guides' ) return { ...row, shared: linkedVisit( url ) };
    if ( scope === 'publications' )
        return {
            ...row,
            book: openPublication( url.slice( '#publications/'.length ), url, undefined, origin ),
        };
    if ( scope === 'news' )
        return {
            ...row,
            story: openNews( row.article.id, url, undefined, origin ).entry,
        };
    if ( scope === 'seminars' )
        return {
            ...row,
            seminar:
                session === undefined
                    ? openSeminars( 'archive', url ).entry
                    : archiveEntry( meetingProgram.group, session ),
        };
    return row;
}
