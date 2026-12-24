import {
    BufferAttribute,
    BufferGeometry,
    CircleGeometry,
    Color,
    CylinderGeometry,
    DoubleSide,
    Group,
    Mesh,
    MeshStandardMaterial,
    Plane,
    PlaneGeometry,
    ShaderMaterial,
    Vector3,
} from 'three';
import { standParts } from './display-stand.js';
import { gyroidMesh } from './gyroid-mesh.js';
import { clamp, gyroidStand } from './view.js';

const side = 0.9;
const bottom = -side / 2;
const rose = new Color( '#dc568a' );
const blue = new Color( '#277f91' );
const gold = new Color( '#ffbd49' );
const up = Math.PI / 2;

// Use the sign of the equation to color the two faces of the sheet. The
// local clipping plane also cuts its shadow and its pointer target.
function sheet( { own, shade }, plane ) {
    const { points, normals, faces } = gyroidMesh();
    const geometry = own( new BufferGeometry() );
    geometry.setAttribute( 'position', new BufferAttribute( points, 3 ) );
    geometry.setAttribute( 'normal', new BufferAttribute( normals, 3 ) );
    geometry.setIndex( new BufferAttribute( faces, 1 ) );
    geometry.translate( -0.5, -0.5, -0.5 );
    const material = own(
        new MeshStandardMaterial( {
            color: rose,
            side: DoubleSide,
            roughness: 0.52,
            clippingPlanes: [ plane ],
            clipShadows: true,
        } ),
    );
    material.onBeforeCompile = ( shader ) => {
        shade( shader );
        shader.uniforms.reverseColor = { value: blue };
        shader.vertexShader =
            'varying vec3 cell;\n' +
            shader.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\ncell = position + 0.5;',
            );
        // Contours at eighths of the height mark the cuts where the two
        // branches cross and the cuts halfway between those crossings.
        shader.fragmentShader =
            'uniform vec3 reverseColor; varying vec3 cell;\n' +
            shader.fragmentShader.replace(
                '#include <color_fragment>',
                `if (!gl_FrontFacing) diffuseColor.rgb = reverseColor;
                vec3 margin = min(cell, 1.0 - cell);
                float recess = min(min(margin.x, margin.y), margin.z);
                diffuseColor.rgb *= mix(1.08, 0.62, smoothstep(0.0, 0.4, recess));
                float contour = 8.0 * cell.y;
                float width = max(fwidth(contour), 0.004);
                float distanceToLine = abs(fract(contour + 0.5) - 0.5) / width;
                float line = (1.0 - smoothstep(0.25, 1.16, distanceToLine)) *
                    (1.0 - smoothstep(0.18, 0.5, width));
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97), 0.23 * line);`,
            );
    };
    const surface = new Mesh( geometry, material );
    surface.castShadow = surface.receiveShadow = true;
    surface.userData.exhibit = 4;
    surface.userData.pick = adjust;
    return surface;
}

function adjust( uv, ray, item, point ) {
    const height = clamp( Math.round( 200 * ( ( point.y - gyroidStand.y ) / side + 0.5 ) ) / 2, 0, 100 );
    return [ 4, { height }, 'Cut at ' + height + '%' ];
}

