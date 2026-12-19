// The sculpture, the section in the guide and the sketchbook depict the
// same example. Equal amplitudes make both diagonals exactly level.
export const halfWidth = 1.1;
const frequency = 2.6;
export const elevationAt = ( x, z ) => ( Math.cos( frequency * x ) - Math.cos( frequency * z ) ) / 2;
export const slopeAt = ( x ) => ( -frequency / 2 ) * Math.sin( frequency * x );

// Turn from +x toward -z so the section faces the visitor in the opening
// view. Both endpoints lie on the boundary of the square sheet.
export function sectionAxis( degrees ) {
    if ( degrees === 0 ) return [ 1, 0 ];
    if ( degrees === 45 ) return [ Math.SQRT1_2, -Math.SQRT1_2 ];
    if ( degrees === 90 ) return [ 0, -1 ];
    const radians = ( degrees * Math.PI ) / 180;
    return [ Math.cos( radians ), -Math.sin( radians ) ];
}

export function sectionProfile( degrees ) {
    const [ dx, dz ] = sectionAxis( degrees );
    const end = halfWidth / Math.max( dx, -dz );
    return Array.from( { length: 65 }, ( _, i ) => {
        const distance = ( end * ( i - 32 ) ) / 32;
        return [ distance, elevationAt( distance * dx, distance * dz ) ];
    } );
}

// For a given z, solve elevationAt( x, z ) = -level on the first branch.
// Swapping the coordinates gives the matching positive contour.
export function contourAt( z, level ) {
    const value = Math.cos( frequency * z ) - 2 * level;
    return value < -1 ? null : Math.acos( value ) / frequency;
}
