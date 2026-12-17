// A uniform unit square. All sites start inside it, and each new site is inside its own cell.
export const layouts = {
    scattered: [
        [ 0.07, 0.14 ],
        [ 0.35, 0.11 ],
        [ 0.61, 0.28 ],
        [ 0.79, 0.09 ],
        [ 0.17, 0.28 ],
        [ 0.26, 0.48 ],
        [ 0.49, 0.31 ],
        [ 0.89, 0.42 ],
        [ 0.08, 0.67 ],
        [ 0.44, 0.61 ],
        [ 0.56, 0.55 ],
        [ 0.74, 0.72 ],
        [ 0.19, 0.92 ],
        [ 0.39, 0.82 ],
        [ 0.81, 0.88 ],
        [ 0.94, 0.59 ],
    ],
    clustered: Array.from( { length: 16 }, ( _, i ) => {
        const angle = i * Math.PI * ( 3 - Math.sqrt( 5 ) );
        const radius = 0.055 * Math.sqrt( i );
        return [ 0.42 + radius * Math.cos( angle ), 0.56 + radius * Math.sin( angle ) ];
    } ),
    grid: Array.from( { length: 16 }, ( _, i ) => [
        ( ( i % 4 ) + 0.5 ) / 4,
        ( Math.floor( i / 4 ) + 0.5 ) / 4,
    ] ),
};

// Store custom starting coordinates in thousandths of the square. Only the starting
// positions use this grid. Each Lloyd step uses the full precision of the centroids.
export const maxSites = 32;
export const inset = 0.02;
const distance2 = ( [ x, y ], [ u, v ] ) => ( x - u ) ** 2 + ( y - v ) ** 2;
export const snapSite = ( point ) =>
    point.map( ( n ) => Math.max( inset, Math.min( 1 - inset, Math.round( n * 1000 ) / 1000 ) ) );

// Leave enough space to see both dots. Coincident generators would have no unique cell.
export function canPlace( sites, point, skip = -1 ) {
    return sites.every(
        ( other, index ) => index === skip || distance2( point, other ) >= 0.025 ** 2 - 1e-12,
    );
}

export function encodeSites( sites ) {
    return sites
        .flat()
        .map( ( n ) => Math.round( n * 1000 ) )
        .join( '-' );
}

export function decodeSites( value ) {
    if ( !value || value.length > maxSites * 8 ) return;
    const values = value.split( '-' );
    if (
        values.length % 2 ||
        values.length > 2 * maxSites ||
        values.some( ( s ) => !/^\d{2,3}$/.test( s ) )
    )
        return;
    const sites = [];
    for ( let i = 0; i < values.length; i += 2 ) {
        const point = [ Number( values[ i ] ) / 1000, Number( values[ i + 1 ] ) / 1000 ];
        if ( point.some( ( n ) => n < inset || n > 1 - inset ) || !canPlace( sites, point ) ) return;
        sites.push( point );
    }
    return sites;
}

// Test the Voronoi vertices, including those along the boundary. Choose the candidate
// with the largest distance to its nearest generator after snapping it into the square.
export function gapSite( cells ) {
    let best,
        largest = -1;
    for ( const cell of cells ) {
        for ( const vertex of cell.polygon ) {
            const point = snapSite( vertex );
            const nearest = Math.min( ...cells.map( ( { site } ) => distance2( point, site ) ) );
            if ( nearest > largest ) {
                best = point;
                largest = nearest;
            }
        }
    }
    return best;
}

// Clip against the perpendicular bisector. Keep the half-plane closer to the first site.
function clip( polygon, [ x, y ], [ u, v ] ) {
    const side = ( [ a, b ] ) => ( a - ( x + u ) / 2 ) * ( u - x ) + ( b - ( y + v ) / 2 ) * ( v - y );
    const kept = [];
    let start = polygon.at( -1 );
    let from = side( start );
    for ( const end of polygon ) {
        const to = side( end );
        if ( from * to < 0 ) {
            const t = from / ( from - to );
            kept.push( [ start[ 0 ] + t * ( end[ 0 ] - start[ 0 ] ), start[ 1 ] + t * ( end[ 1 ] - start[ 1 ] ) ] );
        }
        if ( to <= 0 ) kept.push( end );
        start = end;
        from = to;
    }
    return kept;
}

function cellAt( site, sites ) {
    let polygon = [
        [ 0, 0 ],
        [ 1, 0 ],
        [ 1, 1 ],
        [ 0, 1 ],
    ];
    for ( const other of sites ) {
        if ( other !== site ) polygon = clip( polygon, site, other );
    }
    // Each edge and the site form a triangle. Integrate its first and second moments
    // relative to the site, so the sum gives both the centroid and squared distance.
    const [ x, y ] = site;
    let area = 0,
        mx = 0,
        my = 0,
        energy = 0;
    let [ px, py ] = polygon.at( -1 );
    for ( const [ qx, qy ] of polygon ) {
        const a = px - x,
            b = py - y,
            c = qx - x,
            d = qy - y;
        const triangle = ( a * d - b * c ) / 2;
        area += triangle;
        mx += ( triangle * ( a + c ) ) / 3;
        my += ( triangle * ( b + d ) ) / 3;
        energy += ( triangle * ( a * a + a * c + c * c + b * b + b * d + d * d ) ) / 6;
        px = qx;
        py = qy;
    }
    const centroid = [ x + mx / area, y + my / area ];
    return { site, polygon, area, centroid, energy };
}

export function diagram( sites ) {
    const cells = sites.map( ( site ) => cellAt( site, sites ) );
    return { cells, energy: cells.reduce( ( sum, cell ) => sum + cell.energy, 0 ) };
}

export function lloydSteps( sites, steps ) {
    const frames = [ diagram( sites ) ];
    for ( let i = 0; i < steps; i++ ) {
        // All generators move simultaneously, using the previous partition.
        frames.push( diagram( frames[ i ].cells.map( ( cell ) => cell.centroid ) ) );
    }
    return frames;
}

// The square has unit area. Summing the integrals over the cells gives the
// mean squared distance for the whole step. Keep the original numeric precision.
export function lloydCsv( frames ) {
    const rows = [
        'step,cell,generator_x,generator_y,centroid_x,centroid_y,area,cell_integral,step_mean_squared_distance',
    ];
    for ( const [ step, frame ] of frames.entries() ) {
        for ( const [ index, cell ] of frame.cells.entries() ) {
            rows.push(
                [
                    step,
                    index + 1,
                    ...cell.site,
                    ...cell.centroid,
                    cell.area,
                    cell.energy,
                    frame.energy,
                ].join( ',' ),
            );
        }
    }
    return rows.join( '\r\n' ) + '\r\n';
}
