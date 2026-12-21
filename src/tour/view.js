import office from './office-plan.json' with { type: 'json' };

// The still previews and the live camera share one frame and one set of exhibit positions.
export const front = { yaw: Math.PI / 4, pitch: 0.51, zoom: 1, x: 0, y: 1.65, z: 0 };
export const opposite = { ...front, yaw: front.yaw + Math.PI };
export const clamp = ( value, min, max ) => Math.max( min, Math.min( max, value ) );
export const maxZoom = 5;
export const limitPitch = ( pitch ) => clamp( pitch, 0.24, 1.36 );
// Two half steps from 2× can leave 1.0000000000000002. Finish exactly at
// either stop so the camera and the disabled zoom button agree.
export function limitZoom( zoom ) {
    if ( zoom <= front.zoom + 1e-10 ) return front.zoom;
    if ( zoom >= maxZoom - 1e-10 ) return maxZoom;
    return zoom;
}
export const quarterTurn = Math.PI / 2;
export const wallHeight = 3.78;
// The editor measures in centimeters. Turn its plan a quarter turn so
// the tour opens on the same glass door and standing desk as the editor.
export const officeUnit = wallHeight / office.room.h;

// Inside dimensions in centimeters. Keep the same real scale for the
// office, the lab and the lecture hall, including the people and furniture.
function floorPlan( width, depth ) {
    return { side: ( width * officeUnit ) / 2, end: ( depth * officeUnit ) / 2 };
}

// Positions of the main sides and the size, bottom and corner radius
// of each plinth. The still views use the same dimensions.
export const layout = {
    home: { side: 3, end: 3 },
    research: floorPlan( 900, 700 ),
    people: { side: 3.48, end: 3.32, footprint: [ 9.83, 8.39, -0.436, Infinity ] },
    publications: { side: 3.54, end: 3.54, footprint: [ 7.41, 7.41, -0.441, Infinity ] },
    news: { side: 3.734, end: 3.184, footprint: [ 7.306, 6.202, -0.438, 0.42 ] },
    seminars: floorPlan( 760, 800 ),
    contact: floorPlan( office.room.d, office.room.w ),
};

// Fit the full diagonal through a turn. The previews use a 663 × 598 frame.
// The camera, pins and pointer gestures all use the same pixels per unit.
export function scale( width, height, pitch, id ) {
    const plan = layout[ id ];
    const diagonal =
        plan && !plan.footprint ? 2 * Math.hypot( plan.side + 0.21, plan.end + 0.21 ) : 0;
    const span = Math.max( 10.2, diagonal + 0.48 );
    const rise = ( span - 0.24 ) * Math.sin( pitch ) + 4.25 * Math.cos( pitch ) + 0.44;
    return Math.min( width / span, height / Math.max( span * ( 598 / 663 ), rise ) );
}

// The guide uses the two main faces even when the cutaway shows the edge
// of a third wall. Allow for rounding after several turns in either direction.
export const corners = [
    { name: 'room', walls: [ 'west', 'north' ], pose: front },
    { name: 'right', walls: [ 'west', 'south' ], pose: { ...front, yaw: front.yaw + quarterTurn } },
    { name: 'back', walls: [ 'east', 'south' ], pose: opposite },
    { name: 'left', walls: [ 'east', 'north' ], pose: { ...front, yaw: front.yaw - quarterTurn } },
];

export function cornerAt( yaw ) {
    const quadrant = Math.floor( yaw / quarterTurn + 1e-10 );
    return corners[ ( ( quadrant % 4 ) + 4 ) % 4 ];
}

export function visibleWalls( yaw ) {
    return cornerAt( yaw ).walls;
}

// A still has no depth buffer. Use the same sight lines as the live camera.
// The center monitor faces the desk chair. The library and shelves
// block the center of their displays only from the back.
export function stillOcclusion( id, yaw ) {
    const { name } = cornerAt( yaw );
    if ( id === 'news' ) return [ false, name === 'back' || name === 'right', false ];
    return [ false, name === 'back' && ( id === 'people' || id === 'publications' ), false ];
}

