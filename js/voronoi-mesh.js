import { defaultCellCount, dot, sphereCells } from './sphere-mesh.js';
import { polyhedron, towardEdge } from './polyhedra.js';
import { roundSolid, torus } from './revolution.js';

export const minCells = 16;
export const maxCells = 512;

// Keep the half of the polygon closer to this site. Each vertex records which
// other site defines its incoming edge. A crease of the solid has no neighbor.
function clip( polygon, site, other, offset, neighbor ) {
    const nx = other[ 0 ] - site[ 0 ],
        ny = other[ 1 ] - site[ 1 ],
        nz = other[ 2 ] - site[ 2 ];
    let result;
    let a = polygon[ polygon.length - 1 ].point;
    let da = nx * a[ 0 ] + ny * a[ 1 ] + nz * a[ 2 ] - offset;
    for ( let k = 0; k < polygon.length; k++ ) {
        const vertex = polygon[ k ];
        const b = vertex.point;
        const db = nx * b[ 0 ] + ny * b[ 1 ] + nz * b[ 2 ] - offset;
        const wasInside = da <= 0;
        const inside = db <= 0;
        if ( inside !== wasInside ) {
            // Most planes leave the whole polygon intact. Copy it only on a cut.
            result ??= wasInside ? polygon.slice( 0, k ) : [];
            const t = da / ( da - db );
            const point = a.map( ( v, i ) => v + t * ( b[ i ] - v ) );
            result.push( { point, neighbor: wasInside ? vertex.neighbor : neighbor } );
        }
        if ( inside && result ) result.push( vertex );
        a = b;
        da = db;
    }
    return result ?? ( da <= 0 ? polygon : [] );
}

function squaredDistance( a, b ) {
    return ( a[ 0 ] - b[ 0 ] ) ** 2 + ( a[ 1 ] - b[ 1 ] ) ** 2 + ( a[ 2 ] - b[ 2 ] ) ** 2;
}

// If a face fits in a ball of radius r, a site more than 2r farther from its
// center than the closest site cannot own any of the face.
function candidates( corners, sites, distances ) {
    const center = [ 0, 0, 0 ];
    for ( const p of corners ) {
        for ( let k = 0; k < 3; k++ ) center[ k ] += p[ k ] / corners.length;
    }
    let radiusSquared = 0;
    for ( const p of corners ) radiusSquared = Math.max( radiusSquared, squaredDistance( p, center ) );
    let nearest = Infinity;
    for ( let i = 0; i < sites.length; i++ ) {
        distances[ i ] = squaredDistance( sites[ i ], center );
        nearest = Math.min( nearest, distances[ i ] );
    }
    const bound = ( Math.sqrt( nearest ) + 2 * Math.sqrt( radiusSquared ) ) ** 2;
    const nearby = [];
    for ( let i = 0; i < sites.length; i++ ) {
        if ( distances[ i ] <= bound ) nearby.push( i );
    }
    return nearby.sort( ( a, b ) => distances[ a ] - distances[ b ] );
}

// Large flat faces contain many cells. Start with a few rings of nearby
// sites. This initial radius only affects speed, not the final partition.
function neighborhoods( sites ) {
    const limit = 30 / sites.length;
    const lists = sites.map( () => [] );
    for ( let i = 0; i < sites.length; i++ ) {
        for ( let j = 0; j < i; j++ ) {
            if ( squaredDistance( sites[ i ], sites[ j ] ) <= limit ) {
                lists[ i ].push( j );
                lists[ j ].push( i );
            }
        }
    }
    return { lists, limit };
}

function partition( face, sites, lengths, distances, nearby ) {
    const outline = face.corners.map( ( point ) => ( { point, neighbor: null } ) );
    const cells = new Map();
    const indices = candidates( face.corners, sites, distances );
    for ( const i of indices ) {
        let polygon = outline;
        for ( const j of nearby ? nearby.lists[ i ] : indices ) {
            if ( i === j ) continue;
            polygon = clip( polygon, sites[ i ], sites[ j ], lengths[ j ] - lengths[ i ], j );
            if ( !polygon.length ) break;
        }
        if ( !polygon.length ) continue;
        if ( nearby ) {
            // A bisector can cut the patch only if the competing site is
            // at most twice the distance to the patch's farthest vertex.
            let bound = 0;
            for ( const { point } of polygon )
                bound = Math.max( bound, 4 * squaredDistance( point, sites[ i ] ) );
            if ( bound > nearby.limit ) {
                for ( let j = 0; j < sites.length; j++ ) {
                    const distance = squaredDistance( sites[ i ], sites[ j ] );
                    if ( distance <= nearby.limit || distance > bound ) continue;
                    polygon = clip( polygon, sites[ i ], sites[ j ], lengths[ j ] - lengths[ i ], j );
                    if ( !polygon.length ) break;
                }
            }
        }
        if ( polygon.length ) cells.set( i, polygon );
    }
    return cells;
}

