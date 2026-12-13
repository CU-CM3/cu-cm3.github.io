// Orthographic projection into the icons' 90 × 78 view box. Positive depth faces the viewer.
function camera( yaw, pitch ) {
    const cy = Math.cos( yaw );
    const sy = Math.sin( yaw );
    const cp = Math.cos( pitch );
    const sp = Math.sin( pitch );
    return ( x, y, z ) => {
        const depth = z * cy - x * sy;
        return {
            x: 45 + x * cy + z * sy,
            y: 39 + y * cp + depth * sp,
            z: depth * cp - y * sp,
        };
    };
}

function path( points ) {
    return 'M' + points.map( ( { x, y } ) => x.toFixed( 2 ) + ',' + y.toFixed( 2 ) ).join( 'L' );
}

function surface( turn ) {
    const project = camera( -0.25 + 0.42 * turn, 0.53 + 0.13 * turn );
    const phase = ( u ) => 2 * Math.PI * u - 1.2 * turn;
    // The transverse lines join the same material points as the wave travels along the sheet.
    const rows = Array.from( { length: 5 }, ( _, j ) => {
        const z = ( j - 2 ) * 11;
        return Array.from( { length: 49 }, ( _, i ) => {
            const u = i / 48;
            const y = -2 - 19 * Math.sin( phase( u ) + 0.009 * z * turn );
            return project( 65 * ( u - 0.5 ), y, z );
        } );
    } );
    const grid = rows.slice( 1, -1 ).map( path );
    for ( let i = 8; i < 48; i += 8 ) grid.push( path( rows.map( ( row ) => row[ i ] ) ) );
    // Shade the crests and slopes as they move under a fixed light.
    const stops = Array.from( { length: 13 }, ( _, i ) => {
        const offset = i / 12;
        const light = 79 + 11 * Math.sin( phase( offset ) ) + 6 * Math.cos( phase( offset ) );
        return { offset, color: `hsl(202, 68%, ${light}%)` };
    } );
    return {
        outline: path( rows[ 0 ].concat( rows[ 4 ].reverse() ) ) + 'Z',
        grid: grid.join( '' ),
        stops,
    };
}

function lattice( turn ) {
    const yaw = -0.54 - 0.61 * turn;
    // Lower the viewing angle during the turn to keep the central atom clear of the corners.
    const project = camera( yaw, 0.4 - 0.16 * turn );
    const corners = [];
    for ( const y of [ -22, 22 ] ) {
        corners.push(
            project( -22, y, -22 ),
            project( 22, y, -22 ),
            project( 22, y, 22 ),
            project( -22, y, 22 ),
        );
    }
    // The turn stays within one quadrant, so only the lower rear corner (4) is hidden.
    const edges = ( ...ids ) => path( ids.map( ( id ) => corners[ id ] ) );
    return {
        top: edges( 0, 1, 2, 3 ) + 'Z',
        front: edges( 3, 2, 6, 7 ) + 'Z',
        side: edges( 2, 1, 5, 6 ) + 'Z',
        frontFill: `hsl(204, 64%, ${64 + 25 * Math.cos( yaw )}%)`,
        sideFill: `hsl(204, 60%, ${61 - 22 * Math.sin( yaw )}%)`,
        hidden: edges( 0, 4, 7 ) + edges( 4, 5 ),
        diagonal: edges( 7, 1 ),
        rear: corners[ 4 ],
        vertices: corners.filter( ( _, i ) => i !== 4 ),
    };
}

// The input layer forms a triangle in depth. The next two layers tilt in opposite directions.
const layers = [
    [
        [ -32, -26, 9 ],
        [ -32, 0, -15 ],
        [ -32, 26, 5 ],
    ],
    [
        [ 0, -14, 16 ],
        [ 0, 12, -16 ],
    ],
    [
        [ 32, -14, -7 ],
        [ 32, 12, 7 ],
    ],
];

function network( turn ) {
    const project = camera( 0.44 * turn, -0.2 * turn );
    const nodes = layers.map( ( layer, index ) =>
        layer.map( ( position ) => {
            const point = project( ...position );
            const radius = [ 4.6, 5.8, 4.8 ][ index ] * ( 1 + point.z / 180 );
            return { ...point, radius, fill: [ '#dceff9', '#8bbdda', '#246b9d' ][ index ] };
        } ),
    );
    const edges = [];
    for ( let i = 1; i < nodes.length; i++ ) {
        const previous = nodes[ i - 1 ];
        for ( const a of previous ) {
            for ( const b of nodes[ i ] ) {
                const outer =
                    ( a === previous[ 0 ] && b === nodes[ i ][ 0 ] ) ||
                    ( a === previous.at( -1 ) && b === nodes[ i ].at( -1 ) );
                edges.push( { d: path( [ a, b ] ), outer, depth: a.z + b.z } );
            }
        }
    }
    return {
        edges: edges.sort( ( a, b ) => a.depth - b.depth ),
        nodes: nodes.flat().sort( ( a, b ) => a.z - b.z ),
    };
}

export const areaModels = { analysis: surface, materials: lattice, data: network };
