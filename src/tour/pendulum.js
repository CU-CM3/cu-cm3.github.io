// Each 46 cm rod spans 0.635 units in the room.
export const arm = 0.635;
export const lengthCm = 46;
const gravity = 9.81 / ( lengthCm / 100 );
export const release = [ -1.09, 0.91, 0, 0 ];
export const offsetDegrees = 5;
const comparisonRelease = release.slice();
comparisonRelease[ 1 ] += ( offsetDegrees * Math.PI ) / 180;
export const stepTime = 1 / 240;
export const stepTicks = 0.125 / stepTime;
export const historyTicks = 12 / stepTime;
export const trailTicks = 3 / stepTime;

// Total energy in units of mgl, for two equal masses and equal rods.
function energy( [ a, b, u, v ] ) {
    const kinetic = ( u * u + ( v * v ) / 2 + u * v * Math.cos( a - b ) ) / gravity;
    return kinetic - 2 * Math.cos( a ) - Math.cos( b );
}

// Check each run against its release. Allow for the small accumulated
// integration error after a day of continuous playback.
export function validCheckpoint( pair ) {
    return [ release, comparisonRelease ].every(
        ( start, i ) =>
            pair[ i ].every( ( value, j ) => Math.abs( value ) < ( j < 2 ? Math.PI : 14 ) ) &&
            Math.abs( energy( pair[ i ] ) - energy( start ) ) < 0.04,
    );
}

export function trackReading( track, comparing ) {
    const { tick, first } = track;
    const sample = track.at();
    const { state, gap } = sample;
    const angles = state.slice( 0, 2 ).map( ( angle ) => Math.round( ( angle * 180 ) / Math.PI ) );
    return { tick, first, comparing, gap, angles, sample, checkpoint: track.checkpoint() };
}

// Both angles are absolute, measured from the downward vertical.
// Solve the coupled equations for two equal point masses on light rods.
function rates( [ a, b, u, v ] ) {
    const c = Math.cos( a - b );
    const s = Math.sin( a - b );
    const first = -2 * gravity * Math.sin( a ) - s * v * v;
    const second = -gravity * Math.sin( b ) + s * u * u;
    const det = 2 - c * c;
    return [ u, v, ( first - c * second ) / det, ( 2 * second - c * first ) / det ];
}

// Integrate at a fixed rate. The display may skip frames, but the motion
// and the curve drawn on the board always use the same time steps.
export function advance( state, steps ) {
    const shift = ( rate, dt ) => state.map( ( value, i ) => value + dt * rate[ i ] );
    for ( let n = 0; n < steps; n++ ) {
        const a = rates( state );
        const b = rates( shift( a, stepTime / 2 ) );
        const c = rates( shift( b, stepTime / 2 ) );
        const d = rates( shift( c, stepTime ) );
        state = state.map(
            ( value, i ) => value + ( stepTime * ( a[ i ] + 2 * b[ i ] + 2 * c[ i ] + d[ i ] ) ) / 6,
        );
    }
    return state;
}

function point( state ) {
    const [ a, b ] = state;
    return {
        state,
        x: arm * ( Math.sin( a ) + Math.sin( b ) ),
        y: -arm * ( Math.cos( a ) + Math.cos( b ) ),
    };
}

// Both releases share one clock. Changing the comparison while the
// experiment runs only changes which samples we show.
function sample( state, other ) {
    const a = point( state );
    const b = point( other );
    const gap = Math.hypot( a.x - b.x, a.y - b.y ) * ( lengthCm / arm );
    return { ...a, other: b, gap };
}

function next( { state, other } ) {
    return sample( advance( state, 1 ), advance( other.state, 1 ) );
}

// Retain the slider's full range plus three seconds of history for the
// chalkboard at its left edge. Replay reads the original samples, so a
// backward step never has to invert the numerical integration.
export function pendulumTrack() {
    const span = trailTicks;
    const preview = [ sample( release, comparisonRelease ) ];
    while ( preview.length <= span ) preview.push( next( preview.at( -1 ) ) );

    const capacity = historyTicks + span + 1;
    let samples, tick, latest;
    const at = ( i = tick ) => samples[ i % capacity ];
    // Keep the slider endpoints on whole steps, even during playback.
    const first = () => Math.max( 0, Math.ceil( ( latest - historyTicks ) / stepTicks ) * stepTicks );
    function seek( target ) {
        tick = Math.max( first(), target );
        while ( latest < tick ) {
            const frame = next( at( latest ) );
            latest++;
            samples[ latest % capacity ] = frame;
        }
    }
    function reset() {
        tick = 0;
        latest = span;
        samples = preview.slice();
    }
    reset();
    return {
        at,
        seek,
        reset,
        // One pair of initial conditions suffices to restore the whole
        // visible interval after following a link out of the tour.
        checkpoint() {
            if ( first() <= span ) return;
            const { state, other } = at( first() - span );
            return [ state, other.state ];
        },
        restore( { tick: position, first: start, checkpoint } ) {
            if ( !start && !first() ) return seek( position );
            reset();
            if ( checkpoint ) {
                latest = start - span;
                samples[ latest % capacity ] = sample( ...checkpoint );
            }
            if ( start ) seek( start + historyTicks );
            seek( position );
        },
        get tick() {
            return tick;
        },
        get first() {
            return first();
        },
        get start() {
            return Math.max( 0, tick - span );
        },
        get end() {
            return Math.max( tick, span );
        },
        advance( steps ) {
            seek( tick + steps );
        },
    };
}
