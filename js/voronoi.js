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
const dot = ( a, b ) => a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] + a[ 2 ] * b[ 2 ];

function boundary( sites, a, b ) {
    // On the spherical bisector every candidate point is the normalization of m + t*d.
    // A third generator c bounds the edge by (m + t*d)·c <= m·a, since d·a = 0.
    const m = unit( a[ 0 ] + b[ 0 ], a[ 1 ] + b[ 1 ], a[ 2 ] + b[ 2 ] );
    const d = unit( a[ 1 ] * b[ 2 ] - a[ 2 ] * b[ 1 ], a[ 2 ] * b[ 0 ] - a[ 0 ] * b[ 2 ], a[ 0 ] * b[ 1 ] - a[ 1 ] * b[ 0 ] );
    const level = dot( m, a );
    let from = -Infinity;
    let to = Infinity;
    for ( const c of sites ) {
        if ( c === a || c === b ) continue;
        const intercept = level - dot( m, c );
        const slope = dot( d, c );
        if ( Math.abs( slope ) < 1e-12 ) {
            if ( intercept < 0 ) return;
        } else if ( slope > 0 ) to = Math.min( to, intercept / slope );
        else from = Math.max( from, intercept / slope );
        if ( from >= to ) return;
    }
    return { m, d, from, to };
}

function traceBoundary( ctx, axes, edge ) {
    const m = axes.map( ( axis ) => dot( axis, edge.m ) );
    const d = axes.map( ( axis ) => dot( axis, edge.d ) );
    let { from, to } = edge;
    // Clip the rotated arc at the visible hemisphere before orthographic projection.
    if ( d[ 2 ] > 0 ) from = Math.max( from, -m[ 2 ] / d[ 2 ] );
    else if ( d[ 2 ] < 0 ) to = Math.min( to, -m[ 2 ] / d[ 2 ] );
    else if ( m[ 2 ] < 0 ) return;
    if ( from >= to ) return;
    for ( let step = 0; step <= 6; step++ ) {
        const t = from + ( ( to - from ) * step ) / 6;
        const [ x, y ] = unit( m[ 0 ] + t * d[ 0 ], m[ 1 ] + t * d[ 1 ], m[ 2 ] + t * d[ 2 ] );
        if ( step === 0 ) ctx.moveTo( x, -y );
        else ctx.lineTo( x, -y );
    }
}

function draw( ctx, sites, edges, axes ) {
    const radius = 176;
    const { width, height } = ctx.canvas;
    const scale = 0.49 * Math.min( width, height );
    ctx.save();
    ctx.clearRect( 0, 0, width, height );
    ctx.translate( width / 2, height / 2 );
    ctx.scale( scale, scale );
    const light = ctx.createRadialGradient( -0.47, -0.46, 0, -0.18, -0.2, 1.25 );
    light.addColorStop( 0, '#f3fbff' );
    light.addColorStop( 0.45, '#c4e4fb' );
    light.addColorStop( 0.8, '#77b3e2' );
    light.addColorStop( 1, '#3473a8' );
    ctx.beginPath();
    ctx.arc( 0, 0, 1, 0, 2 * Math.PI );
    ctx.fillStyle = light;
    ctx.fill();
    const rim = ctx.createRadialGradient( 0, 0, 0.68, 0, 0, 1 );
    rim.addColorStop( 0, 'rgba(18, 65, 117, 0)' );
    rim.addColorStop( 1, 'rgba(18, 65, 117, 0.2)' );
    ctx.fillStyle = rim;
    ctx.fill();
    ctx.lineWidth = 1 / radius;
    ctx.strokeStyle = '#306b9f';
    ctx.stroke();
    ctx.beginPath();
    for ( const edge of edges ) traceBoundary( ctx, axes, edge );
    ctx.stroke();
    ctx.fillStyle = '#164c7c';
    for ( const site of sites ) {
        const [ x, y, z ] = axes.map( ( axis ) => dot( axis, site ) );
        if ( z <= 0 ) continue;
        ctx.beginPath();
        ctx.ellipse( x, -y, ( 2 * z ) / radius, 2 / radius, Math.atan2( -y, x ), 0, 2 * Math.PI );
        ctx.fill();
    }
    ctx.restore();
}

let mesh;
function sphereMesh() {
    if ( mesh ) return mesh;
    const sites = generators( 128 );
    const edges = [];
    for ( let i = 0; i < sites.length; i++ ) {
        for ( let j = i + 1; j < sites.length; j++ ) {
            const edge = boundary( sites, sites[ i ], sites[ j ] );
            if ( edge ) edges.push( edge );
        }
    }
    mesh = { sites, edges };
    return mesh;
}

function initialAxes() {
    return [
        [ 1, 0, 0 ],
        [ 0, 1, 0 ],
        [ 0, 0, 1 ],
    ];
}