// Move the focal point along the two screen axes, independently of the
// compass direction.
function translate( pose, right, up ) {
    const { yaw, pitch, x, y, z } = pose;
    const v = up * Math.sin( pitch );
    return {
        ...pose,
        x: x + right * Math.cos( yaw ) - v * Math.sin( yaw ),
        y: y + up * Math.cos( pitch ),
        z: z - right * Math.sin( yaw ) - v * Math.cos( yaw ),
    };
}

// A point on the viewing ray projects to the same pixel at any depth.
// At an edge, move the pivot onto the surface beneath the new center.
// Clamping each axis separately here would move the image under a pinch.
export function limitPivot( pose, id, surface ) {
    const { side, end, footprint } = layout[ id ];
    const dx = footprint ? footprint[ 0 ] / 2 : side;
    const dz = footprint ? footprint[ 1 ] / 2 : end;
    const x = clamp( pose.x, -dx, dx );
    const y = clamp( pose.y, 0, 4 );
    const z = clamp( pose.z, -dz, dz );
    if ( pose.x === x && pose.y === y && pose.z === z ) return pose;
    if ( surface ) return { ...pose, x: surface.x, y: surface.y, z: surface.z };
    return { ...pose, x, y, z };
}

export function pan( pose, right, up, id ) {
    const step = 0.95 / pose.zoom;
    return limitPivot( translate( pose, right * step, up * step ), id );
}

// A point under the cursor or between the fingers stays there as the view
// changes scale. Measure both offsets from the center above the controls.
export function reframe( pose, size, zoom, from, to = from ) {
    const pixels = scale( size.width, size.visibleHeight, pose.pitch, size.id );
    const dx = ( from.x / pose.zoom - to.x / zoom ) / pixels;
    const dy = ( to.y / zoom - from.y / pose.zoom ) / pixels;
    return { ...translate( pose, dx, dy ), zoom };
}

export function nearestYaw( yaw, target ) {
    return yaw + Math.atan2( Math.sin( target - yaw ), Math.cos( target - yaw ) );
}

