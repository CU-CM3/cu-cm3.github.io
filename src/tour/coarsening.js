// A small periodic Cahn–Hilliard teaching model. The original study images
// stay separate. Reproduce the scalar fields with node scripts/coarsening.mjs.
export const grid = 32;
export const times = [ 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512 ];
export const gradientCost = 0.64;
export const fieldScale = 112;
export const initialSample = { stage: 4, depth: 0, gold: false };
const plane = grid * grid;
const volume = plane * grid;
export const fieldValue = ( code ) => ( code - 127.5 ) / fieldScale;
export const cutLayer = ( depth ) => ( grid - depth ) % grid;

// The front of the displayed block is z = 1. Its first section repeats
// z = 0. Each step removes one layer, leaving at least one layer visible.
export function sampleSection( field, depth ) {
    const start = cutLayer( depth ) * plane;
    return field.subarray( start, start + plane );
}

// Measure the decoded field, including the wrap from the last site to the
// first. Count each edge once in the gradient term of the free energy.
function measure( field, time ) {
    let energy = 0;
    let blue = 0;
    for ( let i = 0; i < volume; i++ ) {
        const code = field[ i ];
        const value = fieldValue( code );
        if ( code > 127 ) blue++;
        const dx = field[ ( i + 1 ) % grid ? i + 1 : i + 1 - grid ] - code;
        const dy = field[ i % plane < plane - grid ? i + grid : i + grid - plane ] - code;
        const dz = field[ ( i + plane ) % volume ] - code;
        energy +=
            ( value * value - 1 ) ** 2 / 4 +
            ( ( gradientCost / 2 ) * ( dx * dx + dy * dy + dz * dz ) ) / fieldScale ** 2;
    }
    return { time, field, blue, energy: energy / volume };
}

export function readSample( bytes ) {
    if ( bytes.length !== volume * times.length ) throw new Error( 'Incomplete coarsening sample' );
    // Give each stage its own buffer. Posting one view to the renderer
    // should copy just that stage, never the full simulation.
    return times.map( ( time, index ) =>
        measure( bytes.slice( index * volume, ( index + 1 ) * volume ), time ),
    );
}

export function countBlue( section ) {
    let count = 0;
    for ( const code of section ) if ( code > 127 ) count++;
    return count;
}

export function phasePercent( blue, gold ) {
    return ( ( 100 * ( gold ? grid ** 2 - blue : blue ) ) / grid ** 2 ).toFixed( 1 );
}

// Inside a cell the zero contour can bend between two edge crossings.
// Solve for it at the midpoint in the longer direction. Subdivide only
// where the chord would miss the interface by more than 1/128 of a cell.
function tile( points, x, y, a, b, c, d ) {
    const round = ( value ) => Math.round( 1000 * value ) / 1000;
    const coordinates = [];
    function edge( u, v, w, h, level ) {
        if ( u !== w && v !== h && level < 4 ) {
            const tx = ( u + w ) / 2 - x;
            const ty = ( v + h ) / 2 - y;
            const left = a + ( d - a ) * ty;
            const right = b + ( c - b ) * ty;
            const bottom = a + ( b - a ) * tx;
            const top = d + ( c - d ) * tx;
            const horizontal = Math.abs( w - u ) >= Math.abs( h - v );
            const mx = horizontal ? tx : left / ( left - right );
            const my = horizontal ? bottom / ( bottom - top ) : ty;
            if ( Math.abs( mx - tx ) + Math.abs( my - ty ) > 1 / 128 ) {
                edge( u, v, x + mx, y + my, level + 1 );
                edge( x + mx, y + my, w, h, level + 1 );
                return;
            }
        }
        coordinates.push( round( u ) + ',' + round( v ) );
    }
    for ( let i = 0; i < points.length; i++ )
        edge( ...points[ i ], ...points[ ( i + 1 ) % points.length ], 0 );
    return 'M' + coordinates.join( ' ' ) + 'Z';
}

// The volume texture interpolates between neighboring lattice sites. Put
// the zeroes at those same positions in the flat view, even without WebGL.
// Combine all polygons in one path so tile edges never leave white seams.
export function sectionPath( section ) {
    let path = '';
    const fraction = ( a, b ) => a / ( a - b );
    for ( let y = 0; y < grid; y++ ) {
        const row = y * grid;
        const next = ( row + grid ) % plane;
        let start = null;
        for ( let x = 0; x < grid; x++ ) {
            const u = x + 1;
            const v = y + 1;
            const a = section[ row + x ] - 127.5;
            const b = section[ row + ( u % grid ) ] - 127.5;
            const c = section[ next + ( u % grid ) ] - 127.5;
            const d = section[ next + x ] - 127.5;
            const mask = Number( a > 0 ) + 2 * ( b > 0 ) + 4 * ( c > 0 ) + 8 * ( d > 0 );
            if ( mask === 15 ) {
                start ??= x;
                if ( u === grid ) path += `M${start} ${y}H${u}V${v}H${start}Z`;
                continue;
            }
            if ( start !== null ) {
                path += `M${start} ${y}H${x}V${v}H${start}Z`;
                start = null;
            }
            if ( !mask ) continue;
            const points = [];
            if ( a > 0 ) points.push( [ x, y ] );
            if ( a * b < 0 ) points.push( [ x + fraction( a, b ), y ] );
            if ( b > 0 ) points.push( [ u, y ] );
            if ( b * c < 0 ) points.push( [ u, y + fraction( b, c ) ] );
            if ( c > 0 ) points.push( [ u, v ] );
            if ( c * d < 0 ) points.push( [ x + fraction( d, c ), v ] );
            if ( d > 0 ) points.push( [ x, v ] );
            if ( d * a < 0 ) points.push( [ x, y + fraction( a, d ) ] );
            // Opposite positive corners meet only when the bilinear
            // interpolant is positive at its saddle.
            if ( ( mask === 5 && a * c <= b * d ) || ( mask === 10 && a * c >= b * d ) ) {
                if ( mask === 5 ) points.unshift( points.pop() );
                path += tile( points.splice( 0, 3 ), x, y, a, b, c, d );
            }
            path += tile( points, x, y, a, b, c, d );
        }
    }
    return path;
}
