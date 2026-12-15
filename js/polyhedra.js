import { dot, generators } from './sphere-mesh.js';

const signs = [ -1, 1 ];
const phi = ( 1 + Math.sqrt( 5 ) ) / 2;

function ring( n, radius, z ) {
    return Array.from( { length: n }, ( _, i ) => {
        const angle = ( 2 * Math.PI * i ) / n + 0.18;
        return [ radius * Math.cos( angle ), radius * Math.sin( angle ), z ];
    } );
}

function verticesOf( shape ) {
    if ( shape === 'prism' ) return [ ...ring( 6, 0.74, -0.67 ), ...ring( 6, 0.74, 0.67 ) ];
    if ( shape === 'pyramid' ) return [ ...ring( 4, 0.83, -0.55 ), [ 0, 0, 0.9 ] ];
    const vertices = [];
    for ( const x of signs ) {
        if ( shape === 'octahedron' ) vertices.push( [ x, 0, 0 ], [ 0, x, 0 ], [ 0, 0, x ] );
        for ( const y of signs ) {
            if ( shape === 'icosahedron' || shape === 'dodecahedron' ) {
                const a = shape === 'icosahedron' ? x : x / phi;
                const b = y * phi;
                vertices.push( [ 0, a, b ], [ a, b, 0 ], [ b, 0, a ] );
            }
            if ( shape === 'tetrahedron' ) vertices.push( [ x, y, x * y ] );
            if ( shape === 'cube' || shape === 'dodecahedron' ) {
                for ( const z of signs ) vertices.push( [ x, y, z ] );
            }
        }
    }
    if ( !vertices.length ) throw new RangeError( 'Unknown mesh shape' );
    return vertices.map( unit );
}

function unit( v ) {
    const length = Math.hypot( ...v );
    return v.map( ( x ) => x / length );
}

const subtract = ( a, b ) => a.map( ( value, i ) => value - b[ i ] );
const cross = ( [ x, y, z ], [ a, b, c ] ) => [ y * c - z * b, z * a - x * c, x * b - y * a ];

// Three noncollinear vertices define a face if all the others are on the
// same side of their plane. Keep coplanar vertices together on one face.
function convexFaces( vertices ) {
    const faces = [];
    const tolerance = 1e-10;
    for ( let i = 0; i < vertices.length; i++ ) {
        const a = vertices[ i ];
        for ( let j = i + 1; j < vertices.length; j++ ) {
            const edge = subtract( vertices[ j ], a );
            for ( let k = j + 1; k < vertices.length; k++ ) {
                const n = cross( edge, subtract( vertices[ k ], a ) );
                if ( Math.hypot( ...n ) < tolerance ) continue;
                const normal = unit( dot( n, a ) < 0 ? n.map( ( x ) => -x ) : n );
                const offset = dot( normal, a );
                if ( vertices.some( ( v ) => dot( normal, v ) > offset + tolerance ) ) continue;
                const corners = vertices.filter(
                    ( v ) => Math.abs( dot( normal, v ) - offset ) < tolerance,
                );
                // Visit each face only at its first triple.
                if ( corners[ 0 ] !== a || corners[ 1 ] !== vertices[ j ] || corners[ 2 ] !== vertices[ k ] )
                    continue;
                const up = cross( normal, edge );
                const center = normal.map(
                    ( _, axis ) => corners.reduce( ( sum, p ) => sum + p[ axis ], 0 ) / corners.length,
                );
                const angle = ( p ) => {
                    const delta = subtract( p, center );
                    return Math.atan2( dot( up, delta ), dot( edge, delta ) );
                };
                corners.sort( ( u, v ) => angle( u ) - angle( v ) );
                faces.push( { corners, normal, offset } );
            }
        }
    }
    return faces;
}

// Straight radial projection crowds the middle of each face. Split a face
// into wedges from the foot of the perpendicular to each side. In each
// wedge, match the fraction of solid angle to the fraction of flat area.
function prepareFace( face, faces, origin ) {
    const { normal, corners, offset } = face;
    const height = offset - dot( normal, origin );
    const center = origin.map( ( x, i ) => x + height * normal[ i ] );
    const sides = corners.map( ( a, k ) => {
        const b = corners[ ( k + 1 ) % corners.length ];
        const along = unit( subtract( b, a ) );
        const out = cross( along, normal );
        const distance = dot( subtract( a, center ), out );
        const near = dot( subtract( a, center ), along );
        const far = dot( subtract( b, center ), along );
        const adjacent = faces.find(
            ( f ) => f !== face && f.corners.includes( a ) && f.corners.includes( b ),
        ).normal;
        return { along, out, distance, near, far, adjacent };
    } );
    return { ...face, height, center, sides };
}

function project( direction, inverse, { center, sides, height: h, normal } ) {
    const point = direction.map( ( x, i ) => x / inverse - h * normal[ i ] );
    let ratio = 0;
    let side;
    for ( const edge of sides ) {
        const t = dot( point, edge.out ) / edge.distance;
        if ( t > ratio ) {
            ratio = t;
            side = edge;
        }
    }
    if ( ratio < 1e-10 ) return center;
    const { out, along, distance: d, near, far } = side;
    const u = dot( point, along ) / ratio;
    const limit = u < 0 ? near : far;
    // Integrate 1 - cos(theta) up to the edge along each azimuth.
    const angle = ( y ) =>
        Math.atan( y / d ) - Math.asin( ( h * y ) / ( Math.hypot( h, d ) * Math.hypot( d, y ) ) );
    const v = ( limit * angle( u ) ) / angle( limit );
    const radius = Math.hypot( d, u );
    const cap = ( r ) => 1 - h / Math.hypot( h, r );
    const scale = Math.sqrt( cap( radius * ratio ) / cap( radius ) );
    return center.map( ( x, i ) => x + scale * ( d * out[ i ] + v * along[ i ] ) );
}

export function towardEdge( site, { center, sides } ) {
    const point = subtract( site, center );
    const gap = ( side ) => side.distance - dot( point, side.out );
    const side = sides.reduce( ( a, b ) => ( gap( a ) < gap( b ) ? a : b ) );
    const shift = 0.35 * gap( side );
    return site.map( ( x, i ) => x + shift * side.out[ i ] );
}

const templates = new Map();

export function polyhedron( shape, count, phase = 0 ) {
    if ( !templates.has( shape ) ) {
        // Viewed from nearer the base, the pyramid's faces subtend solid
        // angles closer to their respective fractions of the total area.
        const origin = [ 0, 0, shape === 'pyramid' ? -0.22 : 0 ];
        const hull = convexFaces( verticesOf( shape ) );
        templates.set(
            shape,
            hull.map( ( face ) => prepareFace( face, hull, origin ) ),
        );
    }
    const faces = templates.get( shape ).map( ( face ) => ( { ...face } ) );
    const siteFaces = [];
    const sites = generators( count, phase ).map( ( direction ) => {
        let best = 0;
        let owner;
        for ( const face of faces ) {
            const inverse = dot( face.normal, direction ) / face.height;
            if ( inverse > best ) {
                best = inverse;
                owner = face;
            }
        }
        siteFaces.push( owner );
        return project( direction, best, owner );
    } );
    return { sites, siteFaces, faces };
}
