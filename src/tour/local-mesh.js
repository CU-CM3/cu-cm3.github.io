import { dot, sphereCells } from '../../js/sphere-mesh.js';

let mesh;
export function globeMesh() {
    return ( mesh ??= sphereCells() );
}

// Use the direction of each dot from the selected dot. A long edge
// must not take precedence over a better aligned short edge.
export function cellMoves( ring ) {
    const unit = ring.map( ( { id, x, y } ) => {
        const length = Math.hypot( x, y );
        return { id, x: x / length, y: y / length };
    } );
    const nearest = ( axis, sign ) =>
        unit.reduce( ( a, b ) => ( sign * ( a[ axis ] - b[ axis ] ) > 0 ? a : b ) ).id;
    return {
        ArrowLeft: nearest( 'x', -1 ),
        ArrowRight: nearest( 'x', 1 ),
        ArrowUp: nearest( 'y', 1 ),
        ArrowDown: nearest( 'y', -1 ),
    };
}

// In still view, project the selected cell and its neighbors from the
// center of the sphere onto the tangent plane. This keeps great-circle
// edges straight, including the sides of the Delaunay triangles.
export function cellPatch( index ) {
    const { sites, outlines } = globeMesh();
    const normal = sites[ index ];
    const [ x, y, z ] = normal;
    const horizontal = Math.hypot( x, z );
    const right = [ z / horizontal, 0, -x / horizontal ];
    const up = [ ( -y * x ) / horizontal, horizontal, ( -y * z ) / horizontal ];
    const project = ( point ) => {
        const scale = 200 / dot( point, normal );
        return [ dot( point, right ) * scale, dot( point, up ) * scale ];
    };
    const cell = ( id ) => {
        const [ x, y ] = project( sites[ id ] );
        const points = outlines[ id ].map( ( { edge, reverse } ) => {
            const t = reverse ? edge.to : edge.from;
            return project( edge.m.map( ( m, i ) => m + t * edge.d[ i ] ) );
        } );
        return { id, x, y, points };
    };
    const ring = outlines[ index ].map( ( { next } ) => cell( next ) );
    return { center: cell( index ), ring, moves: cellMoves( ring ) };
}
