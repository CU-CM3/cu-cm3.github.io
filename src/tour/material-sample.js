import {
    BoxGeometry,
    Data3DTexture,
    DataUtils,
    HalfFloatType,
    LinearFilter,
    Mesh,
    MeshStandardMaterial,
    PlaneGeometry,
    RedFormat,
    RepeatWrapping,
    ShaderMaterial,
} from 'three';
import { grid } from './coarsening.js';

const length = 1.23;
const back = 0.102;
const surface = -0.442;
const trayWidth = 1.75;
const trayDepth = 1.45;

// A front face starts one orthographic ray. Scale the physical box as the
// visitor cuts it, but keep the lattice fixed in the uncut block's coordinates.
const vertexShader = `
    #include <clipping_planes_pars_vertex>
    uniform float extent;
    varying vec3 entry;
    varying vec3 face;
    varying vec3 eye;

    void main() {
        entry = position + 0.5;
        entry.z *= extent;
        face = normal;
        eye = normalize(vec3(modelViewMatrix[0].z, modelViewMatrix[1].z, modelViewMatrix[2].z / extent));
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
    }
`;

const volume = `
    #include <clipping_planes_pars_fragment>
    uniform highp sampler3D field;
    uniform float extent;
    uniform float phase;
    const float cell = 1.0 / ${grid}.0;

    // Center texels on lattice sites, including the periodic cut at z = 1.
    float level(vec3 p) {
        return phase * texture(field, p + 0.5 * cell).r;
    }

    bool inside(vec3 p) {
        return all(greaterThanEqual(p, vec3(0.0))) && all(lessThanEqual(p, vec3(1.0, 1.0, extent)));
    }
`;

const fragmentShader = `
    ${volume}
    varying vec3 entry;
    varying vec3 face;
    varying vec3 eye;

    vec3 gradient(vec3 p) {
        vec3 h = vec3(0.5 * cell, 0.0, 0.0);
        return vec3(
            level(p - h.xyy) - level(p + h.xyy),
            level(p - h.yxy) - level(p + h.yxy),
            level(p - h.yyx) - level(p + h.yyx)
        );
    }

    void main() {
        #include <clipping_planes_fragment>
        vec3 p = entry;
        vec3 n = face;
        float value = level(p);
        bool cut = value >= 0.0;
        float edge = 0.0;
        if (!cut) {
            // Include the exit face even if the last interval is shorter
            // than a full step. Otherwise thin edges break into streaks.
            vec3 farFace = step(eye, vec3(0.0)) * vec3(1.0, 1.0, extent);
            vec3 limit = abs(farFace - entry) / max(abs(eye), vec3(1e-7));
            float distanceLeft = min(limit.x, min(limit.y, limit.z));
            vec3 stepRay;
            for (int i = 0; i < 228; ++i) {
                float stride = min(distanceLeft, 0.25 * cell);
                stepRay = eye * stride;
                p -= stepRay;
                distanceLeft -= stride;
                if (level(p) >= 0.0) break;
                if (distanceLeft <= 0.0) discard;
            }
            for (int i = 0; i < 6; ++i) {
                stepRay *= 0.5;
                if (level(p + stepRay) >= 0.0) p += stepRay;
            }
            n = normalize(gradient(p));
        } else {
            // Round only the shading at the edge, leaving the measured
            // section and the position of the zero set unchanged.
            vec3 slope = gradient(p);
            float strength = max(0.0001, length(slope));
            edge = 1.0 - smoothstep(0.0, 0.19, value / strength);
            n = normalize(face + edge * slope / strength);
        }

        vec3 key = normalize(vec3(-0.55, 0.88, 0.68));
        vec3 fill = normalize(vec3(0.86, 0.32, -0.24));
        float shadow = 1.0;
        if (!cut) {
            for (int i = 1; i <= 5; ++i) {
                vec3 q = p + (key * float(i) * 0.78 + 0.42 * n) * cell;
                if (!inside(q)) break;
                shadow -= 0.13 * smoothstep(-0.08, 0.13, level(q));
            }
        }
        vec3 pigment = phase > 0.0 ? vec3(0.013, 0.29, 0.51) : vec3(0.99, 0.39, 0.035);
        vec3 diffuse = pigment * (0.26 + 0.88 * max(dot(n, key), 0.0) + 0.25 * max(dot(n, fill), 0.0));
        float gloss = pow(max(dot(n, normalize(key + eye)), 0.0), 28.0);
        float rim = pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 3.0);
        vec3 color = diffuse + vec3(0.32 * gloss + 0.13 * rim);
        if (cut) {
            color *= 0.86 + 0.24 * p.y + 0.14 * value;
            color = mix(color, vec3(1.0), 0.028 + edge * 0.17);
        } else color *= shadow * exp(-2.2 * distance(p, entry));
        color *= 0.76 + 0.24 * smoothstep(0.0, 0.08, p.y);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
    }
`;

