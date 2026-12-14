// The still previews and the live camera share one frame and one set of exhibit positions.
export const front = { yaw: Math.PI / 4, pitch: 0.51, zoom: 1, x: 0, y: 1.65, z: 0 };
export const opposite = { ...front, yaw: front.yaw + Math.PI };
export const clamp = ( value, min, max ) => Math.max( min, Math.min( max, value ) );
export const quarterTurn = Math.PI / 2;
export const scale = ( width, height, pitch ) =>
    Math.min(
        width / 10.2,
        height / Math.max( 9.2, 9.1 * Math.sin( pitch ) + 4.25 * Math.cos( pitch ) + 0.48 ),
    );

// On an edge, use the same side for picking, the guide and a close-up.
// Allow for the rounding error of several quarter turns in either direction.
const quadrantOf = ( yaw ) => Math.floor( yaw / quarterTurn + 1e-10 );
const corners = [
    [ 'west', 'north' ],
    [ 'west', 'south' ],
    [ 'east', 'south' ],
    [ 'east', 'north' ],
];
export function visibleWalls( yaw ) {
    return corners[ ( ( quadrantOf( yaw ) % 4 ) + 4 ) % 4 ];
}

export function nearestYaw( yaw, target ) {
    return yaw + Math.atan2( Math.sin( target - yaw ), Math.cos( target - yaw ) );
}

const centers = {
    publications: [ 0.04, 1.44, 0.93 ],
    seminars: [ -1.67, 1.55, -1.22 ],
    contact: [ 0.22, 1.12, 1.16 ],
};

function centerPoint( id, yaw ) {
    if ( centers[ id ] ) return centers[ id ];
    // Pin the near rim of the table or plinth, or the foot of the news stand.
    const [ x, y, z, radius ] =
        id === 'people'
            ? [ 0.2, 1.1, 0.25, 0.95 ]
            : id === 'news'
              ? [ 0.45, 0.77, 0.45, 0.25 ]
              : [ 0.3, 0.6, 0.3, 1.14 ];
    return [ x + radius * Math.sin( yaw ), y, z + radius * Math.cos( yaw ) ];
}

export function points( id, yaw = front.yaw ) {
    const [ side, end ] = visibleWalls( yaw );
    // Move along a shelf continuously as the camera passes in front of it.
    const u = clamp( Math.SQRT2 * Math.sin( yaw ), -1, 1 );
    const w = clamp( Math.SQRT2 * Math.cos( yaw ), -1, 1 );
    const y = id === 'home' ? 0.52 : id === 'people' ? 0.64 : 1.03;
    const westZ = id === 'news' ? 0.33 : id === 'seminars' ? 0.58 + 0.36 * w : -0.16 + 0.79 * w;
    const eastZ =
        id === 'home' ? 0.1 + 0.85 * w : id === 'people' ? 0.27 + 0.6 * w : 0.83 + 0.65 * w;
    const first = side === 'west' ? [ -2.71, y, westZ ] : [ 2.71, 0.64, eastZ ];
    const portrait = [ 'research', 'publications', 'contact' ].includes( id );
    const northX = portrait ? 1.14 + 0.25 * u : ( id === 'seminars' ? 0.82 : -0.84 ) + 1.2 * u;
    const last = end === 'north' ? [ northX, 0.88, -2.73 ] : [ 0.9 + 0.77 * u, 0.63, 2.73 ];
    return [ first, centerPoint( id, yaw ), last ];
}

// Inspect the visible pair of walls. A lectern or a monitor is best seen
// from the front. The freestanding news board has a photograph on each side.
export function closeUp( id, exhibit, yaw ) {
    const quadrant = quadrantOf( yaw );
    const offset = ( quadrant % 2 ? -1 : 1 ) * ( 1 - exhibit ) * 0.27;
    const target = { ...front, yaw: quadrant * quarterTurn + front.yaw + offset, zoom: 1.28 };
    const desk = exhibit === 1 && ( id === 'contact' || id === 'seminars' );
    if ( desk ) {
        target.yaw = nearestYaw( yaw, Math.sin( yaw ) >= 0 ? 0.36 : -0.36 );
        target.zoom = 1.48;
        target.pitch = 0.4;
    }
    if ( id === 'news' && exhibit === 1 ) {
        const rear = Math.cos( yaw - front.yaw ) < 0;
        target.yaw = nearestYaw( yaw, front.yaw + ( rear ? Math.PI : 0 ) );
    }
    const [ side, end ] = visibleWalls( target.yaw );
    if ( id === 'news' && side === 'east' && end === 'south' ) {
        // Keep both wall markers clear of the wide display stand.
        target.yaw = nearestYaw( yaw, opposite.yaw );
    }
    const [ x, y, z ] = points( id, target.yaw )[ exhibit ];
    target.x = 0.48 * x;
    target.y += 0.35 * ( y - 1 );
    target.z = 0.48 * z;
    // Look over the globe, the saddle surface and the easel to read the displays.
    const oppositeWall = ( exhibit === 0 && side === 'east' ) || ( exhibit === 2 && end === 'south' );
    if ( id === 'home' && exhibit === 0 ) {
        target.pitch = oppositeWall ? 0.8 : 0.64;
        target.y = oppositeWall ? 2.2 : 1.82;
        if ( oppositeWall ) target.zoom = 1.68;
    } else if ( oppositeWall ) {
        target.y = 2;
        target.zoom = 1.4;
        if ( [ 'home', 'research', 'news' ].includes( id ) ) target.pitch = 0.71;
    }
    return target;
}

// Orthographic projection also works before WebGL starts or when it is unavailable.
export function markers( positions, view, { width, visibleHeight } ) {
    const { yaw, pitch, zoom, x, y, z } = view;
    const pixels = scale( width, visibleHeight, pitch ) * zoom;
    const right = Math.cos( yaw );
    const forward = Math.sin( yaw );
    const gap = 46;
    const edge = 24;
    const pins = positions.map( ( [ u, v, w ] ) => {
        const left = width / 2 + pixels * ( ( u - x ) * right - ( w - z ) * forward );
        const depth = ( u - x ) * forward + ( w - z ) * right;
        const up = ( v - y ) * Math.cos( pitch ) - depth * Math.sin( pitch );
        return [
            clamp( left, edge, width - edge ),
            clamp( visibleHeight / 2 - pixels * up, edge, visibleHeight - edge ),
        ];
    } );
    // Their left-to-right order changes as the camera turns. Only move targets
    // that compete for the same space, keeping all three reachable at the edges.
    const ordered = [ ...pins ].sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
    for ( const [ i, pin ] of ordered.entries() ) {
        for ( const earlier of ordered.slice( 0, i ) ) {
            if ( Math.abs( pin[ 1 ] - earlier[ 1 ] ) < gap ) pin[ 0 ] = Math.max( pin[ 0 ], earlier[ 0 ] + gap );
        }
    }
    for ( const [ i, pin ] of ordered.reverse().entries() ) {
        pin[ 0 ] = Math.min( pin[ 0 ], width - edge );
        for ( const later of ordered.slice( 0, i ) ) {
            if ( Math.abs( pin[ 1 ] - later[ 1 ] ) < gap ) pin[ 0 ] = Math.min( pin[ 0 ], later[ 0 ] - gap );
        }
    }
    return pins;
}
