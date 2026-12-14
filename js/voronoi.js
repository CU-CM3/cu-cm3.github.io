import { cellAt, dot, nearestCell, sphereMesh } from './sphere-mesh.js';

// Consecutive visible arcs meet at a vertex. A gap between them lies on the horizon.
function joinBoundary( ctx, contour, x, y ) {
    if ( !contour.last ) {
        contour.first = [ x, y ];
        ctx.moveTo( x, y );
        return;
    }
    const [ a, b ] = contour.last;
    if ( Math.hypot( x - a, y - b ) < 1e-8 ) return;
    const start = Math.atan2( b, a );
    const end = Math.atan2( y, x );
    ctx.arc( 0, 0, 1, start, end, Math.sin( end - start ) < 0 );
}

function traceBoundary( ctx, axes, edge, contour, reverse ) {
    const mz = dot( axes[ 2 ], edge.m );
    const dz = dot( axes[ 2 ], edge.d );
    let { from, to } = edge;
    // Clip the rotated arc at the visible hemisphere before orthographic projection.
    if ( dz > 0 ) from = Math.max( from, -mz / dz );
    else if ( dz < 0 ) to = Math.min( to, -mz / dz );
    else if ( mz < 0 ) return;
    if ( from >= to ) return;
    if ( reverse ) [ from, to ] = [ to, from ];
    const mx = dot( axes[ 0 ], edge.m );
    const my = dot( axes[ 1 ], edge.m );
    const dx = dot( axes[ 0 ], edge.d );
    const dy = dot( axes[ 1 ], edge.d );
    for ( let step = 0; step <= 6; step++ ) {
        const t = from + ( ( to - from ) * step ) / 6;
        // m and d are orthogonal unit vectors. No temporary 3D point is needed.
        const length = Math.sqrt( 1 + t * t );
        const x = ( mx + t * dx ) / length;
        const y = ( my + t * dy ) / length;
        if ( step === 0 && contour ) joinBoundary( ctx, contour, x, -y );
        else if ( step === 0 ) ctx.moveTo( x, -y );
        else ctx.lineTo( x, -y );
        if ( contour && step === 6 ) contour.last = [ x, -y ];
    }
}

function drawCell( ctx, axes, cell, pinned, radius ) {
    const contour = {};
    ctx.beginPath();
    for ( const { edge, reverse } of cell.outline ) traceBoundary( ctx, axes, edge, contour, reverse );
    if ( !contour.first ) return;
    joinBoundary( ctx, contour, ...contour.first );
    ctx.closePath();
    ctx.fillStyle = pinned ? '#135ca7' : '#388fdb66';
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3 / radius;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.lineWidth = 1.5 / radius;
    ctx.strokeStyle = '#104376';
    ctx.stroke();
}

function draw( ctx, { sites, edges }, axes, displaySize, cell, pinned ) {
    const displayRadius = 0.49 * displaySize;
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
    // Preserve fine edges and dots when the figure shrinks beside the mobile controls.
    ctx.lineWidth = Math.max( 1 / 176, 0.85 / displayRadius );
    ctx.strokeStyle = '#306b9f';
    ctx.stroke();
    ctx.clip();
    ctx.beginPath();
    for ( const edge of edges ) traceBoundary( ctx, axes, edge );
    ctx.stroke();
    if ( cell ) drawCell( ctx, axes, cell, pinned, displayRadius );
    const dotSize = Math.max( 2 / 176, 1.3 / displayRadius );
    for ( let i = 0; i < sites.length; i++ ) {
        const site = sites[ i ];
        const z = dot( axes[ 2 ], site );
        if ( z <= 0 ) continue;
        const x = dot( axes[ 0 ], site );
        const y = dot( axes[ 1 ], site );
        const active = i === cell?.index;
        const radius = active ? 1.9 * dotSize : dotSize;
        ctx.fillStyle = active && pinned ? '#fff' : '#164c7c';
        ctx.beginPath();
        ctx.ellipse( x, -y, radius * z, radius, Math.atan2( -y, x ), 0, 2 * Math.PI );
        ctx.fill();
        if ( pinned && cell.neighbors.has( i ) ) {
            ctx.beginPath();
            ctx.arc( x, -y, 2.2 * dotSize, 0, 2 * Math.PI );
            ctx.stroke();
        }
    }
    ctx.restore();
}

function initialAxes() {
    return [
        [ 1, 0, 0 ],
        [ 0, 1, 0 ],
        [ 0, 0, 1 ],
    ];
}