export function attachVoronoiSphere( canvas ) {
    let ctx;
    try {
        ctx = canvas.getContext( '2d' );
    } catch {
        return null;
    }
    if ( !ctx ) return null;

    const { sites, edges } = sphereMesh();
    let axes = initialAxes();
    draw( ctx, sites, edges, axes );

    function rotate( yaw, pitch ) {
        const [ right, up, front ] = axes;
        const cy = Math.cos( yaw ),
            sy = Math.sin( yaw );
        const cp = Math.cos( pitch ),
            sp = Math.sin( pitch );
        // Turn about the screen axes so the mesh follows the drag in every orientation.
        for ( let i = 0; i < 3; i++ ) {
            const z = front[ i ] * cy - right[ i ] * sy;
            right[ i ] = right[ i ] * cy + front[ i ] * sy;
            front[ i ] = up[ i ] * sp + z * cp;
            up[ i ] = up[ i ] * cp - z * sp;
        }
    }

    const reducedMotion = window.matchMedia( '(prefers-reduced-motion: reduce)' );
    const frictionTime = 460; // Milliseconds for spin speed to fall to 1/e.
    const minSpeed = 0.00005; // Radians per millisecond.
    const events = new AbortController();
    let spin;
    let frame = null;
    function requestFrame() {
        if ( frame === null && !document.hidden ) frame = requestAnimationFrame( render );
    }
    function render( now ) {
        frame = null;
        if ( spin ) {
            const elapsed = Math.max( 0, now - spin.time );
            if ( reducedMotion.matches ) spin = null;
            else {
                const decay = Math.exp( -elapsed / frictionTime );
                const travel = frictionTime * ( 1 - decay );
                rotate( spin.yaw * travel, spin.pitch * travel );
                spin.yaw *= decay;
                spin.pitch *= decay;
                spin.time = Math.max( now, spin.time );
                if ( Math.hypot( spin.yaw, spin.pitch ) < minSpeed ) spin = null;
            }
        }
        draw( ctx, sites, edges, axes );
        if ( spin ) requestFrame();
    }

    let drag;
    function startDrag( event ) {
        if ( !event.isPrimary || event.button !== 0 || drag ) return;
        spin = null;
        canvas.setPointerCapture( event.pointerId );
        canvas.focus( { preventScroll: true } );
        drag = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            time: event.timeStamp,
            yaw: 0,
            pitch: 0,
            rotating: event.pointerType !== 'touch',
        };
    }
    function moveDrag( event ) {
        if ( event.pointerId !== drag?.id ) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if ( !dx && !dy ) return;
        // Leave an initial vertical touch gesture to the page scroll.
        if ( !drag.rotating ) {
            if ( Math.abs( dx ) < 6 || Math.abs( dx ) <= Math.abs( dy ) ) return;
            drag.rotating = true;
        }
        const radians = Math.PI / canvas.getBoundingClientRect().width;
        const yaw = dx * radians;
        const pitch = dy * radians;
        const elapsed = Math.max( 1, event.timeStamp - drag.time );
        const weight = 1 - Math.exp( -elapsed / 35 );
        drag.yaw += weight * ( yaw / elapsed - drag.yaw );
        drag.pitch += weight * ( pitch / elapsed - drag.pitch );
        drag.x = event.clientX;
        drag.y = event.clientY;
        drag.time = event.timeStamp;
        rotate( yaw, pitch );
        requestFrame();
    }
    function finishDrag( event ) {
        if ( event.pointerId !== drag?.id ) return;
        moveDrag( event );
        const speed = Math.hypot( drag.yaw, drag.pitch );
        const idle = Math.max( 0, event.timeStamp - drag.time );
        const releaseSpeed = Math.min( speed, 0.012 ) * Math.exp( -Math.max( 0, idle - 40 ) / 55 );
        if ( !reducedMotion.matches && idle < 300 && releaseSpeed > minSpeed ) {
            const scale = releaseSpeed / speed;
            spin = { yaw: drag.yaw * scale, pitch: drag.pitch * scale, time: performance.now() };
            requestFrame();
        }
        drag = null;
    }
    function cancelDrag( event ) {
        if ( event.pointerId === drag?.id ) drag = null;
    }
    function stopDrag() {
        if ( drag && canvas.hasPointerCapture( drag.id ) ) canvas.releasePointerCapture( drag.id );
        drag = null;
    }
    const step = Math.PI / 12;
    const turns = {
        ArrowLeft: [ -step, 0 ],
        ArrowRight: [ step, 0 ],
        ArrowUp: [ 0, -step ],
        ArrowDown: [ 0, step ],
    };
    function turn( key ) {
        if ( events.signal.aborted || !Object.hasOwn( turns, key ) ) return;
        stopDrag();
        spin = null;
        rotate( ...turns[ key ] );
        requestFrame();
    }
    function reset() {
        if ( events.signal.aborted ) return;
        stopDrag();
        spin = null;
        axes = initialAxes();
        requestFrame();
    }
    function handleKey( event ) {
        if ( event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ) return;
        if ( event.key === 'Home' ) reset();
        else if ( Object.hasOwn( turns, event.key ) ) turn( event.key );
        else return;
        event.preventDefault();
    }
    function stopMotion() {
        spin = null;
        stopDrag();
        if ( frame !== null ) cancelAnimationFrame( frame );
        frame = null;
    }
    function visibilityChanged() {
        if ( document.hidden ) stopMotion();
        else requestFrame();
    }
    function motionPreferenceChanged() {
        if ( reducedMotion.matches ) spin = null;
    }
    const { signal } = events;
    canvas.addEventListener( 'pointerdown', startDrag, { signal } );
    canvas.addEventListener( 'pointermove', moveDrag, { signal } );
    canvas.addEventListener( 'pointerup', finishDrag, { signal } );
    canvas.addEventListener( 'pointercancel', cancelDrag, { signal } );
    canvas.addEventListener( 'lostpointercapture', cancelDrag, { signal } );
    canvas.addEventListener( 'keydown', handleKey, { signal } );
    document.addEventListener( 'visibilitychange', visibilityChanged, { signal } );
    reducedMotion.addEventListener( 'change', motionPreferenceChanged, { signal } );
    function destroy() {
        events.abort();
        stopMotion();
    }
    return { turn, reset, destroy };
}
