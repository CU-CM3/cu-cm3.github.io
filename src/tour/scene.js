import { roomModels, rooms } from './rooms.js';
import { exhibitsAt, front, markers, points, stillOcclusion } from './view.js';

// The UI owns the controls. Model construction, textures and WebGL draw calls
// run independently so visitors can use the guide while the rooms load.
export function createScene(
    canvas,
    { painted, unavailable, inspect, highlight, useWorker = true },
) {
    const stage = canvas.parentElement;
    const { port1: port, port2 } = new MessageChannel();
    const motion = matchMedia( '(prefers-reduced-motion: reduce)' );
    const events = new AbortController();
    const { signal } = events;
    let worker;
    let release;
    let initialized = false;
    let failed = false;
    let complete = false;
    let missing = false;
    let waiting = false;
    let moves;
    let roomIndex = -1;
    let revision = 0;
    let currentView = front;
    let layer;
    let buttons;
    let hiddenPoints;
    let size;
    let resizeFrame = null;
    let hoverFrame = null;
    let hoverId = 0;
    let exploring = false;
    let drag;
    let tap;
    const touches = new Map();
    let pinch;

    function clearHover() {
        hoverId++;
        cancelAnimationFrame( hoverFrame );
        hoverFrame = null;
        canvas.classList.remove( 'over-exhibit' );
        canvas.removeAttribute( 'title' );
        highlight( null );
    }

    function position( view ) {
        const id = rooms[ roomIndex ].id;
        const ids = exhibitsAt( view.yaw );
        const positions = points( id, view.yaw );
        const blocked = hiddenPoints ? [ ...hiddenPoints ] : stillOcclusion( id, view.yaw );
        if ( id === 'news' && ids[ 2 ] === 4 ) blocked[ 1 ] = true;
        const pins = markers( positions, view, size, { blocked, clip: view.zoom > 1 } );
        let moveFocus = false;
        buttons.forEach( ( button, index ) => {
            const pin = pins[ ids.indexOf( index ) ];
            const hidden = !pin;
            // A pointer can focus a number without showing a focus ring.
            // Keep the next keyboard turn inside the tour when it disappears.
            if ( hidden && button === document.activeElement ) moveFocus = true;
            button.hidden = hidden;
            if ( !pin ) return;
            button.style.left = pin[ 0 ] + 'px';
            button.style.top = pin[ 1 ] + 'px';
        } );
        if ( moveFocus ) {
            const next =
                layer.querySelector( 'button:not([hidden])' ) ??
                stage.querySelector( '.tour-tools button' );
            next?.focus( { preventScroll: true } );
        }
    }

    port.onmessage = ( { data } ) => {
        if ( signal.aborted || failed ) return;
        switch ( data.type ) {
            case 'ready':
                initialized = true;
                break;
            case 'unavailable':
                rendererFailed();
                break;
            case 'room':
                // An earlier frame can arrive after the visitor has turned
                // the preview or left a location and returned to it.
                if ( data.revision !== revision || roomIndex < 0 ) return;
                moves = data.moves;
                // A slideshow can change while the camera and pins stay still.
                if (
                    !complete ||
                    missing !== data.missing ||
                    waiting !== data.waiting ||
                    Object.keys( data.view ).some( ( key ) => data.view[ key ] !== currentView[ key ] )
                ) {
                    currentView = data.view;
                    missing = data.missing;
                    waiting = data.waiting;
                    hiddenPoints = data.hiddenPoints;
                    position( currentView );
                    painted( currentView, missing, waiting );
                }
                complete = true;
                break;
            case 'pick': {
                if ( data.index !== roomIndex || data.revision !== revision || exploring ) return;
                const [ exhibit, item ] = Array.isArray( data.exhibit ) ? data.exhibit : [ data.exhibit ];
                if ( data.select ) {
                    if ( exhibit !== null ) inspect( exhibit, undefined, item );
                } else if ( data.id === hoverId ) {
                    canvas.classList.toggle( 'over-exhibit', exhibit !== null );
                    if ( exhibit === 'map' ) canvas.title = 'Campus map';
                    else canvas.removeAttribute( 'title' );
                    highlight( exhibit );
                }
                break;
            }
        }
    };

    function resize() {
        if ( resizeFrame !== null || document.hidden || roomIndex < 0 ) return;
        resizeFrame = requestAnimationFrame( () => {
            resizeFrame = null;
            if ( roomIndex < 0 ) return;
            const next = measure();
            if ( Object.keys( next ).every( ( key ) => next[ key ] === size[ key ] ) ) return;
            size = next;
            position( currentView );
            if ( !failed ) port.postMessage( { type: 'resize', size } );
        } );
    }

    function measure() {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        return {
            id: rooms[ roomIndex ].id,
            width,
            height,
            visibleHeight: Math.max( 1, layer.clientHeight ),
            // Supersample fine rails and lettering on standard-density displays.
            // The renderer can still reduce this ratio during a slow drag.
            ratio: Math.min(
                Math.max( 1.5, devicePixelRatio ),
                2,
                Math.sqrt( 3000000 / ( width * height ) ),
            ),
            reducedMotion: motion.matches,
        };
    }

    function show( index, exhibit, { yaw, preview, item, globe } ) {
        exploring = false;
        clearPointers();
        if ( index !== roomIndex || preview ) {
            revision++;
            roomIndex = index;
            currentView = preview ?? front;
            hiddenPoints = undefined;
            complete = false;
            clearHover();
            observer?.disconnect();
            layer = stage.querySelector( '.tour-points' );
            buttons = layer?.querySelectorAll( 'button' );
            if ( index >= 0 ) {
                size = measure();
                position( currentView );
                observer?.observe( canvas );
                observer?.observe( layer );
            }
        }
        if ( !failed )
            port.postMessage( {
                type: 'show',
                index,
                exhibit,
                item,
                globe,
                yaw,
                size,
                revision,
            } );
    }

    function pick( event, select ) {
        if ( !complete ) return;
        const bounds = canvas.getBoundingClientRect();
        port.postMessage( {
            type: exploring ? 'center' : 'pick',
            select,
            revision,
            id: hoverId,
            x: ( 2 * ( event.clientX - bounds.left ) ) / bounds.width - 1,
            y: 1 - ( 2 * ( event.clientY - bounds.top ) ) / bounds.height,
        } );
    }

    function clearPointers() {
        drag = tap = pinch = null;
        touches.clear();
    }

    function offset( x, y ) {
        const bounds = layer.getBoundingClientRect();
        // Wheel coordinates can be integer pixels on a fractional layout.
        const center = ( n ) => ( Math.abs( n ) < 1 ? 0 : n );
        return {
            x: center( x - bounds.left - bounds.width / 2 ),
            y: center( y - bounds.top - bounds.height / 2 ),
        };
    }

    function pair() {
        const [ a, b ] = touches.values();
        return {
            center: offset( ( a.clientX + b.clientX ) / 2, ( a.clientY + b.clientY ) / 2 ),
            distance: Math.max( 1, Math.hypot( a.clientX - b.clientX, a.clientY - b.clientY ) ),
        };
    }

    function beginDrag( event ) {
        tap = null;
        if ( !complete || roomIndex < 0 || event.button !== 0 ) return;
        if ( exploring && event.pointerType === 'touch' ) {
            if ( touches.size === 2 ) return;
            touches.set( event.pointerId, event );
            if ( touches.size === 2 ) {
                canvas.setPointerCapture( event.pointerId );
                drag = null;
                pinch = pair();
                return;
            }
        }
        if ( !event.isPrimary ) return;
        clearHover();
        canvas.setPointerCapture( event.pointerId );
        drag = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            pan: exploring && event.shiftKey,
            scrollable:
                event.pointerType === 'touch' &&
                getComputedStyle( canvas ).touchAction.includes( 'pan-y' ),
        };
    }
    function dragView( event ) {
        if ( touches.has( event.pointerId ) ) {
            touches.set( event.pointerId, event );
            if ( pinch ) {
                const { center, distance } = pair();
                port.postMessage( {
                    type: 'transform',
                    start: !pinch.moved,
                    from: pinch.center,
                    to: center,
                    factor: distance / pinch.distance,
                } );
                pinch.moved = true;
                return;
            }
        }
        if ( !drag && !exploring && roomIndex >= 0 && event.pointerType === 'mouse' ) {
            cancelAnimationFrame( hoverFrame );
            hoverFrame = requestAnimationFrame( () => {
                hoverFrame = null;
                pick( event, false );
            } );
            return;
        }
        if ( drag?.id !== event.pointerId ) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if ( !drag.moved ) {
            if ( Math.hypot( dx, dy ) < 5 ) return;
            // A phone may send a move before it cancels the pointer to scroll the guide.
            if ( drag.scrollable && Math.abs( dy ) >= Math.abs( dx ) ) {
                drag = null;
                return;
            }
        }
        if ( drag.pan ) {
            port.postMessage( {
                type: 'transform',
                start: !drag.moved,
                from: { x: 0, y: 0 },
                to: { x: dx, y: dy },
                factor: 1,
            } );
        } else {
            port.postMessage( {
                type: 'drag',
                start: !drag.moved,
                yaw: ( -Math.PI * dx ) / size.width,
                pitch: ( 1.5 * dy ) / size.height,
            } );
        }
        drag.moved = true;
    }
    function endDrag( event ) {
        if ( touches.delete( event.pointerId ) && pinch ) {
            // A pinch can end with either finger still down. Start the
            // next orbit at that finger without turning its release into a tap.
            const [ remaining ] = touches.values();
            pinch = null;
            if ( event.type === 'pointerup' && remaining ) {
                drag = {
                    id: remaining.pointerId,
                    x: remaining.clientX,
                    y: remaining.clientY,
                    afterPinch: true,
                };
            } else clearPointers();
            return;
        }
        if ( drag?.id !== event.pointerId ) return;
        // The synthesized click may round the touch coordinates to whole pixels.
        tap = !drag.moved && !drag.afterPinch && event.type === 'pointerup' ? event : null;
        drag = null;
    }
    function activate() {
        // Wait for the browser's click. Replacing the room at pointerup lets
        // the same tap activate a map button underneath the door on phones.
        if ( tap ) pick( tap, true );
        tap = null;
    }
    function zoom( steps, anchor ) {
        if ( exploring ) port.postMessage( { type: 'zoom', steps, anchor } );
    }
    function wheel( event ) {
        if ( !exploring || event.ctrlKey || event.metaKey || event.altKey || !event.deltaY ) return;
        event.preventDefault();
        const distance = event.deltaY * ( event.deltaMode === 0 ? 0.01 : 0.26 );
        zoom( Math.max( -1, Math.min( 1, -distance ) ), offset( event.clientX, event.clientY ) );
    }
    function visibility() {
        if ( document.hidden ) {
            clearPointers();
            clearHover();
            cancelAnimationFrame( resizeFrame );
            resizeFrame = null;
        } else resize();
        if ( !failed ) port.postMessage( { type: 'visibility', hidden: document.hidden } );
    }

    async function start() {
        // Download the renderer while the browser decodes the emblem.
        if ( useWorker && typeof Worker === 'function' && canvas.transferControlToOffscreen ) {
            try {
                worker = new Worker( new URL( './worker.js', import.meta.url ), { type: 'module' } );
            } catch {
                // A browser policy can block workers and still permit WebGL on the page.
            }
        }
        if ( worker ) {
            worker.addEventListener( 'error', rendererFailed, { signal } );
            const data = await roomModels();
            if ( signal.aborted || failed ) return;
            const target = canvas.transferControlToOffscreen();
            const transfer = [ target, port2 ];
            if ( data.emblem ) transfer.push( data.emblem.data.buffer );
            worker.postMessage( { ...data, port: port2, canvas: target }, transfer );
        } else {
            // Older browsers can use WebGL 2 even when workers cannot own a canvas.
            const [ { startRenderer }, data ] = await Promise.all( [
                import( './render.js' ),
                roomModels(),
            ] );
            if ( !signal.aborted && !failed )
                release = startRenderer( { ...data, port: port2, canvas } );
        }
    }

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver( resize ) : null;
    canvas.addEventListener( 'pointerdown', beginDrag, { signal } );
    canvas.addEventListener( 'pointermove', dragView, { signal } );
    canvas.addEventListener( 'pointerup', endDrag, { signal } );
    canvas.addEventListener( 'click', activate, { signal } );
    canvas.addEventListener( 'wheel', wheel, { signal, passive: false } );
    canvas.addEventListener( 'pointerleave', clearHover, { signal } );
    canvas.addEventListener( 'lostpointercapture', endDrag, { signal } );
    canvas.addEventListener( 'pointercancel', endDrag, { signal } );
    window.addEventListener( 'resize', resize, { signal } );
    motion.addEventListener( 'change', resize, { signal } );
    document.addEventListener( 'visibilitychange', visibility, { signal } );

    function stopRenderer() {
        port.close();
        // A worker still compiling the models cannot process a close message yet.
        if ( worker && initialized && complete ) worker.postMessage( 'dispose' );
        else worker?.terminate();
        release?.();
        worker = release = undefined;
    }
    function rendererFailed() {
        // Retry on the page only when the worker failed to start. A visitor
        // who stopped a slow load can still use the worker on the next try.
        useStills( Boolean( worker && !initialized ) );
    }
    function useStills( workerUnavailable = false ) {
        if ( signal.aborted || failed ) return;
        failed = true;
        complete = false;
        clearPointers();
        clearHover();
        stopRenderer();
        // The guide selects the still view that contains the current exhibit.
        unavailable( workerUnavailable );
    }
    function dispose() {
        events.abort();
        observer?.disconnect();
        cancelAnimationFrame( resizeFrame );
        cancelAnimationFrame( hoverFrame );
        if ( !failed ) stopRenderer();
    }
    start().catch( rendererFailed );
    return {
        show,
        useStills,
        neighbor( index, key ) {
            if ( complete && moves?.index === index ) return moves[ key ];
        },
        rotation( index ) {
            if ( moves?.index === index ) return moves.rotation;
        },
        detail( active ) {
            clearHover();
            clearPointers();
            exploring = active;
            port.postMessage( { type: 'detail', active } );
        },
        zoom,
        pan: ( x, y ) => port.postMessage( { type: 'pan', x, y } ),
        tilt( direction ) {
            clearHover();
            port.postMessage( { type: 'tilt', direction } );
        },
        turn( direction ) {
            clearHover();
            port.postMessage( { type: 'turn', direction } );
        },
        reset() {
            clearHover();
            port.postMessage( { type: 'reset' } );
        },
        slide: ( slide ) => port.postMessage( { type: 'slide', index: roomIndex, slide } ),
        assembly: ( action ) => port.postMessage( { type: 'assembly', index: roomIndex, action } ),
        pendulum: ( action ) => port.postMessage( { type: 'pendulum', index: roomIndex, action } ),
        section: ( angle ) => port.postMessage( { type: 'section', index: roomIndex, angle } ),
        retry: () => port.postMessage( { type: 'retry' } ),
        dispose,
    };
}