export function attachVoronoiSphere( canvas, onSelect ) {
    let ctx;
    try {
        ctx = canvas.getContext( '2d' );
    } catch {
        return null;
    }
    if ( !ctx ) return null;

    let axes = initialAxes();
    let selection = null;
    let preview = null;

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
    let size = 0;
    let visible = !( 'IntersectionObserver' in window );
    function requestFrame() {
        if ( frame === null && visible && !document.hidden ) frame = requestAnimationFrame( render );
    }
    function render( now ) {
        frame = null;
        // Size the drawing buffer from the layout, independent of the hover effect.
        size = canvas.clientWidth;
        if ( !size ) return;
        const pixels = Math.min( 1152, Math.round( size * Math.max( 2, devicePixelRatio ) ) );
        if ( canvas.width !== pixels ) canvas.width = canvas.height = pixels;
        if ( spin ) {
            const elapsed = Math.max( 0, now - spin.time );
            if ( reducedMotion.matches || document.querySelector( 'dialog[open]' ) ) spin = null;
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
        draw( ctx, sphereMesh(), axes, size, selection || preview, Boolean( selection ) );
        if ( spin ) requestFrame();
    }

    let drag;
    function hit( event ) {
        // Include the CSS enlargement when translating a pointer to a point on the sphere.
        const rect = canvas.getBoundingClientRect();
        const x = ( ( event.clientX - rect.left ) / rect.width - 0.5 ) / 0.49;
        const y = ( 0.5 - ( event.clientY - rect.top ) / rect.height ) / 0.49;
        return nearestCell( axes, x, y );
    }
    function highlight( index ) {
        if ( selection || ( preview?.index ?? null ) === index ) return;
        preview = cellAt( index );
        requestFrame();
    }
    function select( index ) {
        spin = null;
        preview = null;
        selection = selection?.index === index ? null : cellAt( index );
        onSelect?.(
            selection && { number: selection.index + 1, neighbors: selection.neighbors.size },
        );
        requestFrame();
    }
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
            moved: false,
            rotating: event.pointerType !== 'touch',
        };
    }
    function moveDrag( event ) {
        if ( !drag && !spin && !selection && event.pointerType !== 'touch' ) {
            highlight( hit( event ) );
            return;
        }
        if ( event.pointerId !== drag?.id || !size ) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if ( !dx && !dy ) return;
        if ( !drag.moved && Math.hypot( dx, dy ) < 5 ) return;
        drag.moved = true;
        preview = null;
        // Leave an initial vertical touch gesture to the page scroll.
        if ( !drag.rotating ) {
            if ( Math.abs( dx ) < 6 || Math.abs( dx ) <= Math.abs( dy ) ) return;
            drag.rotating = true;
        }
        const radians = Math.PI / size;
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
        if ( !drag.moved ) {
            drag = null;
            select( hit( event ) );
            return;
        }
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
        highlight( canvas.matches( ':focus-visible' ) ? nearestCell( axes, 0, 0 ) : null );
        requestFrame();
    }
    function reset() {
        if ( events.signal.aborted ) return;
        stopDrag();
        axes = initialAxes();
        select( null );
    }
    function handleKey( event ) {
        if ( event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ) return;
        if ( event.key === 'Home' ) reset();
        else if ( event.key === 'Escape' && selection ) select( null );
        else if ( event.key === 'Enter' || event.key === ' ' ) {
            if ( !event.repeat ) select( nearestCell( axes, 0, 0 ) );
        } else if ( Object.hasOwn( turns, event.key ) ) turn( event.key );
        else return;
        event.preventDefault();
    }
    function stopMotion() {
        spin = null;
        preview = null;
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
    const layout = new ResizeObserver( () => {
        if ( canvas.clientWidth !== size ) requestFrame();
    } );
    layout.observe( canvas );
    let viewport;
    if ( visible ) requestFrame();
    else {
        viewport = new IntersectionObserver( ( [ entry ] ) => {
            visible = entry.isIntersecting;
            if ( visible ) requestFrame();
            else stopMotion();
        } );
        viewport.observe( canvas );
    }
    canvas.addEventListener( 'pointerdown', startDrag, { signal } );
    canvas.addEventListener( 'pointermove', moveDrag, { signal } );
    canvas.addEventListener( 'pointerup', finishDrag, { signal } );
    canvas.addEventListener( 'pointercancel', cancelDrag, { signal } );
    canvas.addEventListener( 'lostpointercapture', cancelDrag, { signal } );
    canvas.addEventListener( 'pointerleave', () => highlight( null ), { signal } );
    canvas.addEventListener( 'blur', () => highlight( null ), { signal } );
    canvas.addEventListener(
        'click',
        ( event ) => {
            // Assistive technology can activate the canvas without a pointer sequence.
            if ( !event.detail ) select( nearestCell( axes, 0, 0 ) );
        },
        { signal },
    );
    canvas.addEventListener( 'keydown', handleKey, { signal } );
    document.addEventListener( 'visibilitychange', visibilityChanged, { signal } );
    reducedMotion.addEventListener( 'change', motionPreferenceChanged, { signal } );
    function destroy() {
        events.abort();
        layout.disconnect();
        viewport?.disconnect();
        stopMotion();
    }
    return { turn, reset, destroy };
}
