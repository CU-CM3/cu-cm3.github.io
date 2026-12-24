import { publications } from '../../data/publications.js';
import { publicationId } from '../../js/bibliography.js';
import { seminarLink, sessionId } from '../../js/seminar-schedule.js';
import { defaultCellCount } from '../../js/sphere-mesh.js';
import { archiveEntry, openNews } from './archives.js';
import { pathBetween } from './cells.js';
import { grid, times } from './coarsening.js';
import { endSite, initialDiffusion, lastStep, maxReach } from './diffusion.js';
import { guidedStep } from './guides.js';
import { initialGyroid } from './gyroid.js';
import { portraits } from './people.js';
import { publicationIndex } from './publications.js';
import { presentations, roomExhibits, rooms } from './rooms.js';
import { latestSeminar, meetingProgram, openSeminars } from './seminars.js';
import { cornerAt, corners } from './view.js';
import { historyTicks, stepTime, stepTicks, trailTicks, validCheckpoint } from './pendulum.js';

// Share the public record on display. Keep search terms, saved lists,
// return links and playback history in the original tab.
export function tourLink( position, profile ) {
    const { exhibit, item, cellPath, story, seminar, pendulum, page, slide } = position;
    const room = rooms[ position.room ];
    const params = new URLSearchParams( { tour: room.id } );
    if ( exhibit === null ) {
        const side = cornerAt( position.yaw ).name;
        if ( side !== 'room' ) params.set( 'side', side );
    } else {
        params.set( 'exhibit', exhibit + 1 );
        const entry = roomExhibits( room, position.topic )[ exhibit ];
        if ( entry.artwork && item ) params.set( 'frame', item );
        else if ( entry.presentation ) {
            const { topic, figures } = entry.presentation;
            params.set( 'topic', topic );
            params.set( 'figure', figures[ slide ].id );
        } else if ( entry.slideshow && slide ) params.set( 'slide', slide + 1 );
        else if ( item > 0 && ( entry.photos || entry.people ) ) params.set( 'item', item + 1 );

        if ( room.id === 'home' && exhibit === 1 ) {
            params.set( 'cell', item + 1 );
            if ( position.connected ) params.set( 'join', 1 );
            if ( cellPath ) {
                params.set( 'from', cellPath[ 0 ] + 1 );
                if ( cellPath.length > 1 ) params.set( 'to', cellPath.at( -1 ) + 1 );
                if ( position.byLength ) params.set( 'metric', 'length' );
            }
        } else if ( room.id === 'home' && exhibit === 4 && position.sample ) {
            const { stage, depth, gold } = position.sample;
            params.set( 'stage', stage + 1 );
            params.set( 'depth', depth );
            if ( gold ) params.set( 'phase', 'gold' );
        } else if ( room.id === 'research' && exhibit === 1 ) {
            params.set( 'angle', position.degrees );
            params.set( 'position', position.probe );
        } else if ( room.id === 'research' && exhibit === 2 ) {
            if ( item === 'rods' || item === 'graphs' ) params.set( 'view', item );
            if ( pendulum?.comparing ) params.set( 'compare', 1 );
            if ( pendulum?.tick ) params.set( 'tick', pendulum.tick );
            if ( pendulum?.first ) {
                params.set( 'first', pendulum.first );
                if ( pendulum.checkpoint ) params.set( 'state', pendulum.checkpoint.flat().join( ',' ) );
            }
        } else if ( room.id === 'research' && exhibit === 4 ) {
            params.set( 'depth', position.cutDepth );
            if ( position.across != null && position.across !== 50 )
                params.set( 'across', position.across );
        } else if ( room.id === 'people' && exhibit === 0 ) {
            if ( profile.visit ) params.set( 'visitor', profile.person.name );
            else params.set( 'person', profile.person.id );
        } else if ( room.id === 'publications' && exhibit < 2 && page != null ) {
            params.set( 'paper', publicationId( publications[ page ] ) );
            if ( exhibit === 0 && item === 'cards' ) params.set( 'view', 'cards' );
        } else if ( room.id === 'news' && exhibit === 0 ) {
            params.set( 'story', story.item.id );
            if ( story.photo ) params.set( 'photo', story.photo + 1 );
        } else if ( room.id === 'news' && exhibit === 4 && position.gyroid ) {
            params.set( 'model', 'gyroid' );
            params.set( 'height', position.gyroid.height );
            params.set( 'turn', position.gyroid.turn );
        } else if ( room.id === 'seminars' && exhibit === 2 ) {
            if ( item === 'clock' ) params.set( 'clock', 1 );
            params.set( 'session', sessionId( seminar.item ) );
        } else if ( room.id === 'seminars' && exhibit === 3 && position.diffusion ) {
            const { step, reach, site } = position.diffusion;
            params.set( 'model', 'diffusion' );
            params.set( 'step', step );
            params.set( 'reach', reach );
            params.set( 'site', site );
        }
        const { guided } = position;
        if ( guided?.target.room === room.id && guided.target.number === exhibit + 1 ) {
            params.set( 'guide', guided.guide.id );
            params.set( 'stop', guided.index + 1 );
        }
    }
    return '#home?' + params;
}