// Re-evaluate the same implicit equation on the horizontal plane. The fine
// line locates both branches even at a height where the curves cross.
function crossSection( { own }, level ) {
    const material = own(
        new ShaderMaterial( {
            transparent: true,
            depthWrite: false,
            side: DoubleSide,
            uniforms: {
                level,
                rose: { value: rose },
                blue: { value: blue },
                gold: { value: gold },
            },
            vertexShader: `
            varying vec2 point;
            void main() {
                point = vec2(uv.x, 1.0 - uv.y);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
            fragmentShader: `
            varying vec2 point;
            uniform vec3 rose, blue, gold;
            uniform float level;
            void main() {
                vec3 p = vec3(point.x, level, point.y) * 6.28318530718;
                float g = dot(sin(p), cos(p.yzx));
                float width = max(0.012, fwidth(g));
                float line = 1.0 - smoothstep(0.5 * width, 1.7 * width, abs(g));
                vec2 edges = min(point, 1.0 - point) / fwidth(point);
                float rim = 1.0 - smoothstep(0.65, 1.6, min(edges.x, edges.y));
                vec3 color = mix(blue, rose, smoothstep(-width, width, g));
                color = mix(color, gold, line);
                color = mix(color, vec3(0.28,0.44,0.55), rim);
                float tint = mix(0.42, 0.15, smoothstep(0.0, 0.12, level));
                gl_FragColor = vec4(color, max(0.65 * rim, mix(tint, 1.0, line)));
                #include <colorspace_fragment>
            }
        `,
        } ),
    );
    const section = new Mesh( own( new PlaneGeometry() ), material );
    section.rotation.x = -up;
    section.raycast = () => {};
    return section;
}

function dial( ctx ) {
    ctx.fillStyle = '#203d58';
    ctx.fillRect( 0, 0, 640, 640 );
    ctx.translate( 320, 320 );
    for ( let i = 0; i < 72; i++ ) {
        ctx.fillStyle = i ? '#bcd5dc' : '#ffca64';
        const size = i === 0 ? 10 : i % 9 === 0 ? 5 : 2;
        ctx.fillRect( -size / 2, 287, size, i % 9 === 0 ? 26 : 13 );
        ctx.rotate( Math.PI / 36 );
    }
    ctx.beginPath();
    ctx.arc( 0, 282, 10, 0, Math.PI * 2 );
    ctx.fillStyle = '#ffca64';
    ctx.fill();
}

function ruler( ctx ) {
    ctx.fillStyle = '#203d58';
    ctx.fillRect( 0, 0, 128, 640 );
    ctx.fillStyle = '#ffcf86';
    ctx.font = 'bold 30px sans-serif';
    for ( let i = 0; i <= 20; i++ ) {
        const y = 590 - 27 * i;
        ctx.fillRect( 6, y - 2, i % 5 ? 21 : 34, 4 );
        if ( i % 5 === 0 ) ctx.fillText( i * 5 + '', 51, y + 10 );
    }
}

function mount( model ) {
    const { scene, own, print } = model;
    const { x, y, z, yaw } = gyroidStand;
    const base = new Group();
    base.position.set( x, y, z );
    base.rotation.y = yaw;
    scene.add( base );
    const pivot = new Group();
    base.add( pivot );
    const cube = new Group();
    cube.scale.setScalar( side );
    pivot.add( cube );
    const plane = new Plane( new Vector3( 0, -1, 0 ), y + side / 2 );
    const level = { value: 1 };
    const slice = crossSection( model, level );
    const surface = sheet( model, plane );
    cube.add( surface, slice );

    const { box, face, finish, piece } = standParts( model, 4, () => [
        4,
        { height: 100 },
        'Show the whole sheet',
    ] );
    const disc = own( new CylinderGeometry( 0.5, 0.5, 1, 96 ) );
    const steel = finish( '#1e3f5d' ),
        brass = finish( '#ecc07d', 0.3 ),
        ceramic = finish( '#f1f5f3' );
    const rotate = () => [ 4, { rotate: true }, 'Turn the model 45°' ];
    // A removable back and shelf cover the prints only during this experiment.
    piece( base, box, steel, 0, 0, -0.714, 2.208, 2.058, 0.058 );
    piece( base, box, ceramic, 0, 0, -0.682, 2.154, 2.005, 0.022 );
    piece( base, box, steel, 0, bottom - 0.186, -0.32, 1.562, 0.093, 0.754 );
    piece( base, disc, steel, 0, bottom - 0.119, 0, 1.444, 0.125, 1.444, rotate );
    piece( base, disc, brass, 0, bottom - 0.062, 0, 1.452, 0.029, 1.452, rotate );
    piece( pivot, disc, ceramic, 0, bottom - 0.027, 0, 1.414, 0.054, 1.414, rotate );
    const markings = piece(
        pivot,
        own( new CircleGeometry( 0.5, 96 ) ),
        print( 640, 640, dial ),
        0,
        bottom + 0.001,
        0,
        1.39,
        1.39,
        1,
        rotate,
    );
    markings.rotation.x = -up;
    piece( pivot, disc, ceramic, 0, bottom - 0.007, 0, 1.218, 0.018, 1.218, rotate );

    piece( base, box, brass, 0.805, 0, -0.126, 0.23, 1.09, 0.073, adjust );
    piece( base, face, print( 128, 640, ruler ), 0.805, 0, -0.088, 0.213, 640 / 600, 1, adjust );
    const pointer = piece( base, box, brass, 0.699, 0, -0.079, 0.111, 0.023, 0.03, adjust );
    return ( reading ) => {
        base.visible = !!reading;
        if ( !reading ) return;
        level.value = reading.height / 100;
        pivot.rotation.y = ( -reading.turn * Math.PI ) / 180;
        slice.position.y = Math.max( 0.004, level.value ) - 0.5;
        slice.visible = reading.height < 100;
        surface.visible = reading.height > 0;
        pointer.position.y = side * ( level.value - 0.5 );
        plane.constant = y + pointer.position.y;
    };
}

export function gyroidDisplay( model ) {
    let show, last;
    return ( reading ) => {
        if ( !reading && !last ) return;
        if ( reading?.height === last?.height && reading?.turn === last?.turn ) return;
        show ??= mount( model );
        show( reading );
        model.updateShadows();
        last = reading;
    };
}
