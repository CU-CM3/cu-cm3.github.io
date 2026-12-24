import { Group, OrthographicCamera, PCFShadowMap, Raycaster, WebGLRenderer } from 'three';
import { insideSection } from './cutaway.js';
import { createStudio } from './model.js';
import { furnishRoom } from './interiors.js';
import { stepTicks, stepTime } from './pendulum.js';
import {
    clamp,
    edgeOn,
    focusExhibit,
    front,
    limitPitch,
    limitPivot,
    limitZoom,
    nearestYaw,
    pan,
    points,
    quarterTurn,
    reframe,
    scale,
    visibleWalls,
} from './view.js';

const cameraDistance = 20;
const frameTime = 40; // 25 frames per second for the displays and pendulum

export function createRenderer( canvas ) {
    const context = canvas.getContext( 'webgl2', {
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
    } );
    if ( !context ) return;
    const renderer = new WebGLRenderer( { canvas, context, alpha: true, antialias: true } );
    // If a graphics driver rejects a material, keep the still views and their
    // controls available instead of replacing the preview with a blank canvas.
    renderer.debug.onShaderError = ( gl, program ) => {
        throw new Error( gl.getProgramInfoLog( program ) || 'Cannot render this material.' );
    };
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    return renderer;
}

export function createCamera() {
    return new OrthographicCamera( -5, 5, 5, -5, 0.1, 60 );
}