function integer( params, key, min, max ) {
    const text = params.get( key );
    if ( !/^-?\d+$/.test( text ) ) return;
    const value = Number( text );
    if ( value >= min && value <= max ) return value;
}

// A checkpoint covers the three seconds of chalkboard trail before
// the slider's left edge. Bound the work even for an edited link.
function readPendulum( params ) {
    const comparing = params.get( 'compare' ) === '1';
    const reset = { comparing, first: 0, tick: 0 };
    const first = integer( params, 'first', 0, 86400 / stepTime ) ?? 0;
    const tick = integer( params, 'tick', first, first + historyTicks );
    if ( tick === undefined || first % stepTicks ) return reset;
    if ( first <= trailTicks ) return { comparing, first, tick };
    const values = params.get( 'state' )?.split( ',', 9 );
    if ( values?.length !== 8 || values.some( ( text ) => !text.trim() ) ) return reset;
    const checkpoint = [ values.slice( 0, 4 ).map( Number ), values.slice( 4 ).map( Number ) ];
    if ( !validCheckpoint( checkpoint ) ) return reset;
    return { comparing, first, tick, checkpoint };
}

function readSeminar( key ) {
    const index = meetingProgram.group.items.findIndex( ( item ) => sessionId( item ) === key );
    if ( index >= 0 ) return archiveEntry( meetingProgram.group, index );
    const day = latestSeminar.group.items.find( ( item ) => sessionId( item ) === key );
    if ( day ) return openSeminars( 'archive', seminarLink( day ) ).entry;
}