export function surfaceCells( { sites, siteFaces, faces, sectors, normalAt } ) {
    const neighbors = sites.map( () => new Map() );
    const lengths = sites.map( ( site ) => dot( site, site ) / 2 );
    const distances = new Float64Array( sites.length );
    const nearby = normalAt ? null : neighborhoods( sites );
    for ( const face of faces ) {
        face.pieces = [];
        face.edges = [];
        face.offset = dot( face.normal, face.corners[ 0 ] );
        for ( const [ i, polygon ] of partition( face, sites, lengths, distances, nearby ) ) {
            const points = polygon.map( ( vertex ) => vertex.point );
            const normals = normalAt && points.map( ( p ) => normalAt( p, face ) );
            face.pieces.push( { index: i, points, normals } );
            for ( const [ k, { point, neighbor } ] of polygon.entries() ) {
                if ( neighbor === null || i > neighbor ) continue;
                const previous = points.at( k - 1 );
                // A shared vertex alone does not make two cells neighbors.
                const segment = Math.sqrt( squaredDistance( previous, point ) );
                if ( segment < 1e-12 ) continue;
                const length = ( neighbors[ i ].get( neighbor ) ?? 0 ) + segment;
                neighbors[ i ].set( neighbor, length );
                neighbors[ neighbor ].set( i, length );
                face.edges.push( { a: previous, b: point, i, j: neighbor } );
            }
        }
    }
    return { sites, neighbors, faces, sectors, siteFaces, curved: Boolean( normalAt ) };
}

// Near a sharp fold, a Euclidean bisector can give a cell a second patch
// that does not touch the first one. Check that pieces connect along edges.
function disconnectedCells( { sites, faces } ) {
    const groups = sites.map( () => [] );
    for ( const { pieces } of faces ) {
        for ( const { index, points } of pieces ) groups[ index ].push( points );
    }
    const split = [];
    groups.forEach( ( pieces, i ) => {
        if ( pieces.length === 1 ) return;
        const reached = new Set( pieces.slice( 0, 1 ) );
        for ( const a of reached ) {
            for ( const b of pieces ) {
                if ( reached.has( b ) ) continue;
                const shared = a.filter( ( p ) => b.some( ( q ) => squaredDistance( p, q ) < 1e-20 ) );
                if ( shared.length >= 2 ) reached.add( b );
            }
        }
        if ( reached.size !== pieces.length ) split.push( i );
    } );
    return split;
}

function buildMesh( shape, count ) {
    if ( shape === 'sphere' ) return sphereCells( count );
    if ( shape === 'torus' ) return surfaceCells( torus( count ) );
    if ( [ 'ellipsoid', 'cylinder', 'cone' ].includes( shape ) ) {
        return surfaceCells( roundSolid( shape, count ) );
    }
    // Move only the affected sites closer to the fold so their patches meet.
    let phase = 0;
    let solid = polyhedron( shape, count );
    for ( let pass = 0; pass < 12; pass++ ) {
        const mesh = surfaceCells( solid );
        const split = disconnectedCells( mesh );
        if ( split.length ) {
            for ( const i of split ) solid.sites[ i ] = towardEdge( solid.sites[ i ], solid.siteFaces[ i ] );
            continue;
        }
        // At a sharp vertex the same two cells can meet twice. A simple
        // triangulation of a closed convex solid has 3n - 6 neighbor pairs.
        const edges = mesh.neighbors.reduce( ( n, links ) => n + links.size, 0 ) / 2;
        if ( edges === 3 * count - 6 ) return mesh;
        solid = polyhedron( shape, count, ++phase );
    }
    throw new Error( 'Could not construct a connected Voronoi mesh.' );
}