// The same texture casts a soft contact shadow on the measuring tray.
// Marks on the exposed edges let a visitor put layers back after a cut.
const trayShader = `
    ${volume}
    varying vec2 at;
    void main() {
        #include <clipping_planes_fragment>
        vec3 p = vec3(at.x, 0.0, at.y);
        float shadow = 0.0;
        for (int i = 0; i < 9; ++i) {
            vec3 q = p + vec3(-0.54, 1.0, 0.68) * float(i) * cell;
            if (inside(q)) shadow += smoothstep(-0.18, 0.18, level(q)) / (2.0 + float(i));
        }
        vec3 color = vec3(0.74, 0.81, 0.8) * exp(-0.97 * shadow);
        float depth = (1.0 - p.z) / cell;
        float tick = round(depth);
        float side = abs(p.x - 0.5) - 0.5;
        float reach = mod(tick, 4.0) < 0.5 ? 0.131 : 0.084;
        float blur = max(fwidth(depth), 0.05);
        if (side > 0.034 && side < reach && tick >= 0.0 && tick <= 1.0 / cell) {
            color = mix(color, vec3(0.055, 0.13, 0.23),
                1.0 - smoothstep(0.06 - blur * 0.5, 0.06 + blur * 0.5, abs(tick - depth)));
        }
        if (side > 0.0 && side < 0.17) {
            color = mix(color, vec3(0.66, 0.053, 0.028),
                1.0 - smoothstep(0.17, 0.17 + blur, abs(p.z - extent) / cell));
        }
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
    }
`;

function cutAt( z ) {
    const depth = Math.max( 0, Math.min( grid - 1, Math.round( grid * ( 1 - z ) ) ) );
    return [ 4, { depth }, 'Cut at depth ' + depth ];
}