// Resolve IDs against the local data. A missing record leaves the visitor
// at its exhibit with the usual controls and no stale index.
export function linkedVisit( hash ) {
    if ( !hash.startsWith( '#home?tour=' ) ) return;
    const params = new URLSearchParams( hash.slice( '#home?'.length ) );
    const room = rooms.findIndex( ( entry ) => entry.id === params.get( 'tour' ) );
    if ( room < 0 ) return;
    const id = rooms[ room ].id;
    const exhibits = roomExhibits( rooms[ room ] );
    const number = integer( params, 'exhibit', 1, exhibits.length );
    if ( !number ) {
        const side = corners.find( ( entry ) => entry.name === params.get( 'side' ) );
        return { room, exhibit: null, yaw: side?.pose.yaw };
    }
    const exhibit = number - 1;
    const entry = exhibits[ exhibit ];
    const visit = { room, exhibit };
    const guided = guidedStep( params.get( 'guide' ), integer( params, 'stop', 1, 99 ) - 1 );
    if ( guided?.target.room === id && guided.target.number === number ) visit.guided = guided;
    if ( entry.artwork && params.has( 'frame' ) ) {
        visit.item = integer( params, 'frame', 1, entry.artwork.count ) ?? 0;
        if ( entry.slideshow ) visit.slide = Number( visit.item === entry.artwork.count );
    } else if ( entry.presentation ) {
        const show =
            presentations.find( ( item ) => item.topic === params.get( 'topic' ) ) ?? entry.presentation;
        visit.topic = show.topic;
        visit.slide = Math.max(
            0,
            show.figures.findIndex( ( item ) => item.id === params.get( 'figure' ) ),
        );
    } else if ( entry.slideshow ) {
        visit.slide = ( integer( params, 'slide', 1, entry.photos?.length ?? 2 ) ?? 1 ) - 1;
    } else if ( entry.photos || entry.people ) {
        const count = ( entry.photos ?? entry.people ).length;
        visit.item = ( integer( params, 'item', 1, count ) ?? 1 ) - 1;
    }
    if ( id === 'home' && exhibit === 1 ) {
        const cell = integer( params, 'cell', 1, defaultCellCount );
        const from = integer( params, 'from', 1, defaultCellCount );
        const to = integer( params, 'to', 1, defaultCellCount );
        visit.connected = params.get( 'join' ) === '1';
        if ( cell ) visit.item = cell - 1;
        if ( from ) {
            visit.byLength = params.get( 'metric' ) === 'length';
            visit.cellPath = pathBetween( from - 1, ( to ?? from ) - 1, visit.byLength );
            if ( !visit.cellPath.includes( visit.item ) ) visit.item = visit.cellPath.at( -1 );
        }
    } else if ( id === 'home' && exhibit === 4 ) {
        const stage = integer( params, 'stage', 1, times.length );
        if ( stage ) {
            visit.item = 'sample';
            visit.sample = {
                stage: stage - 1,
                depth: integer( params, 'depth', 0, grid - 1 ) ?? 0,
                gold: params.get( 'phase' ) === 'gold',
            };
        }
    } else if ( id === 'research' && exhibit === 1 ) {
        visit.degrees = integer( params, 'angle', -90, 90 );
        visit.probe = integer( params, 'position', 0, 100 );
    } else if ( id === 'research' && exhibit === 2 ) {
        visit.pendulum = readPendulum( params );
        const view = params.get( 'view' );
        if ( view === 'rods' || view === 'graphs' ) visit.item = view;
    } else if ( id === 'research' && exhibit === 4 ) {
        visit.cutDepth = integer( params, 'depth', 0, 100 );
        visit.across = integer( params, 'across', 0, 100 );
    } else if ( id === 'people' && exhibit === 0 ) {
        const person = params.get( 'person' );
        const visitor = params.get( 'visitor' );
        visit.portrait = portraits.find( ( entry ) =>
            entry.visit ? entry.person.name === visitor : entry.person.id === person,
        )?.index;
    } else if ( id === 'publications' && exhibit < 2 ) {
        visit.page = publicationIndex( params.get( 'paper' ) );
        if ( exhibit === 0 && params.get( 'view' ) === 'cards' ) visit.item = 'cards';
    } else if ( id === 'news' && exhibit === 0 ) {
        const { entry } = openNews( params.get( 'story' ) );
        if ( entry ) {
            const photo = integer( params, 'photo', 1, entry.item.images.length );
            visit.story = { ...entry, photo: ( photo ?? 1 ) - 1 };
        }
    } else if ( id === 'news' && exhibit === 4 && params.get( 'model' ) === 'gyroid' ) {
        const height = params.get( 'height' );
        visit.item = 'gyroid';
        visit.gyroid = {
            height:
                /^\d{1,3}(?:\.5)?$/.test( height ) && Number( height ) <= 100
                    ? Number( height )
                    : initialGyroid.height,
            turn: integer( params, 'turn', 0, 360 ) ?? initialGyroid.turn,
        };
    } else if ( id === 'seminars' && exhibit === 2 ) {
        visit.seminar = readSeminar( params.get( 'session' ) );
        if ( params.get( 'clock' ) === '1' ) visit.item = 'clock';
    } else if ( id === 'seminars' && exhibit === 3 && params.get( 'model' ) === 'diffusion' ) {
        visit.item = 'diffusion';
        visit.diffusion = {
            step: integer( params, 'step', 0, lastStep ) ?? initialDiffusion.step,
            reach: integer( params, 'reach', 1, maxReach ) ?? initialDiffusion.reach,
            site: integer( params, 'site', -endSite, endSite ) ?? initialDiffusion.site,
        };
    }
    return visit;
}
