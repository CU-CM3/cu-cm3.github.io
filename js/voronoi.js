import {
    cellDistances,
    clearMeshCache,
    closestSite,
    maxCells,
    minCells,
    nearestCell,
    shortestPath,
    visibleNeighbor,
    voronoiMesh,
} from './voronoi-mesh.js';
import { draw } from './draw-voronoi.js';
import { meshPath, meshShapes } from './mesh-shapes.js';
import { defaultCellCount, dot } from './sphere-mesh.js';

// Only committed cells belong in a link. Hover and keyboard previews are transient.
export function meshLink( shape, count, state ) {
    const query = new URLSearchParams( { mesh: shape.id, cells: count } );
    if ( state.selected ) query.set( 'start', state.selected.number );
    if ( state.tracing ) query.set( 'trace', '1' );
    if ( state.end ) query.set( 'end', state.end );
    if ( state.band != null ) query.set( 'distance', state.band );
    if ( state.view ) query.set( 'view', state.view.join( ',' ) );
    return meshPath + '?' + query;
}

export function meshSettings( hash = '' ) {
    const [ path, query ] = hash.split( '?' );
    const params = new URLSearchParams( path === meshPath ? query : '' );
    const shape = meshShapes.find( ( item ) => item.id === params.get( 'mesh' ) ) || meshShapes[ 0 ];
    function integer( key, min, max ) {
        const value = params.get( key );
        if ( !value || !/^\d+$/.test( value ) ) return null;
        const number = Number( value );
        return number >= min && number <= max ? number : null;
    }
    const count = integer( 'cells', minCells, maxCells ) ?? defaultCellCount;
    const start = integer( 'start', 1, count );
    const end = start && integer( 'end', 1, count );
    const tracing = Boolean( end ) || params.get( 'trace' ) === '1';
    const band = start && integer( 'distance', 0, count - 1 );
    const angles = params.get( 'view' )?.split( ',' );
    const view =
        angles?.length === 3 &&
        angles.every( ( angle ) => angle.trim() && Math.abs( Number( angle ) ) <= 3.141593 )
            ? angles.map( Number )
            : null;
    return { shape, count, start, end, tracing, band, view };
}

// Yaw and pitch locate the front axis. Roll describes the two screen axes around it.
function viewAngles( [ right, up, front ] ) {
    const yaw = Math.atan2( -front[ 0 ], front[ 2 ] );
    const pitch = Math.atan2( -front[ 1 ], Math.hypot( front[ 0 ], front[ 2 ] ) );
    const horizontal = [ Math.cos( yaw ), 0, Math.sin( yaw ) ];
    const roll = Math.atan2( -dot( up, horizontal ), dot( right, horizontal ) );
    return [ yaw, pitch, roll ].map( ( angle ) => Number( angle.toFixed( 6 ) ) );
}

const ramp = [
    '#ffb43e',
    '#ffe584',
    '#c4ec9c',
    '#8be4bb',
    '#52d0d1',
    '#37b2db',
    '#1c74ba',
    '#205eaf',
    '#24459b',
    '#253478',
    '#1b2254',
].map( ( color ) =>
    color
        .slice( 1 )
        .match( /../g )
        .map( ( hex ) => parseInt( hex, 16 ) ),
);

// Reserve amber for the selected cell. Sample the light and dark halves
// separately so the numbers keep their contrast under surface shading.
export function distanceColors( last ) {
    const middle = Math.ceil( last / 2 );
    return Array.from( { length: last + 1 }, ( _, step ) => {
        const light = step <= middle;
        let position = 0;
        if ( step > 0 && light ) position = 1 + ( 4 * ( step - 1 ) ) / Math.max( 1, middle - 1 );
        if ( !light ) position = 10 - ( 4 * ( last - step ) ) / Math.max( 1, last - middle - 1 );
        const left = Math.floor( position );
        const right = Math.ceil( position );
        const rgb = ramp[ left ].map( ( a, i ) =>
            Math.round( a + ( ramp[ right ][ i ] - a ) * ( position - left ) ),
        );
        return { fill: 'rgb(' + rgb.join( ',' ) + ')', ink: light ? '#071f39' : '#fff', rgb };
    } );
}

