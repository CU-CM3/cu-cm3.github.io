// An illustration of spherical Voronoi meshes, inspired by Du and Ju (2005),
// doi:10.1137/S0036142903425410. The generators are a deterministic Fibonacci point set.
export const defaultCellCount = 128;
export const goldenAngle = Math.PI * ( 3 - Math.sqrt( 5 ) );
export function generators( count, phase = 0 ) {
    const tilt = 0.57 + phase * goldenAngle;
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

// Vite supplies the default topology. For other counts, a handful of nearby
// sites can rule out most edges. Check every surviving pair against all sites.
export function voronoiTopology( sites = generators( defaultCellCount ) ) {
    const edges = [];
    for ( let i = 0; i < sites.length; i++ ) {
        const nearby = sites.filter( ( p ) => dot( p, sites[ i ] ) > 1 - 24 / sites.length );
        for ( let j = i + 1; j < sites.length; j++ ) {
            if ( !boundary( nearby, sites[ i ], sites[ j ] ) ) continue;
            const edge = boundary( sites, sites[ i ], sites[ j ] );
            if ( edge ) edges.push( [ i, j, sites.indexOf( edge.lower ), sites.indexOf( edge.upper ) ] );
        }
    }
    return edges;
}

// The sculpture in the 3D tour always uses the default mesh.
let defaultMesh;
export function sphereMesh( count = defaultCellCount ) {
    if ( count === defaultCellCount && defaultMesh ) return defaultMesh;
    const sites = generators( count );
    const built = count === defaultCellCount ? import.meta.env?.VORONOI_EDGES : null;
    const topology = built ?? voronoiTopology( sites );
    const edges = topology.map( ( [ i, j, lower, upper ] ) =>
        boundary( [ sites[ lower ], sites[ upper ] ], sites[ i ], sites[ j ] ),
    );
    const mesh = { sites, edges, topology };
    if ( count === defaultCellCount ) defaultMesh = mesh;
    return mesh;
}

export function sphereCells( count ) {
    const { sites, topology, edges } = sphereMesh( count );
    const segments = sites.map( () => new Map() );
    const neighbors = sites.map( () => new Map() );
    // Follow shared vertices around the site. Adjacent cells traverse their common edge
    // in opposite directions, so the next neighbor depends on the direction of travel.
    topology.forEach( ( [ a, b, lower, upper ], i ) => {
        segments[ a ].set( b, { edge: edges[ i ], reverse: false, next: upper } );
        segments[ b ].set( a, { edge: edges[ i ], reverse: true, next: lower } );
        const length = Math.atan( edges[ i ].to ) - Math.atan( edges[ i ].from );
        neighbors[ a ].set( b, length );
        neighbors[ b ].set( a, length );
    } );
    const outlines = segments.map( ( cell ) => {
        const outline = [];
        let key = cell.keys().next().value;
        while ( outline.length < cell.size ) {
            const segment = cell.get( key );
            outline.push( segment );
            key = segment.next;
        }
        return outline;
    } );
    return { sites, edges, topology, outlines, neighbors };
}
