import { OrthographicCamera, PCFSoftShadowMap, Raycaster, WebGLRenderer } from 'three';
import { createStudio } from './model.js';
import { furnishRoom } from './interiors.js';
import { clamp, closeUp, front, nearestYaw, quarterTurn, scale, visibleWalls } from './view.js';

const frameTime = 40; // 25 frames per second for moving prints

export function createRenderer( canvas ) {
    const context = canvas.getContext( 'webgl2', {
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
    } );
    if ( !context ) return;
    const renderer = new WebGLRenderer( { canvas, context, alpha: true, antialias: true } );
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
    return renderer;
}

export function createCamera() {
    return new OrthographicCamera( -5, 5, 5, -5, 0.1, 60 );
}

export function frameCamera( camera, pose, { width, height, visibleHeight = height } ) {
    const { yaw, pitch, zoom, x, y, z } = pose;
    const pixels = scale( width, visibleHeight, pitch ) * zoom;
    camera.right = width / ( 2 * pixels );
    camera.left = -camera.right;
    // Center the model above the controls and let close-ups extend behind them.
    camera.top = visibleHeight / ( 2 * pixels );
    camera.bottom = camera.top - height / pixels;
    camera.position.setFromSphericalCoords( 20, Math.PI / 2 - pitch, yaw );
    camera.position.x += x;
    camera.position.y += y;
    camera.position.z += z;
    camera.lookAt( x, y, z );
    camera.updateProjectionMatrix();
}

