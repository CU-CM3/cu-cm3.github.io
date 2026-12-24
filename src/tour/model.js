import {
    BoxGeometry,
    CanvasTexture,
    Color,
    CylinderGeometry,
    DirectionalLight,
    Group,
    HemisphereLight,
    InstancedMesh,
    Matrix4,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    Object3D,
    PlaneGeometry,
    PointLight,
    Scene,
    SphereGeometry,
    SpotLight,
    SRGBColorSpace,
    TorusGeometry,
} from 'three';
import { folding, lettering } from './artwork.js';
import { cutaway } from './cutaway.js';
import { createFinishes } from './finishes.js';
import { daylight } from './lighting.js';
import { occlusion } from './occlusion.js';
import { roundedBox } from './profiles.js';
import { front } from './view.js';

// The rooms share shapes, finishes and prints. The tour owns the GPU resources.
export function createStudio( files, redraw, emblem ) {
    const box = new BoxGeometry();
    const bevel = roundedBox( 1, 1, 1, 1, 0.045 );
    const softBox = roundedBox( 1, 1, 1, 2, 0.21 );
    const button = roundedBox( 1, 1, 1, 1, 0.19 );
    const sphere = new SphereGeometry( 0.5, 24, 16 );
    const bead = new SphereGeometry( 0.5, 12, 8 );
    const cylinder = new CylinderGeometry( 0.5, 0.5, 1, 64 );
    const rod = new CylinderGeometry( 0.5, 0.5, 1, 16 );
    const taper = new CylinderGeometry( 0.34, 0.5, 1, 24 );
    const ring = new TorusGeometry( 0.46, 0.04, 12, 48 ).rotateX( Math.PI / 2 );
    const loop = new TorusGeometry( 0.44, 0.06, 6, 16 ).rotateX( Math.PI / 2 );
    const plane = new PlaneGeometry();
    const resources = new Set( [
        box,
        bevel,
        softBox,
        button,
        sphere,
        bead,
        cylinder,
        rod,
        taper,
        ring,
        loop,
        plane,
    ] );
    const forms = new Map();
    const lighting = daylight( own );
    const ambient = occlusion( own, lighting );
    const section = cutaway( own, ambient );
    const finish = createFinishes( own, ambient );
    const prints = new WeakMap();
    const painters = new WeakMap();
    const pictures = new Map();
    const requests = new AbortController();
    const uploaded = new Set();

    function uploadedPrint( texture ) {
        uploaded.add( texture );
    }

    function own( resource ) {
        resources.add( resource );
        if ( resource.isCanvasTexture ) resource.onUpdate = uploadedPrint;
        // The cutaway makes a material per wall. All copies use the same sheet.
        if ( resource.isMaterial && painters.has( resource.map ) )
            resource.onBeforeRender = painters.get( resource.map );
        return resource;
    }

    function surface( width, height ) {
        return typeof OffscreenCanvas === 'function'
            ? new OffscreenCanvas( width, height )
            : Object.assign( document.createElement( 'canvas' ), { width, height } );
    }

    // A sign or a rug can be painted again from its drawing instructions.
    // Allocate its pixels only when the renderer first sees it in this room.
    function canvasMap( width, height, draw ) {
        const sheet = surface( width, draw ? 0 : height );
        const texture = own( new CanvasTexture( sheet ) );
        texture.colorSpace = SRGBColorSpace;
        if ( draw )
            painters.set( texture, function () {
                // A film can temporarily take the place of its poster.
                if ( this.map !== texture || sheet.height ) return;
                sheet.height = height;
                const ctx = sheet.getContext( '2d' );
                if ( ctx ) draw( ctx );
                texture.needsUpdate = true;
            } );
        return texture;
    }

    // The owner of a blank sheet updates it in place. Keep its contents
    // across visits, including any photographs that arrive in the meantime.
    function blank( width, height, { backlit, transparent } = {} ) {
        return print( width, height, null, transparent, backlit );
    }

    function print( width, height, draw, transparent = false, backlit = false ) {
        // The ink on a page or a sign receives the same shadows as its support.
        // Displays emit part of their own light, but still respond to the room.
        if ( draw && prints.has( draw ) ) return prints.get( draw );
        const texture = canvasMap( width, height, draw );
        texture.anisotropy = 4;
        const material = own(
            new MeshStandardMaterial( {
                map: texture,
                roughness: 0.88,
                transparent,
                depthWrite: !transparent,
                alphaTest: transparent ? 0.01 : 0,
            } ),
        );
        if ( backlit ) {
            material.color.setScalar( 0.36 );
            material.emissive.setScalar( 0.66 );
            material.emissiveMap = texture;
        }
        material.onBeforeCompile = ambient.shade;
        if ( draw ) prints.set( draw, material );
        return material;
    }

    async function readImage( file, signal = requests.signal, cache ) {
        try {
            let blob = cache?.blob;
            if ( !blob ) {
                const response = await fetch( files.get( file ), { signal } );
                if ( !response.ok ) return;
                blob = await response.blob();
            }
            const image = await createImageBitmap( blob );
            if ( cache ) cache.blob = blob;
            if ( !signal.aborted ) return image;
            image.close();
        } catch {
            // An unavailable print should not interrupt room navigation.
        }
    }

    function paintPicture( texture, image, contain ) {
        const ctx = texture.image.getContext( '2d' );
        const { width, height } = ctx.canvas;
        // Keep the complete scientific figure or journal cover inside the frame.
        const fit = contain ? Math.min : Math.max;
        const factor = fit( width / image.width, height / image.height );
        const w = image.width * factor;
        const h = image.height * factor;
        ctx.fillStyle = 'white';
        ctx.fillRect( 0, 0, width, height );
        ctx.drawImage( image, ( width - w ) / 2, ( height - h ) / 2, w, h );
        texture.needsUpdate = true;
    }

    async function loadPicture( file, texture, contain ) {
        const image = await readImage( file );
        if ( !image ) return;
        try {
            paintPicture( texture, image, contain );
            redraw();
            return true;
        } finally {
            image.close();
        }
    }

    function placeholder( ctx ) {
        const { width, height } = ctx.canvas;
        ctx.fillStyle = '#f8fbff';
        ctx.fillRect( 0, 0, width, height );
        ctx.fillStyle = '#315879';
        ctx.textAlign = 'center';
        ctx.font = 'bold 90px Georgia';
        ctx.fillText( 'CM³', width / 2, height / 2 + 30 );
    }

    function pictureFrame( ratio, backlit ) {
        const frame = blank( 512, Math.round( 512 / ratio ), { backlit } );
        const ctx = frame.map.image.getContext( '2d' );
        if ( ctx ) placeholder( ctx );
        return frame;
    }

    function getPicture( file, ratio, contain, backlit ) {
        const key = file + ':' + ratio + ':' + contain + ':' + backlit;
        if ( pictures.has( key ) ) return pictures.get( key );
        let loaded;
        const material = pictureFrame( ratio, backlit );
        async function load() {
            const ok = await ( loaded ??= loadPicture( file, material.map, contain ) );
            if ( !ok ) loaded = undefined;
            return ok;
        }
        pictures.set( key, { material, load } );
        return pictures.get( key );
    }

    const mark = emblem && surface( emblem.width, emblem.height );
    mark?.getContext( '2d' )?.putImageData( emblem, 0, 0 );
    const badge =
        mark &&
        print(
            512,
            512,
            ( ctx ) => {
                ctx.beginPath();
                ctx.arc( 256, 256, 249, 0, 2 * Math.PI );
                ctx.fillStyle = '#fffdf5';
                ctx.fill();
                ctx.lineWidth = 10;
                ctx.strokeStyle = '#e9bd72';
                ctx.stroke();
                ctx.drawImage( mark, 54, 47, 404, 418 );
            },
            true,
        );

    function build( furnish, initialYaw = front.yaw ) {
        const scene = new Scene();
        scene.add( new HemisphereLight( 0xe0f1ff, 0xffdbc2, 1.28 ) );

        // Share one instanced mesh per shape within each wall. Objects on
        // the floor stay visible even when their nearest wall is cut away.
        let layer = scene;
        const batches = new Map( [ [ scene, new Map() ] ] );
        const walls = new Map();
        const surfaces = new Set();
        function tabletop( y ) {
            const m = origin.matrix.elements;
            surfaces.add( m[ 13 ] + m[ 5 ] * y );
        }
        const screens = [];
        let sign;
        let assembly;
        let slideWall;
        const transform = new Object3D();
        let origin = new Object3D();
        let exhibit;
        let opening;
        let floorWidth = 0;
        let diagonal = 0;
        function sunlight( x, y, z, width, height, slope, columns, rail, blind ) {
            const frame = new Matrix4().makeTranslation( x, y, z ).premultiply( origin.matrix );
            opening = { frame, width, height, slope, columns, rail, blind };
        }
        // Preserve the exhibit number when individual pieces become a single mesh.
        function display( number, draw ) {
            const previous = exhibit;
            exhibit = number;
            const result = draw();
            exhibit = previous;
            return result;
        }
        function at( x, y, z, angle, draw, size = 1, pitch = 0, roll = 0 ) {
            const parent = origin;
            origin = new Object3D();
            origin.position.set( x, y, z );
            origin.rotation.set( pitch, angle, roll, 'YXZ' );
            // The office plan stores independent dimensions for small items.
            if ( Array.isArray( size ) ) origin.scale.set( ...size );
            else origin.scale.setScalar( size );
            origin.updateMatrix();
            origin.matrix.premultiply( parent.matrix );
            const result = draw();
            origin = parent;
            return result;
        }
        function wall( side, draw ) {
            if ( !walls.has( side ) ) {
                const group = new Group();
                group.name = side;
                scene.add( group );
                walls.set( side, group );
                batches.set( group, new Map() );
            }
            const parent = layer;
            layer = walls.get( side );
            draw();
            layer = parent;
        }
        function part( geometry, x, y, z, width, height, depth, color, yaw = 0, tilt = 0 ) {
            if ( geometry === cylinder && Math.max( width, depth ) < 0.48 ) geometry = rod;
            if ( geometry === sphere && Math.max( width, height, depth ) < 0.45 ) geometry = bead;
            if ( geometry === softBox && Math.max( width, height, depth ) < 0.6 ) geometry = button;
            if ( geometry === ring && Math.max( width, depth ) < 0.31 ) geometry = loop;
            transform.position.set( x, y, z );
            transform.rotation.set( 0, yaw, tilt, 'YXZ' );
            transform.scale.set( width, height, depth );
            transform.updateMatrix();
            const shapes = batches.get( layer );
            if ( !shapes.has( geometry ) ) shapes.set( geometry, new Map() );
            const finishes = shapes.get( geometry );
            const material = finish( color.finish ?? 'paint', geometry.hasAttribute( 'color' ) );
            if ( !finishes.has( material ) ) finishes.set( material, [] );
            finishes.get( material ).push( {
                matrix: transform.matrix.clone().premultiply( origin.matrix ),
                color: new Color( color.color ?? color ),
                exhibit,
            } );
        }
        function shape( make, ...args ) {
            if ( !forms.has( make ) ) forms.set( make, own( make() ) );
            part( forms.get( make ), ...args );
        }
        function glow( x, y, z, color, power, distance ) {
            const lamp = new PointLight( color, power, distance );
            lamp.position.set( x, y, z ).applyMatrix4( origin.matrix );
            layer.add( lamp );
        }
        // The track lights stay on even where a section cuts away their
        // housings. This keeps the light on the exhibits fixed during a turn.
        function spotlight( x, y, z ) {
            const lamp = new SpotLight( 0xffe4b9, 0.72, 2.9, 0.646, 0.91 );
            lamp.position.set( x, y, z ).applyMatrix4( origin.matrix );
            lamp.target.position.set( x, y - 1, z ).applyMatrix4( origin.matrix );
            scene.add( lamp, lamp.target );
        }
        function stem( [ x1, y1, z1 ], [ x2, y2, z2 ], diameter, color ) {
            const x = x2 - x1;
            const y = y2 - y1;
            const z = z2 - z1;
            part(
                rod,
                x1 + x / 2,
                y1 + y / 2,
                z1 + z / 2,
                diameter,
                Math.hypot( x, y, z ),
                diameter,
                color,
                Math.atan2( -z, x ),
                -Math.atan2( Math.hypot( x, z ), y ),
            );
        }
        function panel( material, x, y, z, width, height, flat = false, surface = plane ) {
            if ( Array.isArray( material ) ) {
                // Crossfade on the GPU. Only the two participating prints are
                // drawn during a transition, and each texture is uploaded once.
                const slides = material.map( ( original ) => {
                    const copy = own( original.clone() );
                    copy.onBeforeCompile = original.onBeforeCompile;
                    copy.transparent = true;
                    copy.depthWrite = false;
                    return panel( copy, x, y, z, width, height, flat, surface );
                } );
                screens.push( slides );
                slideWall = layer.name;
                return;
            }
            const face = new Mesh( surface, section.mount( layer.name, material ) );
            face.receiveShadow = true;
            face.userData.exhibit = exhibit;
            face.position.set( x, y, z );
            if ( flat ) face.rotation.x = -Math.PI / 2;
            face.scale.set( width, height, 1 );
            face.applyMatrix4( origin.matrix );
            layer.add( face );
            return face;
        }

        // Keep the soft contact under the plinth separate from the lit floor.
        // It can never receive clicks or cover a solid object in the scene.
        function ground( width, depth, inset, radius = 0 ) {
            floorWidth = Math.max( width, depth );
            diagonal = radius === Infinity ? floorWidth : Math.hypot( width, depth );
            const size = 512;
            const pad = 0.55;
            const map = canvasMap( size, size, ( ctx ) => {
                const sx = size / ( width + pad * 2 );
                const sy = size / ( depth + pad * 2 );
                ctx.scale( sx, sy );
                ctx.translate( pad, pad );
                if ( radius === Infinity )
                    ctx.ellipse( width / 2, depth / 2, width / 2, depth / 2, 0, 0, Math.PI * 2 );
                else if ( radius && ctx.roundRect ) ctx.roundRect( 0, 0, width, depth, radius );
                else ctx.rect( 0, 0, width, depth );
                ctx.fillStyle = '#18334d';
                ctx.shadowColor = '#18334d';
                ctx.shadowOffsetX = 0.012 * sx;
                ctx.shadowOffsetY = -0.03 * sy;
                for ( const [ blur, opacity ] of [
                    [ 0.36, 0.19 ],
                    [ 0.096, 0.24 ],
                ] ) {
                    ctx.shadowBlur = blur * sy;
                    ctx.globalAlpha = opacity;
                    ctx.fill();
                }
            } );
            const material = own(
                new MeshBasicMaterial( { map, transparent: true, depthWrite: false } ),
            );
            const shadow = panel( material, 0, inset, 0, width + pad * 2, depth + pad * 2, true );
            shadow.receiveShadow = false;
            shadow.renderOrder = -1;
            shadow.raycast = () => {};
        }
        // A hidden wall needs no downloads. Start its requests on the first
        // turn that reveals it, then reuse the cached materials on later visits.
        const loads = new Map();
        const missing = new Map();
        function queue( load ) {
            if ( !loads.has( layer ) ) loads.set( layer, [] );
            loads.get( layer ).push( load );
        }
        async function loadPrint( group, start ) {
            const ok = await start();
            if ( !ok && !requests.signal.aborted ) {
                if ( !missing.has( group ) ) missing.set( group, [] );
                missing.get( group ).push( start );
                redraw();
            }
            return ok;
        }
        function retry() {
            for ( const [ group, tasks ] of missing ) {
                if ( !group.visible ) continue;
                loads.set( group, tasks );
                missing.delete( group );
            }
        }
        // Retire pending requests and retries when the photographs change.
        // Use a separate queue so a change cannot cancel other prints on the wall.
        let board;
        function replacePhotos( photos, wall = scene ) {
            board ??= {
                get visible() {
                    return wall.visible;
                },
            };
            missing.delete( board );
            board.requests?.abort();
            const page = new AbortController();
            board.requests = page;
            const { signal } = page;
            // The page signal also detaches this listener on the next turn.
            requests.signal.addEventListener( 'abort', () => page.abort(), { signal } );
            loads.set(
                board,
                photos.map( ( { file, paint } ) => async () => {
                    const image = await readImage( file, signal );
                    try {
                        if ( signal.aborted ) return true;
                        if ( !image ) return false;
                        paint( image );
                        redraw();
                        return true;
                    } finally {
                        image?.close();
                    }
                } ),
            );
        }
        // A gallery topic reuses the same set of slides on the lab wall.
        // The other topics need neither downloads nor their own GPU textures.
        function projector( ratio, capacity ) {
            const wall = layer;
            const slides = Array.from( { length: capacity }, () => pictureFrame( ratio, true ) );
            let current;
            function project( { topic, files } ) {
                if ( current === topic ) return;
                current = topic;
                const images = files.map( ( file, index ) => {
                    const { map } = slides[ index ];
                    const ctx = map.image.getContext( '2d' );
                    if ( ctx ) placeholder( ctx );
                    map.needsUpdate = true;
                    return { file, paint: ( image ) => paintPicture( map, image, true ) };
                } );
                replacePhotos( images, wall );
            }
            return { slides, project };
        }
        function film( { file, columns, rows, count }, poster ) {
            const wall = layer;
            const material = section.mount( wall.name, poster );
            const backlit = !!poster.emissiveMap;
            const last = count - 1;
            let current = 0;
            const cache = {};
            let active = true;
            let image;
            let texture;
            let drawn;

            // Upload just one frame. Mipmaps then stop at its edges and
            // cannot pick up pixels from an adjacent row of the sheet.
            function paint( frame ) {
                const { width, height } = texture.image;
                const ctx = texture.image.getContext( '2d' );
                ctx.drawImage(
                    image,
                    ( frame % columns ) * width,
                    Math.floor( frame / columns ) * height,
                    width,
                    height,
                    0,
                    0,
                    width,
                    height,
                );
                texture.needsUpdate = true;
                drawn = frame;
            }

            function seek( frame ) {
                current = frame;
                // The full-resolution mark matches opposite ends of the two sequences.
                const atRest = mark && frame === ( backlit ? 0 : last );
                // A shared link can start on the lettering or an intermediate
                // frame without first running the animation.
                if ( !atRest ) {
                    if ( !image ) request();
                    else if ( frame !== drawn ) paint( frame );
                }
                material.map = atRest || frame !== drawn ? poster.map : texture;
                if ( backlit ) material.emissiveMap = material.map;
            }
            async function load() {
                active = true;
                const sheet = await readImage( file, requests.signal, cache );
                if ( !active ) {
                    sheet?.close();
                    requested = false;
                    return true;
                }
                if ( !sheet ) return;
                if ( !texture ) {
                    const frame = surface( sheet.width / columns, sheet.height / rows );
                    if ( !frame.getContext( '2d' ) ) {
                        sheet.close();
                        return;
                    }
                    texture = own( new CanvasTexture( frame ) );
                    texture.colorSpace = SRGBColorSpace;
                    texture.anisotropy = 4;
                }
                image = sheet;
                seek( current );
                redraw();
                return true;
            }
            // Keep the compressed file and the last frame for a return
            // visit. The two decoded sheets alone use nearly 49 MiB.
            function release() {
                active = false;
                if ( !image ) return;
                image.close();
                image = undefined;
                requested = false;
            }
            requests.signal.addEventListener( 'abort', release, { once: true } );
            // The still emblem is already available. Download a sheet only
            // when a visitor starts that sequence or its poster is missing.
            let requested = !mark;
            if ( requested ) queue( load );
            function request() {
                active = true;
                if ( requested ) return;
                requested = true;
                loadPrint( wall, load );
            }
            return {
                material,
                seek,
                request,
                release,
                last,
                get frame() {
                    return current + 1;
                },
                get ready() {
                    return !!image;
                },
            };
        }
        function insignia() {
            const screen = print(
                800,
                496,
                ( ctx ) => {
                    ctx.fillStyle = 'white';
                    ctx.fillRect( 0, 0, 800, 496 );
                    // Align the poster with the first frame of the lettering transition.
                    if ( mark ) ctx.drawImage( mark, 174, 14, 452, 468 );
                },
                false,
                true,
            );
            sign = film( lettering, screen );
            slideWall = layer.name;
            return sign.material;
        }
        function construction() {
            // Soft light reflected from the west side of the living room.
            // Both the window and the sky light face away from this wall.
            const bounce = new DirectionalLight( 0xe5f3ff, 1.36 );
            bounce.position.set( -1, 0, 0 );
            scene.add( bounce );
            const mural = print( mark?.width ?? 340, mark?.height ?? 352, ( ctx ) => {
                ctx.fillStyle = 'white';
                ctx.fillRect( 0, 0, ctx.canvas.width, ctx.canvas.height );
                if ( mark ) ctx.drawImage( mark, 0, 0 );
            } );
            mural.roughness = finish( 'paint' ).roughness;
            assembly = film( folding, mural );
            assembly.seek( assembly.last );
            return assembly.material;
        }
        function picture( file, ratio, contain, backlit = false ) {
            if ( Array.isArray( file ) ) return file.map( ( name ) => picture( name, ratio, contain, true ) );
            const { material, load } = getPicture(
                file,
                ratio,
                contain ?? file?.startsWith( 'gallery/' ),
                backlit,
            );
            if ( files.has( file ) ) queue( load );
            return material;
        }
        const experiment = furnish( {
            scene,
            at,
            tabletop,
            shape,
            stem,
            glow,
            spotlight,
            sunlight,
            ground,
            shade: ambient.shade,
            updateShadows: () => lighting.invalidate( scene ),
            wall,
            cap: ( radius, profile ) => section.cap( layer, radius, origin.matrix, profile ),
            badge,
            insignia,
            construction,
            own,
            panel,
            print,
            blank,
            picture,
            replacePhotos,
            projector,
            display,
            box: part.bind( null, box ),
            bevel: part.bind( null, bevel ),
            softBox: part.bind( null, softBox ),
            sphere: part.bind( null, sphere ),
            cylinder: part.bind( null, cylinder ),
            taper: part.bind( null, taper ),
            ring: part.bind( null, ring ),
        } );
        for ( const [ group, shapes ] of batches ) {
            for ( const [ geometry, finishes ] of shapes ) {
                for ( const [ material, parts ] of finishes ) {
                    const surface = section.mount( group.name, material, true );
                    const batch = own( new InstancedMesh( geometry, surface, parts.length ) );
                    // Cutaway walls can receive shadows. They must never block
                    // the light when the camera looks through them.
                    batch.castShadow = group === scene;
                    batch.receiveShadow = true;
                    batch.userData.exhibits = parts.map( ( part ) => part.exhibit );
                    parts.forEach( ( { matrix, color }, index ) => {
                        batch.setMatrixAt( index, matrix );
                        batch.setColorAt( index, color );
                    } );
                    group.add( batch );
                }
            }
        }

        const steps = sign ? sign.last : 18;
        function update( yaw, from = 0, to = 0, step = steps, letteringFrame ) {
            if ( lighting.illuminate( scene, opening, diagonal ) )
                ambient.update( scene, walls, surfaces, floorWidth );
            if ( walls.size ) section.update( walls, yaw );
            sign?.seek( letteringFrame ?? ( to === 1 ? step : steps - step ) );
            const progress = step / steps;
            for ( const slides of screens ) {
                slides.forEach( ( face, index ) => {
                    const incoming = index === to;
                    face.visible = incoming || ( index === from && progress < 1 );
                    face.renderOrder = incoming ? 2 : 1;
                    face.material.opacity = incoming ? progress * progress * ( 3 - 2 * progress ) : 1;
                } );
            }
            const pending = [];
            for ( const [ group, tasks ] of loads ) {
                if ( !group.visible ) continue;
                loads.delete( group );
                for ( const start of tasks ) pending.push( loadPrint( group, start ) );
            }
            return pending;
        }
        const ready = Promise.all( update( initialYaw ) );
        return {
            scene,
            update,
            experiment,
            leave() {
                experiment?.reset?.();
                sign?.release();
                assembly?.release();
                // Discard the GPU copies and the pixels we can paint again.
                for ( const map of uploaded ) {
                    map.dispose();
                    if ( painters.has( map ) ) map.image.height = 0;
                }
                uploaded.clear();
            },
            obscured: ambient.obscured,
            ready,
            steps,
            sign,
            assembly,
            slideWall,
            retry,
            get missing() {
                for ( const group of missing.keys() ) if ( group.visible ) return true;
                return false;
            },
        };
    }

    function dispose() {
        requests.abort();
        for ( const resource of resources ) {
            resource.dispose();
            if ( resource.isCanvasTexture ) resource.image.height = 0;
        }
        if ( mark ) mark.height = 0;
        resources.clear();
        uploaded.clear();
        pictures.clear();
    }
    return { build, dispose };
}