// Keep only the latest resolution of each shape while the visitor adjusts the count.
const meshes = new Map();
export function clearMeshCache() {
    meshes.clear();
}

export function voronoiMesh( shape, count = defaultCellCount ) {
    if ( !Number.isInteger( count ) || count < minCells || count > maxCells ) {
        throw new RangeError( 'Invalid cell count' );
    }
    if ( meshes.get( shape )?.sites.length !== count ) {
        meshes.set( shape, buildMesh( shape, count ) );
    }
    return meshes.get( shape );
}

// Intersect the viewing ray with the half-spaces of one convex part.
function frontDepth( planes, point, front, z ) {
    let back = -z;
    for ( const { normal, offset } of planes ) {
        const limit = offset - dot( point, normal );
        const slope = dot( front, normal );
        if ( slope > 0 ) z = Math.min( z, limit / slope );
        else if ( slope < 0 ) back = Math.max( back, limit / slope );
        else if ( limit < 0 ) return -Infinity;
        if ( z < back ) return -Infinity;
    }
    return z;
}

export function nearestCell( { sites, faces, sectors }, [ right, up, front ], x, y ) {
    const depth = 1 - x * x - y * y;
    if ( depth < 0 ) return null;
    const point = right.map( ( v, i ) => x * v + y * up[ i ] );
    const limit = Math.sqrt( depth );
    let z = limit;
    if ( sectors ) {
        // The near side of the tube can hide the far side.
        z = -Infinity;
        for ( const { planes } of sectors ) {
            z = Math.max( z, frontDepth( planes, point, front, limit ) );
        }
    } else if ( faces ) z = frontDepth( faces, point, front, limit );
    if ( z === -Infinity ) return null;
    for ( let i = 0; i < 3; i++ ) point[ i ] += z * front[ i ];
    return closestSite( sites, point );
}

export function closestSite( sites, point ) {
    let best = Infinity;
    let index;
    for ( let i = 0; i < sites.length; i++ ) {
        const site = sites[ i ];
        const distance = dot( site, site ) - 2 * dot( site, point );
        if ( distance < best ) {
            best = distance;
            index = i;
        }
    }
    return index;
}

// Shift + arrow keys follow a shared edge. Skip sites behind the surface,
// including those on the far side of the hole in the torus.
export function visibleNeighbor( mesh, axes, index, key ) {
    const [ right, up ] = axes;
    const start = mesh.sites[ index ];
    const x = dot( right, start );
    const y = dot( up, start );
    let best = index;
    let alignment = 0.5;
    for ( const next of mesh.neighbors[ index ].keys() ) {
        const site = mesh.sites[ next ];
        const u = dot( right, site );
        const v = dot( up, site );
        const dx = u - x;
        const dy = v - y;
        const forward = { ArrowLeft: -dx, ArrowRight: dx, ArrowUp: dy, ArrowDown: -dy };
        const score = forward[ key ] / Math.hypot( dx, dy );
        if ( score > alignment && nearestCell( mesh, axes, u, v ) === next ) {
            alignment = score;
            best = next;
        }
    }
    return best;
}

// Every shared edge costs one step, including those on the hidden side.
// For ties, maximize the minimum shared edge length so the route is easy to see.
export function cellDistances( neighbors, start ) {
    const distances = neighbors.map( () => -1 );
    const previous = neighbors.map( () => null );
    const width = neighbors.map( () => 0 );
    distances[ start ] = 0;
    width[ start ] = Infinity;
    const queue = [ start ];
    for ( const index of queue ) {
        const step = distances[ index ] + 1;
        for ( const [ next, length ] of neighbors[ index ] ) {
            if ( distances[ next ] === -1 ) {
                distances[ next ] = step;
                queue.push( next );
            }
            const crossing = Math.min( width[ index ], length );
            // Equal edges on opposite sides of the globe can differ by a
            // rounding error. Keep shared paths stable across browsers.
            if ( distances[ next ] === step && crossing > width[ next ] * ( 1 + 1e-10 ) ) {
                previous[ next ] = index;
                width[ next ] = crossing;
            }
        }
    }
    return { distances, previous };
}

export function shortestPath( previous, end ) {
    const path = [];
    for ( let i = end; i !== null; i = previous[ i ] ) path.push( i );
    return path.reverse();
}
