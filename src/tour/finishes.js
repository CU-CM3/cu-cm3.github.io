import {
    DataTexture,
    LinearFilter,
    LinearMipmapLinearFilter,
    MeshStandardMaterial,
    RepeatWrapping,
} from 'three';

// Pigments vary between objects. Each finish shares a material and a tile.
export const wood = ( color ) => ( { finish: 'wood', color } );
export const cloth = ( color ) => ( { finish: 'cloth', color } );
export const carpet = ( color ) => ( { finish: 'carpet', color } );
export const linen = ( color ) => ( { finish: 'linen', color } );
export const stone = ( color ) => ( { finish: 'stone', color } );
export const metal = ( color ) => ( { finish: 'metal', color } );
export const glaze = ( color ) => ( { finish: 'glaze', color } );
export const foliage = ( color ) => ( { finish: 'foliage', color } );
export const light = ( color ) => ( { finish: 'light', color } );

const size = 256;

// Sample a periodic grid so adjacent tiles join at each edge.
function noise( samples, w, h ) {
    const smooth = ( a, b, t ) => a + ( b - a ) * t * t * ( 3 - 2 * t );
    return ( u, v ) => {
        const x = ( u + 1 ) * w;
        const y = ( v + 1 ) * h;
        const i = Math.floor( x );
        const j = Math.floor( y );
        const l = i % w;
        const r = ( i + 1 ) % w;
        const a = ( j % h ) * w;
        const b = ( ( j + 1 ) % h ) * w;
        return smooth(
            smooth( samples[ a + l ], samples[ a + r ], x - i ),
            smooth( samples[ b + l ], samples[ b + r ], x - i ),
            y - j,
        );
    };
}

// Generate the finishes in a single pass. Reuse the samples at several
// scales and keep the live models and the still previews deterministic.
function textures() {
    const samples = new Float32Array( size * size );
    let seed = 139;
    for ( let i = 0; i < samples.length; i++ ) {
        seed = ( 16807 * seed ) % 2147483647;
        samples[ i ] = seed / 1073741824 - 1;
    }
    const cloud = noise( samples, 6, 6 );
    const grain = noise( samples, 5, 106 );
    const bands = noise( samples, 4, 13 );
    const pores = noise( samples, 32, 32 );
    const tufts = noise( samples, 103, 49 );
    const pixels = () => new Uint8ClampedArray( size * size * 4 );
    const tiles = {
        wood: pixels(),
        cloth: pixels(),
        carpet: pixels(),
        stone: pixels(),
        foliage: pixels(),
    };
    function put( data, i, shade ) {
        data[ i ] = data[ i + 1 ] = data[ i + 2 ] = shade;
        data[ i + 3 ] = 255;
    }
    for ( let i = 0; i < samples.length; i++ ) {
        const u = ( i % size ) / size;
        const v = Math.floor( i / size ) / size;
        const dust = samples[ i ];
        const variation = cloud( u, v );
        const detail = pores( u, v );
        // The darker growth bands share the path of the finer fibers.
        const t = v + 0.024 * variation + 0.021 * Math.sin( 4 * Math.PI * u ) + 0.003 * detail;
        const band = bands( u, t );
        const latewood = Math.max( 0, Math.cos( 44 * Math.PI * t + 5.4 * band ) ) ** 3;
        const timber =
            235 + 27 * grain( u, t ) + 7 * dust + 15 * variation + 16 * band - 38 * latewood;
        put( tiles.wood, i * 4, timber );
        tiles.wood[ i * 4 ] += 11 * latewood;
        tiles.wood[ i * 4 + 2 ] -= 19 * latewood;
        // Stagger the threads in adjacent rows to give the fabric a twill weave.
        const row = Math.floor( i / size );
        const warp = ( i + row ) % 4;
        const weave = ( warp === 1 ? 1 : warp === 3 ? -1 : 0 ) * 26 + ( row % 2 ? -12 : 12 );
        put( tiles.cloth, i * 4, 216 + weave + 26 * dust + 15 * variation );
        // A fine rib runs through the mixed light and dark tufts of the carpet.
        const pile = 176 + 62 * dust + 56 * tufts( u, v ) + 21 * detail + 9 * variation;
        put( tiles.carpet, i * 4, pile + ( row % 4 ? -7 : 21 ) );
        put(
            tiles.stone,
            i * 4,
            232 + 20 * dust + 13 * detail + 12 * variation - 37 * Math.max( 0, dust ) ** 18,
        );
        put( tiles.foliage, i * 4, 214 + 36 * dust + 23 * detail + 17 * variation );
    }
    return tiles;
}