function fromSite( mesh, index, point = mesh.sites[ index ] ) {
    const { distances, previous } = cellDistances( mesh.neighbors, index );
    const colors = distanceColors( Math.max( ...distances ) );
    const counts = colors.map( () => 0 );
    for ( const distance of distances ) counts[ distance ]++;
    return { index, point, distances, previous, colors, counts };
}

function initialAxes() {
    return [
        [ 1, 0, 0 ],
        [ 0, 1, 0 ],
        [ 0, 0, 1 ],
    ];
}

export function attachVoronoiMesh( canvas, onChange, initial = meshSettings() ) {
    let ctx;
    try {
        ctx = canvas.getContext( '2d' );
    } catch {
        return null;
    }
    if ( !ctx || typeof Path2D === 'undefined' ) return null;

    let shape = initial.shape;
    let mesh = voronoiMesh( shape.id, initial.count );
    let requestedCount = mesh.sites.length;
    let axes;
    let view = initial.view;
    let turned = false;
    let selection = initial.start ? fromSite( mesh, initial.start - 1 ) : null;
    let preview = null;
    let tracing = initial.tracing;
    let target = initial.end
        ? { index: initial.end - 1, point: mesh.sites[ initial.end - 1 ] }
        : null;
    let path = null;
    let band =
        initial.band != null && initial.band < selection?.colors.length ? initial.band : null;
    let bandInView = true;

    function rotate( yaw, pitch ) {
        turned = true;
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

    function setView( [ yaw, pitch, roll = 0 ] ) {
        axes = initialAxes();
        rotate( yaw, pitch );
        const [ right, up ] = axes;
        const c = Math.cos( roll ),
            s = Math.sin( roll );
        axes[ 0 ] = right.map( ( value, i ) => c * value + s * up[ i ] );
        axes[ 1 ] = up.map( ( value, i ) => c * value - s * right[ i ] );
        turned = false;
    }

    const reducedMotion = window.matchMedia( '(prefers-reduced-motion: reduce)' );
    const frictionTime = 460; // Milliseconds for spin speed to fall to 1/e.
    const minSpeed = 0.00005; // Radians per millisecond.
    const events = new AbortController();
    let spin;
    let frame = null;
    let size = 0;
    let visible = typeof IntersectionObserver !== 'function';
    function requestFrame() {
        if ( frame === null && visible && !document.hidden && !events.signal.aborted ) {
            frame = requestAnimationFrame( render );
        }
    }
    function render( now ) {
        frame = null;
        // Size the drawing buffer from the layout, independent of the hover effect.
        size = canvas.clientWidth;
        if ( !size ) return;
        // Keep full-screen lines sharp. The curved surfaces also store depth and
        // cell IDs for each pixel, so cap their buffers sooner during rotation.
        const limit = mesh.curved ? 1536 : 2048;
        const pixels = Math.min( limit, Math.round( size * Math.max( 2, devicePixelRatio ) ) );
        if ( canvas.width !== pixels ) canvas.width = canvas.height = pixels;
        if ( requestedCount !== mesh.sites.length ) resizeMesh();
        if ( spin ) {
            const elapsed = Math.max( 0, now - spin.time );
            const dialog = document.querySelector( 'dialog[open]' );
            if ( reducedMotion.matches || ( dialog && !dialog.contains( canvas ) ) ) spin = null;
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
        const hasLabel = draw( ctx, mesh, axes, size, { selection, preview, path, band } );
        // A distant band can be entirely on the far side of the mesh.
        if ( band !== null && hasLabel !== bandInView ) {
            bandInView = hasLabel;
            report();
        }
        if ( spin ) requestFrame();
        else if ( turned && !drag ) report();
    }

    let drag;
    function hit( event ) {
        // Include the CSS enlargement when translating a pointer to the mesh.
        const rect = canvas.getBoundingClientRect();
        const x = ( ( event.clientX - rect.left ) / rect.width - 0.5 ) / 0.49;
        const y = ( 0.5 - ( event.clientY - rect.top ) / rect.height ) / 0.49;
        return nearestCell( mesh, axes, x, y );
    }
    function keyboardCell() {
        // When the center is inside the hole, aim just above it.
        return nearestCell( mesh, axes, 0, 0 ) ?? nearestCell( mesh, axes, 0, 0.55 );
    }
    function report() {
        if ( events.signal.aborted ) return;
        if ( turned ) {
            view = viewAngles( axes );
            turned = false;
        }
        const end = target?.index ?? preview;
        const distance = selection && end !== null ? selection.distances[ end ] : 0;
        const comparing = distance > 0 || target !== null;
        path = tracing && comparing ? shortestPath( selection.previous, end ) : null;
        onChange?.( {
            tracing,
            view,
            end: target && target.index + 1,
            band,
            bandInView,
            focused: preview !== null && canvas.matches( ':focus-visible' ) ? preview + 1 : null,
            selected: selection && {
                number: selection.index + 1,
                neighbors: mesh.neighbors[ selection.index ].size,
                colors: selection.colors,
                counts: selection.counts,
            },
            comparison: comparing ? { number: end + 1, distance, path } : null,
        } );
    }
    function update() {
        report();
        requestFrame();
    }
    function highlight( index ) {
        if ( preview === index ) return;
        preview = index;
        if ( selection || index === null || canvas.matches( ':focus-visible' ) ) update();
        else requestFrame();
    }
    function select( index, retainFocus = false ) {
        spin = null;
        preview = retainFocus ? index : null;
        band = null;
        if ( index === null || selection?.index === index ) {
            selection = null;
            target = null;
        } else if ( tracing && selection ) {
            target = index === target?.index ? null : { index, point: mesh.sites[ index ] };
        } else {
            selection = fromSite( mesh, index );
        }
        update();
    }
    function highlightDistance( distance ) {
        if ( !selection ) return;
        band = band === distance ? null : distance;
        bandInView = true;
        update();
    }
    function toggleTrace() {
        stopDrag();
        spin = null;
        target = null;
        preview = null;
        band = null;
        tracing = !tracing;
        update();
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
            // In full screen, vertical drags can turn the mesh without scrolling the paper.
            rotating: event.pointerType !== 'touch' || Boolean( canvas.closest( 'dialog[open]' ) ),
        };
    }
    function moveDrag( event ) {
        if ( !drag && !spin && target === null && event.pointerType !== 'touch' ) {
            highlight( hit( event ) );
            return;
        }
        if ( event.pointerId !== drag?.id || !size ) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if ( !dx && !dy ) return;
        if ( !drag.moved && Math.hypot( dx, dy ) < 5 ) return;
        drag.moved = true;
        highlight( null );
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
            const index = hit( event );
            if ( index !== null ) select( index );
            else highlight( null );
            return;
        }
        const speed = Math.hypot( drag.yaw, drag.pitch );
        const idle = Math.max( 0, event.timeStamp - drag.time );
        const releaseSpeed = Math.min( speed, 0.012 ) * Math.exp( -Math.max( 0, idle - 40 ) / 55 );
        if ( !reducedMotion.matches && idle < 300 && releaseSpeed > minSpeed ) {
            const scale = releaseSpeed / speed;
            spin = { yaw: drag.yaw * scale, pitch: drag.pitch * scale, time: performance.now() };
        }
        drag = null;
        requestFrame();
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
        highlight( canvas.matches( ':focus-visible' ) ? keyboardCell() : null );
        requestFrame();
    }
    function reset() {
        if ( events.signal.aborted ) return;
        stopDrag();
        view = null;
        setView( shape.view );
        tracing = false;
        select( null );
    }
    function setShape( next, count ) {
        if ( events.signal.aborted || next === shape ) return;
        shape = next;
        mesh = voronoiMesh( shape.id, count );
        requestedCount = count;
        reset();
    }
    function setCellCount( count ) {
        if ( events.signal.aborted || count === requestedCount ) return;
        stopDrag();
        spin = null;
        requestedCount = count;
        // Coalesce slider events and build only the last count in a frame.
        requestFrame();
    }
    function resizeMesh() {
        mesh = voronoiMesh( shape.id, requestedCount );
        preview = null;
        // Keep the original surface points across repeated edits. Reusing
        // the new centers here would let the endpoints drift while sliding.
        if ( selection ) {
            const index = closestSite( mesh.sites, selection.point );
            selection = fromSite( mesh, index, selection.point );
            if ( target ) target.index = closestSite( mesh.sites, target.point );
            if ( band !== null && band >= selection.colors.length ) band = null;
        }
        report();
    }
    function handleKey( event ) {
        if ( event.altKey || event.ctrlKey || event.metaKey ) return;
        if ( event.shiftKey ) {
            if ( !Object.hasOwn( turns, event.key ) ) return;
            stopDrag();
            spin = null;
            highlight( visibleNeighbor( mesh, axes, preview ?? keyboardCell(), event.key ) );
        } else if ( event.key === 'Home' ) {
            reset();
            highlight( keyboardCell() );
        } else if ( event.key === 'Escape' && ( selection || tracing ) ) {
            tracing = false;
            select( null );
            highlight( keyboardCell() );
        } else if ( event.key === 'Enter' || event.key === ' ' ) {
            if ( !event.repeat ) select( preview ?? keyboardCell(), true );
        } else if ( Object.hasOwn( turns, event.key ) ) turn( event.key );
        else return;
        event.preventDefault();
    }
    function stopMotion() {
        spin = null;
        highlight( null );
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
    setView( view || shape.view );
    report();
    const { signal } = events;
    let layout;
    if ( typeof ResizeObserver === 'function' ) {
        layout = new ResizeObserver( () => {
            if ( canvas.clientWidth !== size ) requestFrame();
        } );
        layout.observe( canvas );
    } else window.addEventListener( 'resize', requestFrame, { signal } );
    let viewport;
    if ( visible ) requestFrame();
    else {
        viewport = new IntersectionObserver( ( entries ) => {
            // Moving the canvas out of full screen can hide and show it in one batch.
            visible = entries.at( -1 ).isIntersecting;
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
    canvas.addEventListener(
        'focus',
        () => {
            if ( canvas.matches( ':focus-visible' ) ) {
                spin = null;
                highlight( keyboardCell() );
            }
        },
        { signal },
    );
    canvas.addEventListener( 'blur', () => highlight( null ), { signal } );
    canvas.addEventListener(
        'click',
        ( event ) => {
            // Assistive technology can activate the canvas without a pointer sequence.
            if ( !event.detail ) select( preview ?? keyboardCell() );
        },
        { signal },
    );
    canvas.addEventListener( 'keydown', handleKey, { signal } );
    document.addEventListener( 'visibilitychange', visibilityChanged, { signal } );
    reducedMotion.addEventListener( 'change', motionPreferenceChanged, { signal } );
    function destroy() {
        events.abort();
        layout?.disconnect();
        viewport?.disconnect();
        stopMotion();
        clearMeshCache();
    }
    // A visitor can copy a link while the mesh is still spinning.
    function holdView() {
        spin = null;
        if ( turned ) report();
    }
    return {
        turn,
        setShape,
        setCellCount,
        toggleTrace,
        highlightDistance,
        reset,
        holdView,
        destroy,
    };
}
