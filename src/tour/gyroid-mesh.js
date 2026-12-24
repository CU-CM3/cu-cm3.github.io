import { gyroidValue } from './gyroid.js';

const tau = 2 * Math.PI;

// Wavefront indices start at one. Keep the uncut unit cell in the same
// coordinate system as the section file, independent of the turntable.
export function gyroidObject() {
    const { points, normals, faces } = gyroidMesh();
    const lines = [ '# CM3 gyroid approximation, unit cube, y up', 'o Gyroid' ];
    for ( const [ name, values ] of [
        [ 'v', points ],
        [ 'vn', normals ],
    ] )
        for ( let i = 0; i < values.length; i += 3 )
            lines.push( name + ' ' + [ 0, 1, 2 ].map( ( j ) => values[ i + j ].toFixed( 8 ) ).join( ' ' ) );
    for ( let i = 0; i < faces.length; i += 3 )
        lines.push(
            'f ' +
                [ 0, 1, 2 ]
                    .map( ( j ) => {
                        const id = faces[ i + j ] + 1;
                        return id + '//' + id;
                    } )
                    .join( ' ' ),
        );
    return lines.join( '\n' ) + '\n';
}

function normal( x, y, z ) {
    const a = Math.cos( tau * x ) * Math.cos( tau * y ) - Math.sin( tau * x ) * Math.sin( tau * z );
    const b = Math.cos( tau * y ) * Math.cos( tau * z ) - Math.sin( tau * y ) * Math.sin( tau * x );
    const c = Math.cos( tau * z ) * Math.cos( tau * x ) - Math.sin( tau * z ) * Math.sin( tau * y );
    const length = Math.hypot( a, b, c );
    return [ a / length, b / length, c / length ];
}

// Split each grid cube along the same body diagonal. Adjacent tetrahedra
// share vertices, including when the surface passes through a grid point.
// This lets the 3D model and the downloadable mesh use the same faces.
export function gyroidMesh( count = 32 ) {
    const row = count + 1,
        plane = row * row;
    const field = new Float64Array( plane * row );
    const points = [],
        normals = [],
        faces = [];
    const nodes = new Map();
    for ( let k = 0; k < row; k++ )
        for ( let j = 0; j < row; j++ )
            for ( let i = 0; i < row; i++ ) {
                const value = gyroidValue( i / count, j / count, k / count );
                field[ k * plane + j * row + i ] = Math.abs( value ) < 1e-12 ? 0 : value;
            }

    function crossing( a, b ) {
        if ( !field[ a ] ) b = a;
        if ( !field[ b ] ) a = b;
        const key = Math.min( a, b ) * field.length + Math.max( a, b );
        if ( nodes.has( key ) ) return nodes.get( key );
        let x = a % row,
            y = Math.floor( a / row ) % row,
            z = Math.floor( a / plane );
        if ( a !== b ) {
            const dx = ( b % row ) - x;
            const dy = ( Math.floor( b / row ) % row ) - y;
            const dz = Math.floor( b / plane ) - z;
            // Refine the intersection on the equation before converting
            // to the 32-bit coordinates used by the renderer.
            let low = 0,
                high = 1,
                left = field[ a ],
                right = field[ b ],
                t;
            for ( let i = 0; i < 26; i++ ) {
                // A secant usually finds the root in two or three steps.
                // Bisect the remaining bracket at nearly tangent edges.
                t = i < 4 ? low + ( ( high - low ) * left ) / ( left - right ) : ( low + high ) / 2;
                const value = gyroidValue(
                    ( x + t * dx ) / count,
                    ( y + t * dy ) / count,
                    ( z + t * dz ) / count,
                );
                if ( Math.abs( value ) < 1e-8 ) break;
                if ( value > 0 === left > 0 ) {
                    low = t;
                    left = value;
                } else {
                    high = t;
                    right = value;
                }
            }
            x += t * dx;
            y += t * dy;
            z += t * dz;
        }
        const id = points.length / 3;
        points.push( x / count, y / count, z / count );
        normals.push( ...normal( x / count, y / count, z / count ) );
        nodes.set( key, id );
        return id;
    }

    // Wind every face toward the positive channel.
    function triangle( a, b, c ) {
        if ( a === b || a === c || b === c ) return;
        const p = 3 * a,
            q = 3 * b,
            r = 3 * c;
        const u = points[ q ] - points[ p ],
            v = points[ q + 1 ] - points[ p + 1 ],
            w = points[ q + 2 ] - points[ p + 2 ];
        const x = points[ r ] - points[ p ],
            y = points[ r + 1 ] - points[ p + 1 ],
            z = points[ r + 2 ] - points[ p + 2 ];
        const side =
            ( v * z - w * y ) * normals[ p ] +
            ( w * x - u * z ) * normals[ p + 1 ] +
            ( u * y - v * x ) * normals[ p + 2 ];
        if ( side > 0 ) faces.push( a, b, c );
        else faces.push( a, c, b );
    }

    function distanceSquared( a, b ) {
        const i = 3 * a,
            j = 3 * b;
        return (
            ( points[ i ] - points[ j ] ) ** 2 +
            ( points[ i + 1 ] - points[ j + 1 ] ) ** 2 +
            ( points[ i + 2 ] - points[ j + 2 ] ) ** 2
        );
    }

    const pos = [],
        neg = [];
    function tetrahedron( a, b, c, d ) {
        pos.length = neg.length = 0;
        for ( const i of [ a, b, c, d ] ) ( field[ i ] > 0 ? pos : neg ).push( i );
        if ( !pos.length || !neg.length ) return;
        if ( neg.length < 3 && neg.every( ( i ) => !field[ i ] ) ) return;
        const [ first, second ] = pos.length <= neg.length ? [ pos, neg ] : [ neg, pos ];
        const x = crossing( first[ 0 ], second[ 0 ] );
        const y = crossing( first[ 0 ], second[ 1 ] );
        if ( first.length === 1 ) triangle( x, y, crossing( first[ 0 ], second[ 2 ] ) );
        else {
            const z = crossing( first[ 1 ], second[ 0 ] );
            const w = crossing( first[ 1 ], second[ 1 ] );
            // Keep the shorter diagonal to limit the error on curved patches.
            if ( distanceSquared( x, w ) + 1e-14 < distanceSquared( y, z ) ) {
                triangle( x, y, w );
                triangle( x, z, w );
            } else {
                triangle( x, y, z );
                triangle( z, y, w );
            }
        }
    }

    const axes = [ 1, row, plane ];
    const offsets = [ 0, 1, row, row + 1, plane, plane + 1, plane + row, plane + row + 1 ];
    for ( let z = 0; z < count; z++ )
        for ( let y = 0; y < count; y++ )
            for ( let x = 0; x < count; x++ ) {
                const a = x + row * y + plane * z;
                if ( offsets.every( ( delta ) => field[ a + delta ] > 0 === field[ a ] > 0 ) ) continue;
                const d = a + 1 + row + plane;
                for ( const lead of axes )
                    for ( const tail of axes )
                        if ( lead !== tail ) tetrahedron( a, a + lead, d - tail, d );
            }
    return {
        points: Float32Array.from( points ),
        normals: Float32Array.from( normals ),
        faces: Uint32Array.from( faces ),
    };
}
