// The diameter of the model is one. At a fixed distance z from its
// center, the cut spans a chord of the circular face. The full meridian
// and every parallel section use the same height as a function of radius.
export const sectionSteps = 128;

const base = 0.039;
const rise = 0.363;
const bend = -0.125;
function profile( radiusSquared ) {
    return base + radiusSquared * ( rise + bend * radiusSquared );
}

// Relative to the circular face, the area of a cut is a cubic in the
// squared chord width q. Across the cut, r² = 1 - q(1 - u²). Integrating
// the three terms of the height from u = -1 to 1 gives weights 1, 3/4, 5/8.
const a = profile( 1 );
const b = ( -3 / 4 ) * ( rise + 2 * bend );
const c = ( 5 / 8 ) * bend;

// Integrate q, q² and q³ from the rim to d, where q = d(2 - d).
// The cut at d = 1 removes exactly half the volume by symmetry.
function removed( d ) {
    return (
        a * d ** 2 * ( 1 - d / 3 ) +
        b * d ** 3 * ( 4 / 3 - d + d ** 2 / 5 ) +
        c * d ** 4 * ( 2 - ( 12 * d ) / 5 + d ** 2 - d ** 3 / 7 )
    );
}
const total = 2 * removed( 1 );

export function vesicleCut( depth ) {
    const d = depth / 100;
    const q = d * ( 2 - d );
    return {
        width: Math.sqrt( q ),
        area: 2 * q * ( a + q * ( b + q * c ) ),
        remaining: 1 - removed( d ) / total,
    };
}

// Position runs from the left edge of the opening to the right edge.
// Use the surface equation at the marked point, even between mesh vertices.
export function vesicleGauge( { width, z }, position ) {
    const u = ( position - 50 ) / 50;
    const x = ( width * u ) / 2;
    const height = 2 * width * Math.sqrt( 1 - u * u ) * profile( 4 * ( x * x + z * z ) );
    return { x, height };
}

export function vesicleSection( depth ) {
    const offset = 1 - depth / 100;
    const { width } = vesicleCut( depth );
    const points = Array.from( { length: sectionSteps }, ( _, i ) => {
        const t = ( 2 * Math.PI * i ) / sectionSteps;
        const x = width * Math.sin( t );
        const y = -width * Math.cos( t ) * profile( x * x + offset * offset );
        return [ x / 2, y ];
    } );
    return { points, z: offset / 2, width, height: -2 * points[ 0 ][ 1 ] };
}
