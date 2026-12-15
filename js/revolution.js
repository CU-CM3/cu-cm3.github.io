import { defaultCellCount, goldenAngle } from './sphere-mesh.js';

const tau = 2 * Math.PI;
const major = 2 / 3;
const minor = 1 / 3;
const equator = 0.64;

function circle( count, offset = 0 ) {
    return Array.from( { length: count }, ( _, i ) => {
        const angle = ( tau * ( i + offset ) ) / count;
        return [ Math.cos( angle ), Math.sin( angle ) ];
    } );
}

function blend( a, b, t ) {
    return a.map( ( v, i ) => v + t * ( b[ i ] - v ) );
}

// Each profile runs from the bottom pole to the top pole. Split long straight
// segments into shorter ones so that each patch has few candidate generators.
function profileOf( shape ) {
    if ( shape === 'ellipsoid' ) {
        return Array.from( { length: 41 }, ( _, i ) => {
            const angle = ( Math.PI * i ) / 40;
            return [ i === 40 ? 0 : equator * Math.sin( angle ), -Math.cos( angle ) ];
        } );
    }
    const corners =
        shape === 'cylinder'
            ? [
                  [ 0, -0.72 ],
                  [ 0.68, -0.72 ],
                  [ 0.68, 0.72 ],
                  [ 0, 0.72 ],
              ]
            : [
                  [ 0, -0.66 ],
                  [ 0.745, -0.66 ],
                  [ 0, 0.66 ],
              ];
    const profile = [ corners[ 0 ] ];
    for ( let i = 1; i < corners.length; i++ ) {
        const a = corners[ i - 1 ],
            b = corners[ i ];
        const steps = Math.ceil( Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) / 0.08 );
        for ( let j = 1; j <= steps; j++ ) profile.push( blend( a, b, j / steps ) );
    }
    return profile;
}

function smoothNormal( shape ) {
    if ( shape === 'torus' ) {
        return ( [ x, y, z ] ) => {
            const factor = ( 1 - major / Math.hypot( x, y ) ) / minor;
            return [ x * factor, y * factor, z / minor ];
        };
    }
    if ( shape === 'ellipsoid' ) {
        return ( [ x, y, z ] ) => {
            const w = z * equator ** 2;
            const length = Math.hypot( x, y, w );
            return [ x / length, y / length, w / length ];
        };
    }
    // Keep the rims sharp where the side meets a flat end.
    return ( [ x, y ], { normal } ) => {
        const radius = Math.hypot( x, y );
        if ( !radius || Math.abs( normal[ 2 ] ) === 1 ) return normal;
        const factor = Math.hypot( normal[ 0 ], normal[ 1 ] ) / radius;
        return [ x * factor, y * factor, normal[ 2 ] ];
    };
}

// Revolve the profile around the z axis. Each pair of successive meridians
// bounds a strip of planar trapezoids, with triangles at the poles.
function revolve( shape, profile, around ) {
    const closed = shape === 'torus';
    const directions = circle( around );
    const scale = Math.cos( Math.PI / around );
    const rings = directions.map( ( [ x, y ] ) => profile.map( ( [ r, z ] ) => [ x * r, y * r, z ] ) );
    const across = profile.length - ( closed ? 0 : 1 );
    const strips = Array.from( { length: across }, ( _, j ) => {
        const [ r, z ] = profile[ j ];
        const [ next, top ] = profile[ ( j + 1 ) % profile.length ];
        const vertical = top - z;
        const radial = scale * ( next - r );
        const length = Math.hypot( vertical, radial );
        return { nr: vertical / length, nz: -radial / length, area: ( r + next ) * length };
    } );
    const sections = circle( around, 0.5 ).map( ( [ x, y ], i ) => {
        const next = ( i + 1 ) % around;
        const a = rings[ i ];
        const b = rings[ next ];
        const faces = strips.map( ( { nr, nz }, j ) => {
            const k = ( j + 1 ) % profile.length;
            const corners = [ a[ j ], b[ j ], b[ k ], a[ k ] ];
            if ( !profile[ j ][ 0 ] ) corners.shift();
            if ( !profile[ k ][ 0 ] ) corners.pop();
            return { normal: [ nr * x, nr * y, nz ], corners };
        } );
        const [ ax, ay ] = directions[ i ];
        const [ bx, by ] = directions[ next ];
        // A viewing ray can intersect several parts of a torus. Close each
        // convex sector with two radial cuts for the depth test.
        const planes = closed && [
            { normal: [ ay, -ax, 0 ], offset: 0 },
            { normal: [ -by, bx, 0 ], offset: 0 },
            ...faces,
        ];
        return { faces, planes };
    } );
    sections.forEach( ( section, i ) => {
        section.faces.forEach( ( face, j ) => {
            const adjacent = [];
            if ( j || closed ) adjacent.push( section.faces[ ( j + across - 1 ) % across ].normal );
            adjacent.push( sections[ ( i + 1 ) % around ].faces[ j ].normal );
            if ( j < across - 1 || closed ) adjacent.push( section.faces[ ( j + 1 ) % across ].normal );
            adjacent.push( sections[ ( i + around - 1 ) % around ].faces[ j ].normal );
            face.adjacent = adjacent;
        } );
    } );
    const sites = [];
    const siteFaces = [];
    function add( u, v ) {
        const i = Math.floor( u ),
            j = Math.floor( v );
        const k = ( j + 1 ) % profile.length;
        const a = rings[ i ],
            b = rings[ ( i + 1 ) % around ];
        sites.push( blend( blend( a[ j ], b[ j ], u - i ), blend( a[ k ], b[ k ], u - i ), v - j ) );
        siteFaces.push( sections[ i ].faces[ j ] );
    }
    const surface = {
        sites,
        siteFaces,
        sectors: closed ? sections : null,
        faces: sections.flatMap( ( section ) => section.faces ),
        normalAt: smoothNormal( shape ),
    };
    return { surface, strips, add };
}

