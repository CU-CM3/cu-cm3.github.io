// An illustration of spherical Voronoi meshes, inspired by Du and Ju (2005),
// doi:10.1137/S0036142903425410. The generators are a deterministic Fibonacci point set.
function generators( count ) {
    const goldenAngle = Math.PI * ( 3 - Math.sqrt( 5 ) );
    const tilt = 0.57;
    return Array.from( { length: count }, ( _, i ) => {
        const z = 1 - ( 2 * ( i + 0.5 ) ) / count;
        const ring = Math.sqrt( 1 - z * z );
        const x = ring * Math.cos( i * goldenAngle );
        const y = ring * Math.sin( i * goldenAngle );
        return [
            x,
            y * Math.cos( tilt ) - z * Math.sin( tilt ),
            y * Math.sin( tilt ) + z * Math.cos( tilt ),
        ];
    } );
}

const unit = ( x, y, z ) => {
    const length = Math.hypot( x, y, z );
    return [ x / length, y / length, z / length ];
};
export const dot = ( a, b ) => a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] + a[ 2 ] * b[ 2 ];

function boundary( sites, a, b ) {
    // On the spherical bisector every candidate point is the normalization of m + t*d.
    // A third generator c bounds the edge by (m + t*d)·c <= m·a, since d·a = 0.
    const m = unit( a[ 0 ] + b[ 0 ], a[ 1 ] + b[ 1 ], a[ 2 ] + b[ 2 ] );
    const d = unit( a[ 1 ] * b[ 2 ] - a[ 2 ] * b[ 1 ], a[ 2 ] * b[ 0 ] - a[ 0 ] * b[ 2 ], a[ 0 ] * b[ 1 ] - a[ 1 ] * b[ 0 ] );
    const level = dot( m, a );
    let from = -Infinity;
    let to = Infinity;
    let lower;
    let upper;
    for ( const c of sites ) {
        if ( c === a || c === b ) continue;
        const intercept = level - dot( m, c );
        const slope = dot( d, c );
        if ( Math.abs( slope ) < 1e-12 ) {
            if ( intercept < 0 ) return;
        } else if ( slope > 0 && intercept / slope < to ) {
            to = intercept / slope;
            upper = c;
        } else if ( slope < 0 && intercept / slope > from ) {
            from = intercept / slope;
            lower = c;
        }
        if ( from >= to ) return;
    }
    return { m, d, from, to, lower, upper };
}

// The generator positions never change. Find the two sites that bound each bisector
// once at build time, so a visitor never has to test every pair against all 128 sites.
const siteCount = 128;
export function voronoiTopology() {
    const sites = generators( siteCount );
    const edges = [];
    for ( let i = 0; i < sites.length; i++ ) {
        for ( let j = i + 1; j < sites.length; j++ ) {
            const edge = boundary( sites, sites[ i ], sites[ j ] );
            if ( edge ) edges.push( [ i, j, sites.indexOf( edge.lower ), sites.indexOf( edge.upper ) ] );
        }
    }
    return edges;
}

let mesh;
export function sphereMesh() {
    if ( mesh ) return mesh;
    const sites = generators( siteCount );
    const topology = import.meta.env?.VORONOI_EDGES ?? voronoiTopology();
    const edges = topology.map( ( [ i, j, lower, upper ] ) =>
        boundary( [ sites[ lower ], sites[ upper ] ], sites[ i ], sites[ j ] ),
    );
    mesh = { sites, edges, topology };
    return mesh;
}

export function nearestCell( axes, x, y ) {
    const depth = 1 - x * x - y * y;
    if ( depth < 0 ) return null;
    const z = Math.sqrt( depth );
    const [ right, up, front ] = axes;
    const point = right.map( ( v, i ) => x * v + y * up[ i ] + z * front[ i ] );
    const { sites } = sphereMesh();
    // On a unit sphere the largest dot product gives the shortest angular distance.
    let best = -Infinity;
    let index;
    for ( let i = 0; i < sites.length; i++ ) {
        const score = dot( sites[ i ], point );
        if ( score > best ) {
            best = score;
            index = i;
        }
    }
    return index;
}

export function cellAt( index ) {
    if ( index === null ) return null;
    const { topology, edges } = sphereMesh();
    const neighbors = new Map();
    // Follow shared vertices around the site. Adjacent cells traverse their common edge
    // in opposite directions, so the next neighbor depends on the direction of travel.
    topology.forEach( ( [ a, b, lower, upper ], i ) => {
        if ( a === index ) neighbors.set( b, { edge: edges[ i ], reverse: false, next: upper } );
        if ( b === index ) neighbors.set( a, { edge: edges[ i ], reverse: true, next: lower } );
    } );
    const outline = [];
    let key = neighbors.keys().next().value;
    while ( outline.length < neighbors.size ) {
        const segment = neighbors.get( key );
        outline.push( segment );
        key = segment.next;
    }
    return { index, neighbors, outline };
}