// Numbers belong to exhibits. The two faces of a sign have distinct IDs.
// Each viewpoint contains a fixed pin followed by a fixed camera target
// (x, y, z, magnification, elevation and bearing, in world coordinates).
const views = {
    home: [
        [
            [ -2.335, 0.72, 1.301 ],
            [ -2.82, 1.98, -0.1, 2.265, 0.443, 1.309 ],
        ],
        [
            [ 0.154, 0.731, 1.197 ],
            [ 0.19, 1.29, 0.33, 4.65, 0.48, 0.67 ],
        ],
        [
            [ -0.87, 1.503, -2.84 ],
            [ -0.87, 2.39, -2.85, 2.25, 0.3, 0.28 ],
        ],
        [
            [ 2.976, 1.06, -0.39 ],
            [ 2.976, 2.28, 0, 2.8, 0.352, -1.408 ],
        ],
        [
            [ 1.36, 0.91, 2.71 ],
            [ 1.36, 2.02, 2.78, 2.16, 0.39, 2.84 ],
        ],
    ],
    research: [
        [
            [ -5.948, 1.215, -0.454 ],
            [ -5.96, 2.129, -0.454, 3.649, 0.676, 1.469 ],
        ],
        [
            [ 0.006, 1.097, 1.35 ],
            // Look down more steeply than the steepest tangent so neither
            // lobe can hide the far half of a section through the saddle.
            [ -0.328, 1.973, 0.405, 3.945, 1.131, front.yaw ],
        ],
        [
            [ 2.435, 1.222, -4.649 ],
            [ 2.466, 2.178, -4.234, 3.03, 0.414, 0.442 ],
        ],
        [
            [ 5.96, 0.94, -1.21 ],
            [ 6.056, 2.128, -1.608, 3.55, 0.52, -1.724 ],
        ],
        [
            // Put the pin under the left half of the print, clear of the cut.
            [ 2.39, 1.319, 4.557 ],
            [ 1.95, 2, 4.04, 4.5, 0.555, 3.042 ],
        ],
    ],
    people: [
        [
            [ -1.853, 0.193, 1.846 ],
            [ -3.22, 1.656, 0.713, 2.15, 0.506, 1.216 ],
        ],
        [
            [ 1.02, 0.043, 2.042 ],
            [ 0.445, 0.911, 0.83, 2.813, 0.403, 0.91 ],
        ],
        [
            [ 1.36, 0.324, -1.38 ],
            [ 1.046, 0.92, -1.583, 2.84, 0.446, 0.765 ],
        ],
        [
            [ -3.687, 0.639, 0.713 ],
            [ -3.664, 1.802, 0.713, 2.23, 0.306, -1.764 ],
        ],
        [
            [ 0, 0.482, -3.95 ],
            [ 0, 1.504, -3.967, 2.32, 0.294, 3.38 ],
        ],
    ],
    publications: [
        [
            [ -2.43, 1.061, 0.16 ],
            [ -2.871, 1.581, 0, 1.92, 0.323, 1.313 ],
        ],
        [
            [ 1.073, 0.994, 1.11 ],
            [ 0.5, 1.192, 0.466, 2.89, 0.873, 0.225 ],
        ],
        [
            [ 0.962, 0.653, -2.789 ],
            [ 1.032, 1.952, -3.021, 2.267, 0.333, -0.208 ],
        ],
        [
            [ -3.684, 0.564, 0.975 ],
            [ -3.536, 1.877, 0.923, 2.097, 0.303, -1.328 ],
        ],
        [
            [ 1.167, 0.741, -3.404 ],
            [ 1.141, 1.879, -3.407, 2.73, 0.31, 2.702 ],
        ],
    ],
    news: [
        [
            [ -2.536, 1.692, 1.62 ],
            [ -2.799, 2.375, 1.62, 5, 0.28, 1.507 ],
        ],
        [
            [ -2.238, 1.167, -0.649 ],
            [ -2.238, 1.925, -0.807, 5, 0.322, 0.65 ],
        ],
        [
            [ -0.401, 1.263, -0.731 ],
            [ -0.641, 1.927, -0.807, 5, 0.27, 0.123 ],
        ],
        [
            [ 1.202, 1.423, -0.438 ],
            [ 1.272, 2.17, -0.474, 4.765, 0.386, -0.924 ],
        ],
        [
            [ 2.042, 1.045, -1.595 ],
            [ 2.299, 2.142, -1.587, 3.878, 0.292, 3.425 ],
        ],
    ],
    seminars: [
        [
            [ -5.052, 0.964, 0.43 ],
            [ -5.09, 2.14, 0.43, 3.56, 0.487, 1.437 ],
        ],
        [
            [ -2.692, 1.708, -3.408 ],
            [ -2.78, 1.58, -3.771, 4.19, 0.528, 0.658 ],
        ],
        [
            [ 0.61, 0.419, -5.202 ],
            [ 0.61, 2.016, -5.35, 2.79, 0.332, 0.183 ],
        ],
        [
            [ 5.01, 0.94, 0.36 ],
            [ 5.08, 2.22, 0.36, 3.315, 0.422, -1.393 ],
        ],
        [
            [ 2.98, 0.897, 5.212 ],
            [ 2.98, 2.19, 5.365, 4.52, 0.406, 3.461 ],
        ],
    ],
    contact: [
        [
            [ -2.502, 2.291, 0.91 ],
            [ -2.5, 2.672, 0.91, 3.68, 0.305, 1.406 ],
        ],
        [
            [ 0.128, 1.065, -0.566 ],
            [ 0.051, 1.128, -0.864, 5, 0.923, 0.135 ],
        ],
        [
            [ 0.075, 1.215, -3.274 ],
            [ 0.07, 2.068, -3.287, 3.84, 0.376, 0.255 ],
        ],
        [
            [ 2.528, 1.629, 2.334 ],
            [ 2.535, 2.294, 2.335, 4.84, 0.277, -1.732 ],
        ],
        [
            [ 0.935, 1.035, 2.585 ],
            [ 0.98, 1.409, 2.667, 4.31, 0.38, 3.56 ],
        ],
    ],
};

