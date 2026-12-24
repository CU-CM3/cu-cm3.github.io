// The sculpture, the section in the guide and the sketchbook depict the
// same example. Equal amplitudes make both diagonals exactly level.
export const halfWidth = 1.1;
export const initialProbe = 75;
const frequency = 2.6;
export const elevationAt = ( x, z ) => ( Math.cos( frequency * x ) - Math.cos( frequency * z ) ) / 2;
export const slopeAt = ( x ) => ( -frequency / 2 ) * Math.sin( frequency * x );

// A half-turn covers all lines through the saddle. The two diagonals are
// exactly level, including their endpoints on the boundary of the sheet.
export function sectionAxis( degrees ) {
    if ( degrees === 0 ) return [ 1, 0 ];
    if ( Math.abs( degrees ) === 45 ) return [ Math.SQRT1_2, -Math.sign( degrees ) * Math.SQRT1_2 ];
    if ( Math.abs( degrees ) === 90 ) return [ 0, -Math.sign( degrees ) ];
    const radians = ( degrees * Math.PI ) / 180;
    return [ Math.cos( radians ), -Math.sin( radians ) ];
}

function sectionLine( degrees ) {
    const [ dx, dz ] = sectionAxis( degrees );
    const end = halfWidth / Math.max( dx, Math.abs( dz ) );
    return ( probe ) => {
        const distance = ( end * ( probe - 50 ) ) / 50;
        const x = distance * dx;
        const z = distance * dz;
        return { distance, x, z, height: elevationAt( x, z ) };
    };
}

export function sectionPoint( degrees, probe ) {
    return sectionLine( degrees )( probe );
}

// A pick and the two sliders use the same whole degrees and percentages.
// At the saddle every line is a match. Keep the visitor's current angle.
export function sectionThrough( x, z ) {
    const side = x < 0 ? -1 : 1;
    const fraction = Math.max( Math.abs( x ), Math.abs( z ) ) / halfWidth;
    const probe = Math.round( 50 + side * 50 * fraction );
    if ( probe === 50 ) return { probe };
    const degrees = Math.round( ( Math.atan2( -side * z, side * x ) * 180 ) / Math.PI );
    return { degrees, probe };
}

export function sectionProfile( degrees ) {
    const point = sectionLine( degrees );
    return Array.from( { length: 65 }, ( _, i ) => {
        const { distance, height } = point( ( i * 100 ) / 64 );
        return [ distance, height ];
    } );
}

// For a given z, solve elevationAt( x, z ) = -level on the first branch.
// Swapping the coordinates gives the matching positive contour.
export function contourAt( z, level ) {
    const value = Math.cos( frequency * z ) - 2 * level;
    return value < -1 ? null : Math.acos( value ) / frequency;
}
