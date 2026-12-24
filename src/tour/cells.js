import { meshPath, meshShapes } from '../../js/mesh-shapes.js';
import { defaultCellCount, dot } from '../../js/sphere-mesh.js';
import { meshLink, meshSettings } from '../../js/voronoi.js';
import { cellDistances, shortestPath } from '../../js/voronoi-mesh.js';
import { globeMesh } from './local-mesh.js';

export function globeNeighbors() {
    return globeMesh().neighbors;
}

// The red line joins neighboring sites with great-circle arcs. Measure
// these arcs in degrees at the center of the globe. The lengths stored in
// the neighbor map refer to the cell boundaries, not the red line.
export function arcDegrees( a, b ) {
    if ( a === b ) return 0;
    const { sites } = globeMesh();
    return ( 180 / Math.PI ) * Math.acos( dot( sites[ a ], sites[ b ] ) );
}

// Dijkstra's algorithm on the 128 cells. Stop when the end cell settles.
function shortestWalk( start, end ) {
    const neighbors = globeNeighbors();
    const pending = new Set( neighbors.keys() );
    const distance = neighbors.map( () => Infinity );
    const previous = neighbors.map( () => null );
    distance[ start ] = 0;
    while ( pending.size ) {
        let best;
        for ( const i of pending )
            if ( best === undefined || distance[ i ] < distance[ best ] - 1e-10 ) best = i;
        if ( best === end ) break;
        pending.delete( best );
        for ( const next of neighbors[ best ].keys() ) {
            if ( !pending.has( next ) ) continue;
            const length = distance[ best ] + arcDegrees( best, next );
            // Symmetric walks can tie to within floating-point rounding.
            // Keep the first one so a shared link reopens on the same dot.
            if ( length < distance[ next ] - 1e-10 ) {
                distance[ next ] = length;
                previous[ next ] = best;
            }
        }
    }
    return shortestPath( previous, end );
}

export function pathStep( path, cell, key ) {
    const step = path.indexOf( cell );
    if ( key === 'ArrowLeft' ) return path[ step - 1 ] ?? cell;
    if ( key === 'ArrowRight' ) return path[ step + 1 ] ?? cell;
    if ( key === 'Home' ) return path[ 0 ];
    if ( key === 'End' ) return path.at( -1 );
}

// By default, use the same step count and tie breaker as the mesh explorer.
export function pathBetween( start, end = start, byLength = false ) {
    if ( end === start ) return [ start ];
    if ( byLength ) return shortestWalk( start, end );
    return shortestPath( cellDistances( globeNeighbors(), start ).previous, end );
}

// Use the same cumulative distances for the comparison bars, the
// selected step and the file.
export function pathDistances( cells ) {
    const distances = [ 0 ];
    for ( let i = 1; i < cells.length; i++ )
        distances.push( distances.at( -1 ) + arcDegrees( cells[ i - 1 ], cells[ i ] ) );
    return distances;
}

export function comparePaths( path, byLength ) {
    return [ false, true ].map( ( shortest ) => {
        const cells = shortest === byLength ? path : pathBetween( path[ 0 ], path.at( -1 ), shortest );
        const distances = pathDistances( cells );
        return { cells, distances, total: distances.at( -1 ), shortest };
    } );
}

const sphere = meshShapes.find( ( shape ) => shape.id === 'sphere' );
export function globeLink( path ) {
    return meshLink( sphere, defaultCellCount, {
        selected: { number: path[ 0 ] + 1 },
        tracing: true,
        end: path.length > 1 ? path.at( -1 ) + 1 : undefined,
    } );
}

// Cell numbers belong to one mesh. Other shapes and resolutions still
// open the publication at the reading desk.
export function globeVisit( path ) {
    if ( !path.startsWith( meshPath + '?' ) ) return;
    const query = new URLSearchParams( path.slice( meshPath.length + 1 ) );
    if ( query.get( 'mesh' ) !== sphere.id ) return;
    if ( query.has( 'cells' ) && Number( query.get( 'cells' ) ) !== defaultCellCount ) return;
    const { start, end, tracing } = meshSettings( path );
    if ( !start ) return;
    const item = ( end ?? start ) - 1;
    return { item, cellPath: tracing ? pathBetween( start - 1, item ) : null };
}
