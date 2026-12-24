// One period in each direction. Coordinates are fractions of the cube
// edge, with y up and z toward the front. This is the t = 0 level surface
// of Kaufmann, Khlebnikov and Kaufmann, Eq. (1), p. 4.
// https://www.math.purdue.edu/~ebkaufma/GP7.pdf#page=4
const tau = 2 * Math.PI;
export const initialGyroid = { height: 100, turn: 30 };

export function gyroidValue( x, y, z ) {
    return (
        Math.sin( tau * x ) * Math.cos( tau * y ) +
        Math.sin( tau * y ) * Math.cos( tau * z ) +
        Math.sin( tau * z ) * Math.cos( tau * x )
    );
}

// At a fixed height the equation reduces to A cos(u) + B sin(u) = C.
// Sweep x or z so that |C| <= hypot(A, B) along the whole sweep. The
// positive channel lies between the two roots, across a seam if necessary.
export function gyroidSection( height, count = 256 ) {
    const y = ( tau * ( height % 100 ) ) / 100;
    const cy = Math.cos( y ),
        sy = Math.sin( y );
    const alongX = Math.abs( sy ) > Math.abs( cy );
    const low = [],
        high = [];
    let center = 0.5,
        length = 0;
    for ( let i = 0; i <= count; i++ ) {
        const t = ( tau * ( i % count ) ) / count;
        const a = alongX ? sy : Math.sin( t );
        const b = alongX ? Math.cos( t ) : cy;
        const c = alongX ? -cy * Math.sin( t ) : -sy * Math.cos( t );
        const angle = Math.atan2( b, a ) / tau;
        // Unwrap the angles before measuring the length of each curve.
        center = angle + Math.round( center - angle );
        const half = Math.acos( Math.max( -1, Math.min( 1, c / Math.hypot( a, b ) ) ) ) / tau;
        low.push( center - half );
        high.push( center + half );
        if ( i )
            length +=
                Math.hypot( 1 / count, low[ i ] - low[ i - 1 ] ) +
                Math.hypot( 1 / count, high[ i ] - high[ i - 1 ] );
    }
    return { alongX, low, high, length };
}

export function channelPath( { low, high } ) {
    const n = low.length - 1;
    const point = ( value, i ) => i / n + ',' + Number( value.toFixed( 5 ) );
    return 'M' + low.map( point ).join( ' ' ) + ' ' + high.map( point ).reverse().join( ' ' ) + 'Z';
}
