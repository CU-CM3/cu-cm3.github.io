import {
    BoxGeometry,
    CanvasTexture,
    Color,
    CylinderGeometry,
    DirectionalLight,
    Group,
    HemisphereLight,
    InstancedMesh,
    Mesh,
    MeshBasicMaterial,
    MeshLambertMaterial,
    Object3D,
    PlaneGeometry,
    Scene,
    SphereGeometry,
    SRGBColorSpace,
    Texture,
    TorusGeometry,
} from 'three';
import { front, visibleWalls } from './view.js';

// The rooms share shapes, finishes and prints. The tour owns the GPU resources.
export function createStudio( files, redraw, emblem ) {
    const box = new BoxGeometry();
    const sphere = new SphereGeometry( 0.5, 16, 12 );
    const cylinder = new CylinderGeometry( 0.5, 0.5, 1, 48 );
    const ring = new TorusGeometry( 0.46, 0.04, 12, 48 ).rotateX( Math.PI / 2 );
    const plane = new PlaneGeometry();
    const paint = new MeshLambertMaterial();
    const resources = new Set( [ box, sphere, cylinder, ring, plane, paint ] );
    const prints = new WeakMap();
    const pictures = new Map();
    const requests = new AbortController();

    function own( resource ) {
        resources.add( resource );
        return resource;
    }

    function print( width, height, draw, transparent = false ) {
        // Reuse each fixed design (the skyline, logo and floor shadow) across rooms.
        if ( prints.has( draw ) ) return prints.get( draw );
        const sheet =
            typeof OffscreenCanvas === 'function'
                ? new OffscreenCanvas( width, height )
                : Object.assign( document.createElement( 'canvas' ), { width, height } );
        const texture = own( new CanvasTexture( sheet ) );
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 4;
        const ctx = sheet.getContext( '2d' );
        if ( ctx ) draw( ctx, texture );
        const material = own(
            new MeshBasicMaterial( { map: texture, transparent, depthWrite: !transparent } ),
        );
        prints.set( draw, material );
        return material;
    }

    async function readImage( file ) {
        const { signal } = requests;
        try {
            const response = await fetch( files.get( file ), { signal } );
            if ( !response.ok ) return;
            const image = await createImageBitmap( await response.blob() );
            if ( !signal.aborted ) return image;
            image.close();
        } catch {
            // An unavailable print should not interrupt room navigation.
        }
    }

    async function loadPicture( file, texture, contain ) {
        const image = await readImage( file );
        if ( !image ) return;
        try {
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
            redraw();
            return true;
        } finally {
            image.close();
        }
    }

    function getPicture( file, ratio, contain ) {
        const key = file + ':' + ratio + ':' + contain;
        if ( pictures.has( key ) ) return pictures.get( key );
        const width = 512;
        const height = Math.round( width / ratio );
        let loaded;
        const material = print( width, height, ( ctx ) => {
            ctx.fillStyle = '#f8fbff';
            ctx.fillRect( 0, 0, width, height );
            ctx.fillStyle = '#315879';
            ctx.textAlign = 'center';
            ctx.font = 'bold 90px Georgia';
            ctx.fillText( 'CM³', width / 2, height / 2 + 30 );
        } );
        async function load() {
            const ok = await ( loaded ??= loadPicture( file, material.map, contain ) );
            if ( !ok ) loaded = undefined;
            return ok;
        }
        pictures.set( key, { material, load } );
        return pictures.get( key );
    }

    const badge =
        emblem &&
        print(
            emblem.width,
            emblem.height,
            ( ctx ) => {
                ctx.putImageData( emblem, 0, 0 );
            },
            true,
        );

    // Use the site emblem until the animation arrives. Remember the selected
    // frame if the visitor steps through the assembly while it loads.
    function film( file, columns, rows, width, stages = [] ) {
        const material = print( width, 248, ( ctx ) => {
            ctx.fillStyle = 'white';
            ctx.fillRect( 0, 0, width, 248 );
            if ( badge ) ctx.drawImage( badge.map.image, width / 2 - 112, 12, 224, 224 );
        } );
        let current = 0;
        let texture;
        function seek( frame ) {
            current = frame;
            texture?.offset.set(
                ( frame % columns ) / columns,
                ( Math.floor( frame / columns ) + 1 ) / rows,
            );
        }
        async function load() {
            const image = await readImage( file );
            if ( !image ) return;
            texture = own( new Texture( image ) );
            texture.addEventListener( 'dispose', () => image.close() );
            texture.colorSpace = SRGBColorSpace;
            texture.anisotropy = 4;
            // ImageBitmap rows start at the top of the sheet.
            texture.repeat.set( 1 / columns, -1 / rows );
            texture.needsUpdate = true;
            material.map = texture;
            seek( current );
            redraw();
            return true;
        }
        return {
            material,
            seek,
            load,
            last: columns * rows - 1,
            get ready() {
                return !!texture;
            },
            nextStage() {
                seek( stages.find( ( frame ) => frame > current ) ?? 0 );
            },
        };
    }

    function build( furnish, initialYaw = front.yaw ) {
        const scene = new Scene();
        const light = new DirectionalLight( 0xfff4dc, 2.15 );
        light.castShadow = true;
        light.shadow.mapSize.set( 768, 768 );
        light.shadow.normalBias = 0.018;
        light.shadow.bias = -0.0002;
        light.shadow.autoUpdate = false;
        light.shadow.needsUpdate = true;
        own( light.shadow );
        scene.add( new HemisphereLight( 0xeaf6ff, 0xffe1ce, 1.95 ), light );

        // Share one instanced mesh per shape within each wall. Objects on
        // the floor stay visible even when their nearest wall is cut away.
        let layer = scene;
        const batches = new Map( [ [ scene, new Map() ] ] );
        const walls = new Map();
        const screens = [];
        let lightAngle;
        let sign;
        let assembly;
        let slideWall;
        const transform = new Object3D();
        let origin = new Object3D();
        let exhibit;
        // Preserve the exhibit number when individual pieces become a single mesh.
        function display( number, draw ) {
            const previous = exhibit;
            exhibit = number;
            draw();
            exhibit = previous;
        }
        function at( x, y, z, angle, draw ) {
            const parent = origin;
            origin = new Object3D();
            origin.position.set( x, y, z );
            origin.rotation.y = angle;
            origin.updateMatrix();
            origin.matrix.premultiply( parent.matrix );
            draw();
            origin = parent;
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
            transform.position.set( x, y, z );
            transform.rotation.set( 0, yaw, tilt, 'YXZ' );
            transform.scale.set( width, height, depth );
            transform.updateMatrix();
            const shapes = batches.get( layer );
            if ( !shapes.has( geometry ) ) shapes.set( geometry, [] );
            shapes.get( geometry ).push( {
                matrix: transform.matrix.clone().premultiply( origin.matrix ),
                color: new Color( color ),
                exhibit,
            } );
        }
        function panel( material, x, y, z, width, height, flat = false ) {
            if ( Array.isArray( material ) ) {
                // Crossfade on the GPU. Only the two participating prints are
                // drawn during a transition, and each texture is uploaded once.
                const slides = material.map( ( original ) => {
                    const copy = own( original.clone() );
                    copy.transparent = true;
                    copy.depthWrite = false;
                    return panel( copy, x, y, z, width, height, flat );
                } );
                screens.push( slides );
                slideWall = layer.name;
                return;
            }
            const face = new Mesh( plane, material );
            face.userData.exhibit = exhibit;
            face.position.set( x, y, z );
            if ( flat ) face.rotation.x = -Math.PI / 2;
            face.scale.set( width, height, 1 );
            face.applyMatrix4( origin.matrix );
            layer.add( face );
            return face;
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
        function insignia() {
            sign = film( 'cm3-transform', 8, 7, 400 );
            slideWall = layer.name;
            queue( sign.load );
            return sign.material;
        }
        function construction() {
            assembly = film( 'cm3-assembly', 6, 10, 240, [ 14, 30, 47, 59 ] );
            assembly.seek( assembly.last );
            queue( assembly.load );
            return assembly.material;
        }
        function picture( file, ratio, contain ) {
            if ( Array.isArray( file ) ) return file.map( ( name ) => picture( name, ratio, contain ) );
            const { material, load } = getPicture(
                file,
                ratio,
                contain ?? file?.startsWith( 'gallery/' ),
            );
            if ( files.has( file ) ) queue( load );
            return material;
        }
        furnish( {
            scene,
            at,
            wall,
            badge,
            insignia,
            construction,
            own,
            panel,
            print,
            picture,
            display,
            box: part.bind( null, box ),
            sphere: part.bind( null, sphere ),
            cylinder: part.bind( null, cylinder ),
            ring: part.bind( null, ring ),
        } );
        for ( const [ group, shapes ] of batches ) {
            for ( const [ geometry, parts ] of shapes ) {
                const batch = own( new InstancedMesh( geometry, paint, parts.length ) );
                batch.receiveShadow = batch.castShadow = true;
                batch.userData.exhibits = parts.map( ( part ) => part.exhibit );
                parts.forEach( ( { matrix, color }, index ) => {
                    batch.setMatrixAt( index, matrix );
                    batch.setColorAt( index, color );
                } );
                group.add( batch );
            }
        }

        const steps = sign ? sign.last : 18;
        function update( yaw, from = 0, to = 0, step = steps ) {
            // Keep both exposed walls lit during a full orbit. Changes to the
            // displays alone can reuse the shadow map.
            if ( yaw !== lightAngle ) {
                lightAngle = yaw;
                light.position.set( 4.25 * Math.sin( yaw ), 8, 7.07 * Math.cos( yaw ) );
                light.shadow.needsUpdate = true;
            }
            const visible = visibleWalls( yaw );
            for ( const [ side, group ] of walls ) {
                group.visible = visible.includes( side );
            }
            sign?.seek( to === 1 ? step : steps - step );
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
            ready,
            steps,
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
        for ( const resource of resources ) resource.dispose();
        resources.clear();
        pictures.clear();
    }
    return { build, dispose };
}