// The side and end positions of a three-point view can show either face.
// The guide, photo viewer and raycaster always use the five permanent IDs.
export function exhibitsAt( yaw ) {
    const [ side, end ] = visibleWalls( yaw );
    return [ side === 'west' ? 0 : 3, 1, end === 'north' ? 2 : 4 ];
}

// At a grazing angle the number can cover the full width of a display.
// Let it go out of view before the number on the opposite face appears.
export function edgeOn( yaw, slot ) {
    if ( slot === 1 ) return false;
    return Math.abs( slot === 0 ? Math.sin( yaw ) : Math.cos( yaw ) ) < 0.135;
}

export function points( id, yaw = front.yaw ) {
    return exhibitsAt( yaw ).map( ( index ) => views[ id ][ index ][ 0 ] );
}

// Some news stories span more than one surface. Keep a selected photograph
// on its own monitor or board, even when the guide opens the same article.
function newsPhoto( index, photo ) {
    if ( index === 1 ) {
        if ( photo === 5 ) return [ 2.25, 2.176, -1.46, 3.92, 0.317, 0.42 ];
        return [ -2.8, 2.194, 0.45, 5, 0.313, 1.324 ];
    }
    if ( index === 2 ) return [ 1.377, 2.166, -0.5, 4.405, 0.305, 1.382 ];
}

export function focusExhibit( id, index, yaw, photo = 0 ) {
    const print = id === 'news' && photo ? newsPhoto( index, photo ) : null;
    const [ x, y, z, zoom, pitch, direction ] = print ?? views[ id ][ index ][ 1 ];
    return { x, y, z, zoom, pitch, yaw: nearestYaw( yaw, direction ) };
}

export function closeUp( id, slot, yaw ) {
    return focusExhibit( id, exhibitsAt( yaw )[ slot ], yaw );
}

// Orthographic projection also works before WebGL starts or when it is unavailable.
export function markers(
    positions,
    view,
    { width, visibleHeight, id },
    { blocked = [], clip = false } = {},
) {
    const { yaw, pitch, zoom, x, y, z } = view;
    const pixels = scale( width, visibleHeight, pitch, id ) * zoom;
    const right = Math.cos( yaw );
    const forward = Math.sin( yaw );
    const gap = 46;
    const edge = 24;
    const pins = positions.map( ( [ u, v, w ], i ) => {
        if ( blocked[ i ] ) return null;
        const left = width / 2 + pixels * ( ( u - x ) * right - ( w - z ) * forward );
        const depth = ( u - x ) * forward + ( w - z ) * right;
        const up = ( v - y ) * Math.cos( pitch ) - depth * Math.sin( pitch );
        const top = visibleHeight / 2 - pixels * up;
        if (
            clip &&
            ( left <= edge || left >= width - edge || top <= edge || top >= visibleHeight - edge )
        )
            return null;
        return [ clamp( left, edge, width - edge ), clamp( top, edge, visibleHeight - edge ) ];
    } );
    // An occluded or off-screen pin must not push a visible one away from
    // its object. Divide the distance between nearby targets on small screens.
    const ordered = pins.filter( Boolean ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
    for ( const [ i, pin ] of ordered.entries() ) {
        for ( const earlier of ordered.slice( 0, i ) ) {
            if ( Math.abs( pin[ 1 ] - earlier[ 1 ] ) >= gap ) continue;
            const shift = clamp( ( earlier[ 0 ] + gap - pin[ 0 ] ) / 2, 0, earlier[ 0 ] - edge );
            earlier[ 0 ] -= shift;
            pin[ 0 ] += shift;
        }
    }
    // Resolve any remaining collisions at the edges or between three pins.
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