function tile( pixels ) {
    const map = new DataTexture( new Uint8Array( pixels.buffer ), size, size );
    map.wrapS = map.wrapT = RepeatWrapping;
    map.generateMipmaps = true;
    map.magFilter = LinearFilter;
    map.minFilter = LinearMipmapLinearFilter;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
}

const finishes = {
    paint: { roughness: 0.69 },
    metal: { roughness: 0.355, metalness: 0.51 },
    glaze: { roughness: 0.24 },
    light: { emissive: 0xffd793, emissiveIntensity: 0.48 },
    wood: { roughness: 0.51, repeat: [ 0.26, 0.58 ], bumpScale: 0.48 },
    cloth: { roughness: 0.96, repeat: [ 0.39, 0.39 ], bumpScale: 0.35 },
    carpet: { roughness: 1, repeat: [ 0.55, 0.55 ], bumpScale: 0.23 },
    linen: { roughness: 0.86, repeat: [ 1.22, 1.22 ], bumpScale: 0.17 },
    stone: { roughness: 0.81, repeat: [ 0.4, 0.4 ], bumpScale: 0.52 },
    foliage: { roughness: 0.93, repeat: [ 0.6, 0.6 ], bumpScale: 0.96 },
};

export function createFinishes( own, { shade } ) {
    const materials = new Map();
    let tiles;
    return ( type, vertexColors ) => {
        const key = type + ( vertexColors ? ':tinted' : '' );
        if ( materials.has( key ) ) return materials.get( key );
        const { repeat, ...options } = finishes[ type ];
        const material = own( new MeshStandardMaterial( { ...options, vertexColors } ) );
        if ( repeat ) {
            // Light catches the raised fibers and grain. Reuse the color tile
            // for the height field and its mipmaps to avoid distant shimmer.
            tiles ??= textures();
            material.bumpMap = material.map = own( tile( tiles[ type === 'linen' ? 'cloth' : type ] ) );
            material.map.repeat.set( ...repeat );
            material.color.setScalar( 1.12 );
        }
        material.onBeforeCompile = ( shader ) => {
            shade( shader );
            // Each instance has its own dimensions. Keep the pattern at a
            // constant scale and give adjacent planks different grain.
            if ( repeat ) {
                shader.uniforms.woodGrain = { value: type === 'wood' };
                shader.vertexShader =
                    'uniform bool woodGrain;\n' +
                    shader.vertexShader.replace(
                        '#include <uv_vertex>',
                        `
                #include <uv_vertex>
                vec3 extent = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
                vec2 faceSize = vec2(abs(normal.x) > 0.99 ? extent.z : extent.x,
                                     abs(normal.y) > 0.99 ? extent.z : extent.y);
                vec2 offset = instanceMatrix[3].xz + instanceMatrix[3].y;
                vec2 surface = uv * faceSize;
                if (extent.y > max(extent.x, extent.z)) surface = surface.yx;
                // Project along the length of each board. The pattern wraps
                // over bevels without restarting on each face.
                if (woodGrain) {
                    vec3 p = position * extent;
                    if (extent.y > max(extent.x, extent.z)) p = p.yxz;
                    else if (extent.z > extent.x) p = p.zyx;
                    surface = vec2(p.x, p.z + p.y * 0.64);
                }
                vMapUv = (mapTransform * vec3(surface + offset, 1.)).xy;
                vBumpMapUv = vMapUv;
                `,
                    );
            }
        };
        materials.set( key, material );
        return material;
    };
}