// Place the sample in front of the two historic prints only while the
// experiment is open. All fittings share the wall's moving clipping plane.
function mountSample( { own, panel, print } ) {
    const backing = print( 720, 560, ( ctx ) => {
        ctx.fillStyle = '#183551';
        ctx.fillRect( 0, 0, 720, 560 );
        ctx.fillStyle = '#d7af69';
        ctx.fillRect( 11, 11, 698, 538 );
        const light = ctx.createRadialGradient( 360, 316, 88, 360, 284, 395 );
        light.addColorStop( 0, '#9eacb5' );
        light.addColorStop( 0.8, '#e9f1f0' );
        light.addColorStop( 1, '#faf6ed' );
        ctx.fillStyle = light;
        ctx.fillRect( 16, 16, 688, 528 );
    } );
    const plate = panel(
        backing,
        -1.36,
        2.04,
        0.27,
        1,
        1,
        false,
        own( new PlaneGeometry( 2.72, 2.12 ) ),
    );
    plate.userData.exhibit = [ 4, 0 ];
    const { clippingPlanes } = plate.material;
    const box = own( new BoxGeometry() );
    const enamel = own( new MeshStandardMaterial( { color: '#193955', clippingPlanes } ) );
    const brass = own(
        new MeshStandardMaterial( { color: '#eaba72', roughness: 0.38, clippingPlanes } ),
    );
    const porcelain = own( new MeshStandardMaterial( { color: '#e5ece8', clippingPlanes } ) );
    function shelf( material, y, width, height, depth ) {
        const piece = new Mesh( box, material );
        piece.scale.set( width, height, depth );
        piece.position.set( 0, y, depth / 2 );
        plate.add( piece );
        return piece;
    }
    shelf( enamel, surface - 0.078, 1.79, 0.108, 1.47 );
    shelf( brass, surface - 0.034, 1.8, 0.022, 1.478 );
    shelf( porcelain, surface - 0.013, trayWidth, 0.024, trayDepth );

    // R16F preserves the half-integer threshold during trilinear filtering.
    // The stored file and worker messages only need one byte per lattice site.
    const codes = Uint16Array.from( { length: 256 }, ( _, code ) =>
        DataUtils.toHalfFloat( ( code - 127.5 ) / 256 ),
    );
    const values = new Uint16Array( grid ** 3 );
    const texture = own( new Data3DTexture( values, grid, grid, grid ) );
    texture.type = HalfFloatType;
    texture.format = RedFormat;
    texture.minFilter = texture.magFilter = LinearFilter;
    texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
    const uniforms = {
        field: { value: texture },
        extent: { value: 1 },
        phase: { value: 1 },
    };
    function shader( vertexShader, fragmentShader ) {
        return own(
            new ShaderMaterial( {
                uniforms,
                vertexShader,
                fragmentShader,
                clipping: true,
                clippingPlanes,
            } ),
        );
    }
    const top = shader(
        `
        #include <clipping_planes_pars_vertex>
        varying vec2 at;
        void main() {
            at = vec2(0.5 + position.x / ${length}, (${trayDepth / 2 - back} - position.y) / ${length});
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            #include <clipping_planes_vertex>
        }
    `,
        trayShader,
    );
    const tray = new Mesh( own( new PlaneGeometry( trayWidth, trayDepth ) ), top );
    tray.rotation.x = -Math.PI / 2;
    tray.position.set( 0, surface, trayDepth / 2 );
    tray.userData.exhibit = 4;
    tray.userData.pick = ( uv ) => cutAt( ( ( 1 - uv.y ) * trayDepth - back ) / length );
    plate.add( tray );
    const block = new Mesh( box, shader( vertexShader, fragmentShader ) );
    block.userData.exhibit = 4;
    block.userData.pick = ( uv, ray, item, point ) => {
        const { z } = block.worldToLocal( point.clone() );
        if ( z > 0.49999 ) {
            const gold = uniforms.phase.value > 0;
            return [ 4, { gold }, gold ? 'Show the gold phase' : 'Show the blue phase' ];
        }
        return cutAt( ( z + 0.5 ) * uniforms.extent.value );
    };
    block.name = 'Phase field';
    plate.add( block );
    let stage;
    return ( state ) => {
        plate.visible = !!state;
        if ( !state ) return;
        if ( state.stage !== stage ) {
            stage = state.stage;
            for ( let i = 0; i < values.length; i++ ) values[ i ] = codes[ state.field[ i ] ];
            texture.needsUpdate = true;
        }
        const extent = 1 - state.depth / grid;
        uniforms.extent.value = extent;
        uniforms.phase.value = state.gold ? -1 : 1;
        block.scale.set( length, length, length * extent );
        block.position.set( 0, surface + length / 2, back + ( length * extent ) / 2 );
    };
}

export function materialSample( model, south ) {
    let update;
    return ( state ) => {
        if ( state && !update )
            south( () => {
                update = mountSample( model );
            } );
        update?.( state );
    };
}