// Split the surface into equal areas along the axis and use the golden angle
// between sites. The radius varies linearly over each strip, so integrate it
// to place sites uniformly even on a cone or a flat disk.
export function roundSolid( shape, count, around = 96 ) {
    const profile = profileOf( shape );
    const { surface, strips, add } = revolve( shape, profile, around );
    if ( shape === 'cone' ) {
        coneSites( count, around, profile, add );
        return surface;
    }
    const area = strips.reduce( ( sum, strip ) => sum + strip.area, 0 );
    let j = 0,
        base = 0;
    for ( let i = 0; i < count; i++ ) {
        const target = ( area * ( i + 0.5 ) ) / count;
        while ( target >= base + strips[ j ].area ) base += strips[ j++ ].area;
        const fraction = ( target - base ) / strips[ j ].area;
        const a = profile[ j ][ 0 ],
            b = profile[ j + 1 ][ 0 ];
        const radius = Math.sqrt( a * a + fraction * ( b * b - a * a ) );
        const t = ( fraction * ( a + b ) ) / ( radius + a );
        add( around * ( ( 0.19 + ( i * goldenAngle ) / tau ) % 1 ), j + t );
    }
    return surface;
}

// Allocate sites in proportion to the length of each ring. Give the spare
// sites to the largest fractional remainders so the total is exact.
function ringCounts( count, weights ) {
    const sum = weights.reduce( ( a, b ) => a + b );
    const quotas = weights.map( ( weight ) => ( count * weight ) / sum );
    const counts = quotas.map( Math.floor );
    const spare = count - counts.reduce( ( a, b ) => a + b );
    const order = quotas
        .map( ( _, i ) => i )
        .sort( ( a, b ) => quotas[ b ] - counts[ b ] - ( quotas[ a ] - counts[ a ] ) );
    for ( let i = 0; i < spare; i++ ) counts[ order[ i ] ]++;
    return counts;
}

// A ring along the sharp rim separates generators on the base and the side.
// Without it, a single cell can own two disconnected patches across the rim.
function coneSites( count, around, profile, add ) {
    const rim = profile.findIndex( ( p, i ) => p[ 0 ] > profile[ i + 1 ]?.[ 0 ] );
    const [ radius, bottom ] = profile[ rim ];
    const length = Math.hypot( profile.at( -1 )[ 1 ] - bottom, radius );
    const spacing = Math.sqrt( ( Math.sqrt( 3 ) * Math.PI * radius * ( radius + length ) ) / ( 2 * count ) );
    // Allow extra space between the innermost disk rows and the rim.
    const inset = 0.15;
    const baseRows = Math.round( radius / spacing - inset );
    const sideRows = Math.floor( length / spacing );
    const weights = Array.from( { length: baseRows + sideRows - 1 }, ( _, i ) =>
        i < baseRows ? ( i + 1 ) / baseRows : ( baseRows + sideRows - i - 1 ) / sideRows,
    );
    weights[ baseRows - 1 ] *= 1 + inset;
    const counts = [ 1, ...ringCounts( count - 2, weights ), 1 ];
    // Surround the tip with at least three sites.
    if ( counts.at( -2 ) < 3 ) {
        counts[ counts.length - 3 ]--;
        counts[ counts.length - 2 ]++;
    }
    let n = 0;
    counts.forEach( ( total, row ) => {
        for ( let column = 0; column < total; column++, n++ ) {
            const u =
                ( around * ( column + 0.24 + 0.5 * ( row % 2 ) + 0.08 * Math.sin( 2.4 * n ) ) ) / total;
            const t =
                row === 0
                    ? 0.07
                    : row === counts.length - 1
                      ? row - 0.07
                      : row + 0.05 * Math.sin( 1.7 * n );
            const v =
                t < baseRows
                    ? ( rim * ( row > 0 && row < baseRows ? t - inset : t ) ) / baseRows
                    : rim + ( ( profile.length - 1 - rim ) * ( t - baseRows ) ) / sideRows;
            add( u, v );
        }
    } );
}

export function torus( count = defaultCellCount, around = 96, across = 40 ) {
    const profile = circle( across ).map( ( [ r, z ] ) => [ major + minor * r, minor * z ] );
    const { surface, add } = revolve( 'torus', profile, around );
    const rows = Math.max( 3, Math.round( Math.sqrt( count / 2 ) ) );
    const counts = ringCounts(
        count,
        circle( rows ).map( ( [ r ] ) => 1 + r / 2 ),
    );
    counts.forEach( ( total, row ) => {
        for ( let column = 0; column < total; column++ ) {
            const n = surface.sites.length;
            // Stagger neighboring rows and break four-way ties deterministically.
            const u =
                ( around * ( column + 0.25 + 0.5 * ( row % 2 ) + 0.12 * Math.sin( 2.4 * n ) ) ) / total;
            const v =
                ( ( across * ( row + 0.13 * Math.cos( 1.7 * n ) + counts.length ) ) / counts.length ) %
                across;
            add( u, v );
        }
    } );
    return surface;
}
