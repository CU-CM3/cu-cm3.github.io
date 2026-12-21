// The diameter of the model is one. At a fixed distance z from its
// center, the cut spans a chord of the circular face. The full meridian
// and every parallel section use the same height as a function of radius.
export const sectionSteps = 128;

function profile( radiusSquared ) {
    return 0.039 + radiusSquared * ( 0.363 - 0.125 * radiusSquared );
}

export function vesicleSection( depth ) {
    const offset = 1 - depth / 100;
    const width = Math.sqrt( 1 - offset * offset );
    const points = Array.from( { length: sectionSteps }, ( _, i ) => {
        const t = ( 2 * Math.PI * i ) / sectionSteps;
        const x = width * Math.sin( t );
        const y = -width * Math.cos( t ) * profile( x * x + offset * offset );
        return [ x / 2, y ];
    } );
    return { points, z: offset / 2, width, height: -2 * points[ 0 ][ 1 ] };
}