// All dimensions arrive in CSS pixels. This renderer can run without a document.
export function startRenderer( { canvas, rooms, files, emblem, port } ) {
    const unavailable = () => port.postMessage( { type: 'unavailable' } );
    const renderer = createRenderer( canvas );
    if ( !renderer ) return unavailable();
    const camera = createCamera();
    const ray = new Raycaster();
    const studio = createStudio( files, requestFrame, emblem );
    const models = new Map();
    const view = { ...front };
    let roomIndex = -1;
    let size;
    let flight;
    let slide = 0;
    let fade;
    let slideTimer;
    let frame = null;
    let hidden = false;
    let dragFrom;
    let dragUpdates = 0;
    let lastFrame = 0;
    let slowFrames = 0;
    let refinement;

    function model( index ) {
        if ( !models.has( index ) ) {
            const room = studio.build( ( parts ) => furnishRoom( parts, rooms[ index ] ), view.yaw );
            models.set( index, room );
            // Avoid flashing placeholder prints between the preview and the first live frame.
            // Slow or missing pictures must not hold up rotation.
            function reveal() {
                if ( room.timer === null ) return;
                clearTimeout( room.timer );
                room.timer = null;
                if ( index === roomIndex ) requestFrame();
            }
            room.timer = setTimeout( reveal, 250 );
            room.ready.then( reveal );
        }
        return models.get( index );
    }

    function requestFrame() {
        if ( hidden || frame !== null || roomIndex < 0 ) return;
        frame = requestAnimationFrame( draw );
    }

    function moveTo( target ) {
        flight = { start: performance.now(), from: { ...view }, target };
        requestFrame();
    }

    function show( index, exhibit, yaw ) {
        const changed = index !== roomIndex;
        roomIndex = index;
        if ( changed ) {
            flight = null;
            fade = null;
            clearTimeout( slideTimer );
            slide = 0;
            dragUpdates = 0;
            slowFrames = 0;
            clearTimeout( refinement );
            Object.assign( view, front, { yaw } );
            const assembly = models.get( index )?.assembly;
            if ( assembly ) assembly.seek( assembly.last );
        }
        if ( index < 0 ) return;
        if ( changed && exhibit === null ) return requestFrame();
        moveTo(
            exhibit === null ? { ...front, yaw: view.yaw } : closeUp( rooms[ index ].id, exhibit, yaw ),
        );
    }

    function animate( now ) {
        const { start, from, target } = flight;
        const t = size.reducedMotion ? 1 : clamp( ( now - start ) / 410, 0, 1 );
        const fraction = 1 - ( 1 - t ) ** 3;
        for ( const key in view ) view[ key ] = from[ key ] + fraction * ( target[ key ] - from[ key ] );
        if ( t < 1 ) requestFrame();
        else flight = null;
    }

    // Reduce the drawing buffer only when a move repeatedly misses frames. A long
    // pause between two pointer events does not mean the renderer is struggling.
    function frameRatio( now ) {
        const elapsed = now - lastFrame;
        lastFrame = now;
        const updates = dragUpdates;
        dragUpdates = 0;
        clearTimeout( refinement );
        if ( ( !flight && !updates ) || elapsed > 320 ) slowFrames = 0;
        else if ( elapsed > 36 && ( flight || updates > 1 ) ) slowFrames++;
        if ( slowFrames < 2 ) return size.ratio;
        // A camera move paints its final frame at full resolution. A drag can
        // stop anywhere, so request a sharp frame once the pointer rests.
        if ( updates ) refinement = setTimeout( requestFrame, 150 );
        return Math.min( size.ratio, Math.sqrt( 350000 / ( size.width * size.height ) ) );
    }

    function draw( now ) {
        frame = null;
        const { width, height } = size;
        if ( hidden || roomIndex < 0 || !width || !height ) return;
        try {
            const room = model( roomIndex );
            if ( room.timer !== null ) return;
            if ( flight ) animate( now );
            const ratio = frameRatio( now );
            if ( renderer.getPixelRatio() !== ratio ) renderer.setPixelRatio( ratio );
            if (
                canvas.width !== Math.floor( width * ratio ) ||
                canvas.height !== Math.floor( height * ratio )
            ) {
                renderer.setSize( width, height, false );
            }
            frameCamera( camera, view, size );
            // Only one animated display faces the visitor at a time. Start the
            // unfolding sequence after its texture arrives, even on a slow link.
            // A hidden wall should never keep the renderer running.
            if ( fade?.wall && !visibleWalls( view.yaw ).includes( fade.wall ) ) fade = null;
            const film = fade?.film;
            if ( film?.ready && fade.start === undefined ) fade.start = performance.now();
            const steps = film?.last ?? room.steps;
            const step =
                fade?.start !== undefined && !size.reducedMotion
                    ? clamp( Math.round( ( performance.now() - fade.start ) / frameTime ), 0, steps )
                    : steps;
            if ( film?.ready ) film.seek( step );
            room.update( view.yaw, fade?.from ?? slide, slide, film ? room.steps : step );
            // Schedule the next distinct image. Camera movements can still
            // run at the full display rate between those frames.
            clearTimeout( slideTimer );
            if ( step < steps ) {
                const next = fade.start + ( step + 1 ) * frameTime;
                slideTimer = setTimeout( requestFrame, Math.max( 0, next - performance.now() - 8 ) );
            } else if ( !film || film.ready ) fade = null;
            renderer.render( room.scene, camera );
            port.postMessage( { type: 'room', index: roomIndex, view, missing: room.missing } );
        } catch {
            unavailable();
        }
    }

    // Raycaster tests invisible objects too. Exclude cutaway walls, hidden
    // slides and the wire outlines on the sculptures from its candidate list.
    function pick( position ) {
        const room = models.get( roomIndex );
        if ( !room ) return null;
        ray.setFromCamera( position, camera );
        const visible = [];
        room.scene.traverseVisible( ( object ) => {
            if ( object.isMesh ) visible.push( object );
        } );
        const hit = ray.intersectObjects( visible, false )[ 0 ];
        if ( !hit ) return null;
        const data = hit.object.userData;
        return data.exhibits?.[ hit.instanceId ] ?? data.exhibit ?? null;
    }

    port.onmessage = ( { data } ) => {
        switch ( data.type ) {
            case 'show':
                size = data.size;
                show( data.index, data.exhibit, data.yaw );
                break;
            case 'resize':
                size = data.size;
                requestFrame();
                break;
            case 'retry':
                models.get( roomIndex )?.retry();
                requestFrame();
                break;
            case 'turn':
                moveTo( {
                    ...front,
                    pitch: view.pitch,
                    yaw: ( flight?.target.yaw ?? view.yaw ) + data.direction * quarterTurn,
                } );
                break;
            case 'reset':
                moveTo( { ...front, yaw: nearestYaw( view.yaw, front.yaw ) } );
                break;
            case 'drag':
                if ( data.start ) dragFrom = { ...view };
                dragUpdates++;
                flight = null;
                view.yaw = dragFrom.yaw + data.yaw;
                view.pitch = clamp( dragFrom.pitch + data.pitch, 0.24, 0.9 );
                requestFrame();
                break;
            case 'slide': {
                if ( roomIndex !== data.index || data.slide === slide ) break;
                const now = performance.now();
                const reversing = fade && fade.from === data.slide;
                const elapsed = reversing
                    ? Math.max( 0, model( roomIndex ).steps * frameTime - ( now - fade.start ) )
                    : 0;
                fade = { from: slide, start: now - elapsed, wall: model( roomIndex ).slideWall };
                slide = data.slide;
                requestFrame();
                break;
            }
            case 'assembly': {
                const film = models.get( roomIndex )?.assembly;
                if ( !film || roomIndex !== data.index ) break;
                if ( data.action === 'pause' ) {
                    if ( fade?.film ) {
                        fade = null;
                        clearTimeout( slideTimer );
                    }
                    break;
                }
                if ( data.action === 'play' ) fade = { film, wall: 'east' };
                else {
                    fade = null;
                    film.nextStage();
                }
                requestFrame();
                break;
            }
            case 'pick':
                port.postMessage( { ...data, index: roomIndex, exhibit: pick( data ) } );
                break;
            case 'visibility':
                hidden = data.hidden;
                if ( hidden ) {
                    cancelAnimationFrame( frame );
                    frame = null;
                    clearTimeout( slideTimer );
                } else requestFrame();
                break;
        }
    };
    canvas.addEventListener( 'webglcontextlost', unavailable );
    port.postMessage( { type: 'ready' } );

    return () => {
        hidden = true;
        port.close();
        canvas.removeEventListener( 'webglcontextlost', unavailable );
        cancelAnimationFrame( frame );
        clearTimeout( slideTimer );
        clearTimeout( refinement );
        for ( const room of models.values() ) clearTimeout( room.timer );
        studio.dispose();
        models.clear();
        renderer.dispose();
        // Closing the worker releases its offscreen context. On the main
        // thread release it here so repeated visits do not exhaust contexts.
        if ( typeof document !== 'undefined' && !renderer.getContext().isContextLost() )
            renderer.forceContextLoss();
    };
}