export function frameCamera( camera, pose, { width, height, visibleHeight = height, id } ) {
    const { yaw, pitch, zoom, x, y, z } = pose;
    const pixels = scale( width, visibleHeight, pitch, id ) * zoom;
    camera.right = width / ( 2 * pixels );
    camera.left = -camera.right;
    // Center the model above the controls and let close-ups extend behind them.
    camera.top = visibleHeight / ( 2 * pixels );
    camera.bottom = camera.top - height / pixels;
    camera.position.setFromSphericalCoords( cameraDistance, Math.PI / 2 - pitch, yaw );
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
    let revision;
    let size;
    let flight;
    let slide = 0;
    let fade;
    let slideTimer;
    let swinging = false;
    let lastSwing;
    let pendulumOpen = false;
    let seekTick;
    let savedPendulum;
    let sectionAngle = null;
    let sectionProbe;
    let cutDepth = null;
    let across = 50;
    let plotIndex = null;
    let publication;
    let selectedExhibit;
    let selectedItem;
    let portrait;
    let archive;
    let globe = null;
    let sample;
    let frame = null;
    let hidden = false;
    let dragFrom;
    let returnView;
    let facing;
    let dragUpdates = 0;
    let lastFrame = 0;
    let slowFrames = 0;
    let refinement;

    function model( index ) {
        if ( !models.has( index ) ) {
            const room = studio.build(
                ( parts ) => furnishRoom( parts, { ...rooms[ index ], portrait, archive } ),
                view.yaw,
            );
            // Queue the first set of shaders while the photographs load.
            // Each wall needs its own clipping state from the drawing pass.
            // Compiling those groups here would create unused variants.
            if ( !models.size && renderer.extensions.has( 'KHR_parallel_shader_compile' ) ) {
                const prepared = new Set();
                const samples = new Group();
                for ( const object of room.scene.children ) {
                    if ( !object.isMesh || prepared.has( object.material ) ) continue;
                    // Compile traverses this list once. Keep the meshes in their
                    // original parents and collect the room's lights only once.
                    samples.children.push( object );
                    prepared.add( object.material );
                }
                renderer.compile( samples, camera, room.scene );
            }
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

    function moveTo( target, anchored = false ) {
        flight = { start: performance.now(), from: { ...view }, target, anchored };
        requestFrame();
    }

    function show( {
        index,
        exhibit,
        item,
        slide: initialSlide = 0,
        globe: selection,
        sample: block,
        pendulum,
        publication: record,
        portrait: person,
        archive: display,
        degrees = 0,
        probe,
        cutDepth: depth = 100,
        across: position = 50,
        yaw,
        keepView,
        revision: next,
    } ) {
        if ( roomIndex !== index ) models.get( roomIndex )?.leave();
        const restart = revision !== next;
        if ( restart ) savedPendulum = pendulum;
        const lab = rooms[ index ]?.id === 'research';
        const artwork = rooms[ index ]?.id === 'home' && ( exhibit === 0 || exhibit === 3 );
        pendulumOpen = lab && exhibit === 2;
        if ( restart || !pendulumOpen ) {
            swinging = false;
            seekTick = undefined;
        }
        sectionAngle = lab && exhibit === 1 ? degrees : null;
        sectionProbe = probe;
        plotIndex = lab && exhibit === 3 ? item : null;
        cutDepth = lab && exhibit === 4 ? depth : null;
        across = position;
        publication = record;
        selectedExhibit = exhibit;
        selectedItem = item;
        portrait = person;
        if ( person ) models.get( index )?.experiment.selectPortrait( person );
        if (
            ( artwork && item ) ||
            slide !== initialSlide ||
            ( lab && display?.topic !== archive?.topic )
        ) {
            // A direct visit can select another figure on the same screen.
            slide = initialSlide;
            fade = null;
        }
        archive = display;
        if ( archive ) models.get( index )?.experiment.project( archive );
        const previousCell = globe?.index;
        globe = selection;
        sample = block;
        roomIndex = index;
        returnView = null;
        if ( restart ) {
            revision = next;
            flight = null;
            fade = null;
            clearTimeout( slideTimer );
            slide = initialSlide;
            dragUpdates = 0;
            slowFrames = 0;
            clearTimeout( refinement );
            if ( !keepView ) Object.assign( view, front, { yaw } );
            const assembly = models.get( index )?.assembly;
            if ( assembly ) assembly.seek( assembly.last );
        }
        if ( index < 0 ) return;
        const id = rooms[ index ].id;
        const target =
            exhibit === null
                ? { ...front, yaw: view.yaw }
                : focusExhibit( id, exhibit, view.yaw, item );
        // A visitor can change a display without moving the camera.
        // Preserve an ongoing turn if it already leads to this exhibit.
        if (
            ( !restart || keepView ) &&
            ( lab ||
                artwork ||
                portrait ||
                publication ||
                block ||
                ( globe && globe.index === previousCell ) )
        ) {
            const pose = flight?.target ?? view;
            // Projecting the same yaw twice can introduce a rounding error.
            if ( Object.keys( target ).every( ( key ) => Math.abs( pose[ key ] - target[ key ] ) < 1e-9 ) )
                return requestFrame();
        }
        // Pull back before a focused display turns edge-on. The two leaves
        // of the news board and the monitors face different directions.
        if ( id === 'news' && exhibit !== null ) facing = ( angle ) => Math.cos( angle - target.yaw );
        else if ( exhibit === 0 || exhibit === 3 ) facing = Math.sin;
        else if (
            exhibit === 2 ||
            exhibit === 4 ||
            ( exhibit === 1 && [ 'people', 'publications', 'contact' ].includes( id ) )
        )
            facing = Math.cos;
        else facing = null;
        if ( restart && exhibit === null ) return requestFrame();
        moveTo( target );
    }

    function drag( data ) {
        if ( data.start ) dragFrom = { ...view };
        dragUpdates++;
        flight = null;
        view.yaw = dragFrom.yaw + data.yaw;
        view.pitch = limitPitch( dragFrom.pitch + data.pitch );
        if ( !returnView && facing && dragFrom.zoom > 1 ) {
            const start = facing( dragFrom.yaw );
            const extent = Math.min( Math.abs( start ), 0.81 );
            const t = clamp( ( facing( view.yaw ) * Math.sign( start ) ) / ( extent || 1 ), 0, 1 );
            const weight = t * t * ( 3 - 2 * t );
            for ( const key of [ 'x', 'y', 'z', 'zoom' ] )
                view[ key ] = front[ key ] + weight * ( dragFrom[ key ] - front[ key ] );
        }
        requestFrame();
    }

    // The visitor can orbit a point on the actual surface. Save the view
    // on entry so Done can restore an exhibit, including its angle and scale.
    function detail( active ) {
        if ( active ) {
            returnView = { ...( flight?.target ?? view ) };
            moveTo( {
                ...returnView,
                zoom: limitZoom( Math.max( 2, returnView.zoom * 1.65 ), size.id, selectedExhibit ),
            } );
        } else if ( returnView ) {
            moveTo( { ...returnView, yaw: nearestYaw( view.yaw, returnView.yaw ) } );
            returnView = null;
        }
    }

    function animate( now ) {
        const { start, from, target, anchored } = flight;
        const t = size.reducedMotion ? 1 : clamp( ( now - start ) / 410, 0, 1 );
        if ( t === 1 ) {
            Object.assign( view, target );
            flight = null;
            return 1;
        }
        const fraction = 1 - ( 1 - t ) ** 3;
        for ( const key in view ) view[ key ] = from[ key ] + fraction * ( target[ key ] - from[ key ] );
        // The visible span, rather than the magnification, is proportional
        // to the distance through which the camera must travel.
        if ( anchored ) view.zoom = 1 / ( ( 1 - fraction ) / from.zoom + fraction / target.zoom );
        requestFrame();
        return fraction;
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
            const progress = flight ? animate( now ) : 1;
            const ratio = swinging
                ? Math.min( frameRatio( now ), Math.sqrt( 1000000 / ( width * height ) ) )
                : frameRatio( now );
            if (
                renderer.getPixelRatio() !== ratio ||
                canvas.width !== Math.floor( width * ratio ) ||
                canvas.height !== Math.floor( height * ratio )
            ) {
                renderer.setDrawingBufferSize( width, height, ratio );
            }
            frameCamera( camera, view, size );
            // Return to the complete emblem on leaving the wall. Wait for
            // the camera and the artwork before starting a new assembly.
            if ( fade?.wall && !visibleWalls( view.yaw ).includes( fade.wall ) ) {
                fade.film?.seek( fade.film.last );
                fade = null;
            }
            const film = fade?.film;
            if (
                fade &&
                fade.start === undefined &&
                ( film ? film.ready && !flight : room.sign?.ready )
            )
                fade.start = performance.now() - ( fade.elapsed ?? 0 );
            const steps = film?.last ?? room.steps;
            const step =
                fade?.start !== undefined && ( !size.reducedMotion || fade.manual )
                    ? clamp( Math.round( ( performance.now() - fade.start ) / frameTime ), 0, steps )
                    : steps;
            const artwork =
                selectedExhibit === 0 ? room.sign : selectedExhibit === 3 ? room.assembly : null;
            const held = artwork && selectedItem ? selectedItem - 1 : undefined;
            if ( film?.ready ) film.seek( step );
            else if ( room.assembly && !film ) {
                room.assembly.seek(
                    artwork === room.assembly && held !== undefined ? held : room.assembly.last,
                );
            }
            if (
                publication &&
                room.experiment.read(
                    publication,
                    now,
                    selectedExhibit === 1 && !flight && !size.reducedMotion,
                )
            )
                requestFrame();
            room.experiment?.section?.( sectionAngle, sectionProbe );
            room.experiment?.showPlot?.( plotIndex ?? 0 );
            room.experiment?.cut?.( cutDepth ?? 0, across );
            room.experiment?.showSample?.( sample );
            const moves = room.experiment?.showCell?.(
                globe?.index ?? null,
                progress,
                globe?.connected,
                globe?.rotation,
                globe?.path,
            );
            if ( savedPendulum ) {
                room.experiment.restore( savedPendulum );
                savedPendulum = undefined;
            }
            // A drag can send several input events between two frames.
            // Only redraw the board for the final position.
            if ( seekTick !== undefined ) {
                room.experiment.seek( seekTick );
                seekTick = undefined;
            }
            if ( swinging ) {
                lastSwing ??= now;
                const ticks = Math.floor( ( now - lastSwing ) / ( 1000 * stepTime ) );
                if ( ticks > 0 ) {
                    // Discard large gaps after a suspended tab or a slow frame.
                    room.experiment.advance( Math.min( ticks, 0.25 / stepTime ) );
                    lastSwing += ticks * 1000 * stepTime;
                }
            }
            room.update(
                view.yaw,
                fade?.from ?? slide,
                slide,
                film ? room.steps : step,
                artwork === room.sign ? held : undefined,
            );
            // Schedule the next distinct image. Camera movements can still
            // run at the full display rate between those frames.
            clearTimeout( slideTimer );
            if ( step < steps ) {
                const next = fade.start + ( step + 1 ) * frameTime;
                slideTimer = setTimeout( requestFrame, Math.max( 0, next - performance.now() - 8 ) );
            } else {
                if ( fade?.start !== undefined ) fade = null;
                if ( swinging )
                    slideTimer = setTimeout(
                        requestFrame,
                        Math.max( 0, now + frameTime - performance.now() - 8 ),
                    );
            }
            renderer.render( room.scene, camera );
            const hiddenPoints = points( rooms[ roomIndex ].id, view.yaw ).map(
                ( p, slot ) => edgeOn( view.yaw, slot ) || room.obscured( p, view ),
            );
            // On a small screen the pin can intercept a date in the bottom row.
            if ( archive?.start && view.zoom > 1 && visibleWalls( view.yaw )[ 1 ] === 'north' )
                hiddenPoints[ 2 ] = true;
            // A pin over the model can intercept a ruler or a bar.
            if ( sample && view.zoom > 1 ) {
                const [ side, end ] = visibleWalls( view.yaw );
                if ( selectedExhibit === 4 && end === 'south' ) hiddenPoints[ 2 ] = true;
                if ( selectedExhibit === 3 && side === 'east' ) hiddenPoints[ 0 ] = true;
            }
            if ( publication?.cards && view.zoom > 1 && visibleWalls( view.yaw )[ 0 ] === 'west' )
                hiddenPoints[ 0 ] = true;
            const waiting = Boolean( fade && fade.start === undefined );
            port.postMessage( {
                type: 'room',
                revision,
                view,
                hiddenPoints,
                moves,
                reading: pendulumOpen ? room.experiment.reading() : undefined,
                artwork: artwork && { exhibit: selectedExhibit, frame: artwork.frame },
                missing: room.missing,
                waiting,
            } );
        } catch {
            unavailable();
        }
    }

    // Raycaster also tests invisible objects. Exclude hidden walls and slides.
    function firstHit() {
        const room = models.get( roomIndex );
        if ( !room ) return null;
        const visible = [];
        room.scene.traverseVisible( ( object ) => {
            if ( object.isMesh ) visible.push( object );
        } );
        return ray.intersectObjects( visible, false ).find( insideSection );
    }

    function hitAt( position ) {
        ray.setFromCamera( position, camera );
        return firstHit();
    }

    // Test the proposed center, including any moves still in progress.
    // A rectangular bound alone can leave the camera looking at empty sky
    // near the edge of a circular plaza or above a low desk.
    function onModel( { x, y, z, pitch, yaw } ) {
        const { origin, direction } = ray.ray;
        direction.setFromSphericalCoords( 1, Math.PI / 2 - pitch, yaw );
        origin.set( x, y, z ).addScaledVector( direction, cameraDistance );
        direction.negate();
        return firstHit();
    }

    function pick( position ) {
        const hit = hitAt( position );
        if ( !hit ) return null;
        const data = hit.object.userData;
        // The first click opens a screen. Its controls become active in close-up.
        if ( data.pick && data.exhibit === selectedExhibit )
            return data.pick( hit.uv, ray.ray, selectedItem, hit.point );
        if ( publication && selectedExhibit === 1 && data.exhibit?.[ 0 ] === 1 ) {
            const side = data.exhibit[ 1 ];
            if ( side < 0 )
                return publication.previous == null ? null : [ 1, side, 'Previous publication' ];
            return publication.next == null ? null : [ 1, side, 'Next publication' ];
        }
        const index = models.get( roomIndex ).experiment?.cellAt?.( hit );
        if ( index !== undefined ) return [ data.exhibit, index ];
        return data.exhibits?.[ hit.instanceId ] ?? data.exhibit ?? null;
    }

    function frameDetail( pose, zoom, from, to ) {
        if ( from && ( from.x || from.y || to ) ) {
            const target = reframe( pose, size, zoom, from, to );
            const hit = onModel( target );
            if ( hit ) return limitPivot( target, rooms[ roomIndex ].id, hit.point );
        }
        // At the silhouette, zoom in place instead of letting a gesture
        // carry the model off the screen.
        return { ...( to ? view : pose ), zoom };
    }

    // WebGL normally discards the drawing buffer after presenting it.
    // Redraw the last camera and scene once and start the copy in the
    // same task. This does not advance a simulation or start a frame loop.
    async function snapshot( { reply, revision: expected } ) {
        let image;
        try {
            const room = models.get( roomIndex );
            if (
                room &&
                revision === expected &&
                !hidden &&
                !renderer.getContext().isContextLost()
            ) {
                renderer.render( room.scene, camera );
                image = canvas.convertToBlob
                    ? await canvas.convertToBlob()
                    : await new Promise( ( resolve ) => canvas.toBlob( resolve ) );
            }
        } catch {
            // An encoding failure affects only the photograph.
        }
        reply.postMessage( image );
        reply.close();
    }

    port.onmessage = ( { data } ) => {
        switch ( data.type ) {
            case 'dispose':
                dispose();
                break;
            case 'snapshot':
                snapshot( data );
                break;
            case 'show':
                size = data.size;
                show( data );
                break;
            case 'resize':
                size = data.size;
                requestFrame();
                break;
            case 'retry':
                models.get( roomIndex )?.retry();
                requestFrame();
                break;
            case 'turn': {
                const pose = flight?.target ?? view;
                moveTo( {
                    ...( returnView ? pose : front ),
                    pitch: pose.pitch,
                    yaw: pose.yaw + data.direction * quarterTurn,
                } );
                break;
            }
            case 'tilt': {
                const pose = flight?.target ?? view;
                const pitch = limitPitch( pose.pitch + ( data.direction * Math.PI ) / 15 );
                if ( pitch !== pose.pitch ) moveTo( { ...pose, pitch } );
                break;
            }
            case 'detail':
                detail( data.active );
                break;
            case 'zoom': {
                if ( !returnView ) break;
                const pose = flight?.target ?? view;
                const zoom = limitZoom( pose.zoom * 2 ** ( data.steps / 2 ), size.id, selectedExhibit );
                if ( pose.zoom !== zoom ) moveTo( frameDetail( pose, zoom, data.anchor ), !!data.anchor );
                break;
            }
            case 'transform': {
                if ( !returnView ) break;
                if ( data.start ) dragFrom = { ...view };
                flight = null;
                dragUpdates++;
                const zoom = limitZoom( dragFrom.zoom * data.factor, size.id, selectedExhibit );
                Object.assign( view, frameDetail( dragFrom, zoom, data.from, data.to ) );
                requestFrame();
                break;
            }
            case 'pan': {
                if ( !returnView ) break;
                const pose = flight?.target ?? view;
                const target = pan( pose, data.x, data.y, rooms[ roomIndex ].id );
                // Allow one step across a gap between nearby objects.
                if ( onModel( target ) || onModel( pose ) ) moveTo( target );
                break;
            }
            case 'center': {
                if ( !returnView ) break;
                const hit = hitAt( data );
                if ( hit && hit.object.name !== 'Section' ) {
                    const { x, y, z } = hit.point;
                    moveTo( { ...view, x, y, z, zoom: flight?.target.zoom ?? view.zoom } );
                }
                break;
            }
            case 'reset':
                moveTo( { ...front, yaw: nearestYaw( view.yaw, front.yaw ) } );
                break;
            case 'drag':
                drag( data );
                break;
            case 'slide': {
                if ( roomIndex !== data.index || data.slide === slide ) break;
                const room = model( roomIndex );
                const waiting = room.sign && !room.sign.ready;
                if ( waiting ) room.sign.request();
                const now = performance.now();
                const reversing = fade?.start !== undefined && fade.from === data.slide;
                // Resume a hand-picked frame without jumping to the start.
                const elapsed =
                    room.sign && selectedExhibit === 0 && selectedItem
                        ? ( data.slide ? selectedItem - 1 : room.steps + 1 - selectedItem ) *
                          frameTime
                        : reversing
                          ? Math.max( 0, room.steps * frameTime - ( now - fade.start ) )
                          : 0;
                // Keep the poster still until the first frame is available.
                // A second click during the download cancels the transition.
                fade =
                    waiting && data.slide === 0
                        ? null
                        : {
                              from: slide,
                              start: waiting ? undefined : now - elapsed,
                              elapsed,
                              wall: room.slideWall,
                          };
                slide = data.slide;
                requestFrame();
                break;
            }
            case 'project':
                if ( roomIndex === data.index && archive ) {
                    archive = data.archive;
                    if ( data.slide !== undefined ) {
                        slide = data.slide;
                        fade = null;
                    }
                    models.get( roomIndex )?.experiment.project( archive );
                    requestFrame();
                }
                break;
            case 'read':
                if ( roomIndex === data.index && publication ) {
                    publication = data.record;
                    requestFrame();
                }
                break;
            case 'sample':
                if ( roomIndex === data.index && sample ) {
                    sample = data.sample;
                    requestFrame();
                }
                break;
            case 'section':
                if ( roomIndex === data.index && sectionAngle !== null ) {
                    sectionAngle = data.angle;
                    sectionProbe = data.probe;
                    requestFrame();
                }
                break;
            case 'cut':
                if ( roomIndex === data.index && cutDepth !== null ) {
                    cutDepth = data.depth;
                    across = data.across;
                    requestFrame();
                }
                break;
            case 'pendulum': {
                const pendulum = models.get( roomIndex )?.experiment;
                if ( roomIndex !== data.index || !pendulumOpen || !pendulum ) break;
                if ( data.action === 'compare' ) pendulum.compare( data.value );
                else {
                    swinging = data.action === 'play' && !size.reducedMotion;
                    lastSwing = undefined;
                    if ( data.action === 'step' )
                        seekTick = ( seekTick ?? pendulum.reading().tick ) + data.value * stepTicks;
                    if ( data.action === 'seek' ) seekTick = data.value;
                    if ( data.action === 'compareAt' ) {
                        seekTick = undefined;
                        pendulum.restore( {
                            first: 0,
                            tick: data.value / stepTime,
                            comparing: true,
                        } );
                    }
                    if ( data.action === 'reset' ) {
                        seekTick = undefined;
                        pendulum.reset( true );
                    }
                }
                requestFrame();
                break;
            }
            case 'assembly': {
                const film = models.get( roomIndex )?.assembly;
                if ( !film || roomIndex !== data.index ) break;
                if ( data.action === 'stop' ) {
                    if ( fade?.film ) {
                        fade = null;
                        clearTimeout( slideTimer );
                        film.seek( film.last );
                        requestFrame();
                    }
                    break;
                }
                film.request();
                fade = { film, wall: 'east', manual: data.action === 'replay' };
                requestFrame();
                break;
            }
            case 'pick':
                port.postMessage( { ...data, index: roomIndex, exhibit: pick( data ) } );
                break;
            case 'visibility':
                hidden = data.hidden;
                lastSwing = undefined;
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

    return dispose;

    function dispose() {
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
    }
}
