import {
    Box3,
    Data3DTexture,
    DataArrayTexture,
    DataTexture,
    LinearFilter,
    LinearMipmapLinearFilter,
    Matrix4,
    Ray,
    Raycaster,
    RedFormat,
    Vector3,
} from 'three';
import { lightSurfaces } from './lighting.js';

// The active location uses a small grid of solid objects. Its mip levels let
// us sample both tight contacts and broad shadows without a screen-space pass.
const density = 16;
const span = 10;
const width = span * density;
const height = 5 * density;
const base = new Vector3( width / 2, density / 2, width / 2 );
const room = { width, height, density, base };
// Sample fine contacts on the floor and up to six raised surfaces. Separate
// layers prevent a book on a desk from leaving a sharp patch on the floor.
const rate = 4;
const resolution = rate * width;
const levels = 6;

// Blur a square mask and transpose it. A second pass filters the other
// axis. Outside the model the sky is open, even at the edge of the grid.
function spread( from, to, radius ) {
    for ( let row = 0; row < width; row++ ) {
        const start = row * width;
        let sum = 0;
        for ( let i = 0; i < radius; i++ ) sum += from[ start + i ];
        for ( let i = 0; i < width; i++ ) {
            if ( i + radius < width ) sum += from[ start + i + radius ];
            if ( i > radius ) sum -= from[ start + i - radius - 1 ];
            to[ i * width + row ] = sum / ( 2 * radius + 1 );
        }
    }
}

// Furniture blocks the diffuse light from above. A tabletop casts a much
// broader patch than a chair leg does. Project three bands of the existing
// grid once on entry, before adding the fittings on the cutaway walls.
function skyCover( cells, result, layer, scratch ) {
    let bottom = base.y + 3;
    for ( const [ level, radius, weight ] of [
        [ 0.71, 4, 0.59 ],
        [ 1.27, 8, 0.94 ],
        [ 2.4, 12, 0.83 ],
    ] ) {
        const top = base.y + Math.round( level * density );
        layer.fill( 0 );
        for ( let z = 0; z < width; z++ ) {
            for ( let y = bottom; y < top; y++ ) {
                const row = ( z * height + y ) * width;
                for ( let x = 0; x < width; x++ ) if ( cells[ row + x ] ) layer[ z * width + x ] = 1;
            }
        }
        for ( let pass = 0; pass < 3; pass++ ) {
            spread( layer, scratch, radius );
            spread( scratch, layer, radius );
        }
        for ( let i = 0; i < layer.length; i++ )
            result[ i ] += Math.round( ( 255 - result[ i ] ) * weight * layer[ i ] );
        bottom = top;
    }
}

export function occlusion( own, lighting = {} ) {
    function filtered( texture ) {
        const map = own( texture );
        map.format = RedFormat;
        map.magFilter = LinearFilter;
        map.minFilter = LinearMipmapLinearFilter;
        map.generateMipmaps = true;
        return map;
    }
    function grid() {
        return filtered(
            new Data3DTexture( new Uint8Array( width * height * width ), width, height, width ),
        );
    }
    const volume = grid();
    const area = resolution ** 2;
    const contacts = filtered(
        new DataArrayTexture(
            new Uint8Array( area * ( levels + 1 ) ),
            resolution,
            resolution,
            levels + 1,
        ),
    );
    const heights = new Float32Array( levels );
    const planes = Array.from( { length: levels + 1 }, ( _, i ) => ( {
        width: resolution,
        height: 1,
        density: rate * density,
        base: new Vector3( resolution / 2, 0.5 - rate, resolution / 2 ),
        data: contacts.image.data.subarray( area * i, area * ( i + 1 ) ),
    } ) );
    let active = 1;
    const cover = filtered( new DataTexture( new Uint8Array( width * width ), width, width ) );
    const layer = new Float32Array( width * width );
    const scratch = new Float32Array( width * width );
    const cells = volume.image.data;
    // Keep perpendicular walls in separate grids. A curtain on a cut-away
    // wall must not project a dark stripe onto the wall beside it.
    const mounted = new Map();
    const axisOf = ( side ) => ( side === 'north' || side === 'south' ? 'x' : 'z' );
    const center = new Vector3();
    const half = new Vector3();
    const point = new Vector3();
    const matrix = new Matrix4();
    const inverse = new Matrix4();
    const toGrid = new Matrix4();
    const gridScale = { value: 1 };
    const panels = [];
    const unitBox = new Box3( new Vector3().setScalar( -0.5 ), new Vector3().setScalar( 0.5 ) );
    const ray = new Ray();
    const curved = [];
    const sight = new Raycaster();
    const hits = [];

    // Rasterize unit primitives in local coordinates. Skip fine details below
    // the grid resolution, such as wires, page edges and picture mounts.
    function stamp( target, radius, cylindrical, { width, height, density, base }, taper ) {
        const edge = 0.5 - radius;
        const m = matrix.elements;
        center.setFromMatrixPosition( matrix ).multiplyScalar( density ).add( base );
        for ( let axis = 0; axis < 3; axis++ ) {
            const extent = Math.abs( m[ axis ] ) + Math.abs( m[ axis + 4 ] ) + Math.abs( m[ axis + 8 ] );
            half.setComponent( axis, extent * density * 0.5 );
        }
        const x0 = Math.max( 0, Math.round( center.x - half.x ) );
        const x1 = Math.min( width, Math.round( center.x + half.x ) );
        const y0 = Math.max( 0, Math.round( center.y - half.y ) );
        const y1 = Math.min( height, Math.round( center.y + half.y ) );
        if ( y0 >= y1 ) return;
        const z0 = Math.max( 0, Math.round( center.z - half.z ) );
        const z1 = Math.min( width, Math.round( center.z + half.z ) );
        inverse.copy( matrix ).invert();
        const [ du, dv, dw ] = inverse.elements;
        for ( let z = z0; z < z1; z++ ) {
            for ( let y = y0; y < y1; y++ ) {
                point
                    .set( x0 + 0.5, y + 0.5, z + 0.5 )
                    .sub( base )
                    .divideScalar( density )
                    .applyMatrix4( inverse );
                let { x: u, y: v, z: w } = point;
                let index = ( z * height + y ) * width + x0;
                for ( let x = x0; x < x1; x++, index++ ) {
                    // A sphere uses the full half-width as its corner radius.
                    // On a cylinder the cap stays flat along the vertical axis.
                    const a = Math.max( 0, Math.abs( u ) - edge );
                    const b = cylindrical ? 0 : Math.max( 0, Math.abs( v ) - edge );
                    const c = Math.max( 0, Math.abs( w ) - edge );
                    // Follow the changing radius of a turned foot, even
                    // when the narrow end of a leg points down.
                    const r = taper ? radius - taper * ( v + 0.5 ) : radius;
                    if ( Math.abs( v ) <= 0.5 && a * a + b * b + c * c <= r * r ) target[ index ] = 255;
                    u += du / density;
                    v += dv / density;
                    w += dw / density;
                }
            }
        }
    }

    function include( target, radius, cylindrical, indoors, taper = 0 ) {
        if ( gridScale.value !== 1 ) matrix.premultiply( toGrid );
        // Use the original dimensions for small objects on tables. The
        // coarser grid below cannot resolve thin books and phone keys.
        const m = matrix.elements;
        if ( target === cells ) {
            const halfHeight = ( Math.abs( m[ 1 ] ) + Math.abs( m[ 5 ] ) + Math.abs( m[ 9 ] ) ) / 2;
            for ( let i = 0; i < active; i++ ) {
                const plane = planes[ i ];
                if ( Math.abs( plane.y - m[ 13 ] ) <= halfHeight )
                    stamp( plane.data, radius, cylindrical, plane, taper );
            }
        }
        // A horizontal board can lie entirely between two sample planes.
        // Give it one cell in the light grid without moving the real faces.
        const thickness = Math.abs( m[ 5 ] );
        if (
            indoors &&
            m[ 13 ] > 0.15 &&
            thickness > 0.021 &&
            thickness < 1 / density &&
            Math.abs( m[ 4 ] ) + Math.abs( m[ 6 ] ) < 1e-6 &&
            point.setFromMatrixColumn( matrix, 0 ).lengthSq() > 0.16 ** 2 &&
            point.setFromMatrixColumn( matrix, 2 ).lengthSq() > 0.16 ** 2
        )
            m[ 5 ] = Math.sign( m[ 5 ] ) / density;
        for ( let axis = 0; axis < 3; axis++ ) {
            if ( point.setFromMatrixColumn( matrix, axis ).lengthSq() < 0.045 ** 2 ) return;
        }
        stamp( target, radius, cylindrical, room, taper );
    }

    function rasterize( group, target, indoors = false ) {
        group.children.forEach( ( mesh ) => {
            if ( target === cells && mesh.geometry?.userData.checkSilhouette )
                curved.push( { mesh, bounds: new Box3().setFromObject( mesh ) } );
            if ( !mesh.isInstancedMesh ) {
                if ( mesh.geometry?.userData.radius ) {
                    mesh.updateMatrix();
                    matrix
                        .copy( mesh.matrix )
                        .scale( point.setScalar( 2 * mesh.geometry.userData.radius ) );
                    include( target, 0.5, false, indoors );
                }
                return;
            }
            if ( mesh.geometry.userData.wallCore ) return;
            const { type, parameters } = mesh.geometry;
            const tube =
                type === 'CylinderGeometry' &&
                parameters.radiusBottom === 0.5 &&
                !parameters.openEnded;
            const cylindrical = type === 'LatheGeometry' || tube;
            const box = type.endsWith( 'BoxGeometry' );
            if ( !cylindrical && type !== 'SphereGeometry' && !box ) return;
            const radius = cylindrical ? 0.5 : ( parameters.radius ?? 0 );
            const taper = tube ? 0.5 - parameters.radiusTop : 0;
            for ( let i = 0; i < mesh.count; i++ ) {
                mesh.getMatrixAt( i, matrix );
                // Desk tops, screens and whiteboards can fit between samples.
                // Keep the bounds of their faces for the numbered pins.
                if ( target === cells && matrix.elements[ 13 ] > 0 && ( box || tube ) ) {
                    const size = point.setFromMatrixScale( matrix );
                    const upright =
                        box &&
                        Math.min( size.x, size.y ) > 0.5 &&
                        size.z * gridScale.value < 2 / density;
                    const flat = Math.min( size.x, size.z ) > 0.5 && size.y < 2 / density;
                    if ( upright || flat )
                        panels.push( { local: matrix.clone().invert(), round: tube } );
                }
                include( target, radius, cylindrical, indoors, taper );
            }
        } );
    }

    // Build the light field for a whole location once, including all four
    // walls. Turning the camera must not switch the light at an open corner.
    // Only the mounted objects use the two extra grids. A cutaway wall cannot
    // leave a dark patch on the floor or on furniture that stands beside it.
    function update( scene, walls, surfaces = [], floorWidth = 0 ) {
        // Reuse the same GPU textures in larger rooms. Only the horizontal
        // cell spacing changes, so a desk still meets its own contact plane.
        gridScale.value = span / Math.max( span, floorWidth );
        toGrid.makeScale( gridScale.value, 1, gridScale.value );
        panels.length = 0;
        curved.length = 0;
        cells.fill( 0 );
        contacts.image.data.fill( 0 );
        heights.fill( -10 );
        // The inside slice clears both woven rugs but still crosses the
        // low foot of the round table. The plaza has taller paving.
        planes[ 0 ].y = walls.size ? 0.044 : 1 / density;
        planes[ 0 ].base.y = 0.5 - planes[ 0 ].density * planes[ 0 ].y;
        active = 1;
        for ( const y of surfaces ) {
            if ( active > levels ) break;
            heights[ active - 1 ] = y;
            const plane = planes[ active++ ];
            plane.y = y + 0.012;
            plane.base.y = 0.5 - plane.density * plane.y;
        }
        rasterize( scene, cells, walls.size > 0 );
        cover.image.data.fill( 0 );
        if ( walls.size ) skyCover( cells, cover.image.data, layer, scratch );
        cover.needsUpdate = true;
        contacts.needsUpdate = true;
        volume.needsUpdate = true;
        if ( !walls.size ) return;
        for ( const axis of [ 'x', 'z' ] ) {
            if ( !mounted.has( axis ) ) mounted.set( axis, grid() );
            const map = mounted.get( axis );
            map.image.data.set( cells );
            for ( const [ side, group ] of walls ) {
                if ( axisOf( side ) === axis ) rasterize( group, map.image.data );
            }
            map.needsUpdate = true;
        }
    }

    function shade( shader ) {
        lightSurfaces( shader, lighting );
        shader.uniforms.occupancy = { value: volume };
        shader.uniforms.gridScale = gridScale;
        shader.uniforms.floorMask = { value: contacts };
        shader.uniforms.tableHeights = { value: heights };
        shader.uniforms.cover = { value: cover };
        shader.fragmentShader =
            `uniform highp sampler3D occupancy;
            uniform float gridScale;
            uniform highp sampler2DArray floorMask;
            uniform highp sampler2D cover;
            uniform float tableHeights[${levels}];
            ` +
            shader.fragmentShader.replace(
                '#include <aomap_fragment>',
                `
            // The camera moves. The grid and the surface normals stay in world space.
            vec3 p = cameraPosition - vViewPosition * mat3(viewMatrix);
            vec3 n = nonPerturbedNormal * mat3(viewMatrix);
            vec3 span = vec3(${span}.0, 5.0, ${span}.0);
            vec3 start = (p * vec3(gridScale, 1.0, gridScale) + vec3(${span / 2}.0, 0.5, ${span / 2}.0)) / span;
            vec3 stepSize = n / (span * ${density}.0);
            float blocked = textureLod(occupancy, start + stepSize * 1.12, 0.35).r * 0.63
                          + textureLod(occupancy, start + stepSize * 2.1, 1.2).r * 0.92
                          + textureLod(occupancy, start + stepSize * 4.1, 2.15).r * 1.03
                          + textureLod(occupancy, start + stepSize * 8.0, 3.0).r * 1.05;
            // Tighten the contact only where the floor faces a solid object.
            // The rug and the paving receive this shading in the same pass.
            const float sliceHeight = 1.0 / ${density}.0;
            if (p.y >= -0.018 && p.y < 0.14 && n.y > 0.7) {
                float shade = textureLod(cover, start.xz, 0.0).r;
                blocked += shade * (1.0 - smoothstep(0.06, 0.14, p.y));
            }
            float contactDepth = 0.0;
            if (p.y >= -0.004 && p.y < sliceHeight && n.y > 0.7) {
                float contact = textureLod(floorMask, vec3(start.xz, 0.0), 1.05).r * 1.48
                              + textureLod(floorMask, vec3(start.xz, 0.0), 2.26).r * 1.38;
                float weight = 1.0 - smoothstep(0.66 * sliceHeight, sliceHeight, p.y);
                contactDepth = contact * smoothstep(0.7, 1.0, n.y) * weight;
            } else if (n.y > 0.8 && tableHeights[0] > 0.0) {
                for (int i = 0; i < ${levels}; i++) {
                    float gap = abs(p.y - tableHeights[i]);
                    if (gap > 0.004) continue;
                    vec3 uv = vec3(start.xz, float(i + 1));
                    float contact = textureLod(floorMask, uv, 0.55).r * 1.39
                                  + textureLod(floorMask, uv, 1.76).r * 1.14;
                    contactDepth = contact * (1.0 - smoothstep(0.001, 0.004, gap));
                    break;
                }
            }
            // A narrow foot still shades its point of contact in the
            // broad shadow of a desk. Limit the extra loss at large bases.
            float ambient = exp2(-1.26 * (blocked + contactDepth));
            reflectedLight.indirectDiffuse *= ambient;
            reflectedLight.directDiffuse *= mix(0.57, 1.0, ambient) - 0.25 * contactDepth / (0.28 + contactDepth);
            reflectedLight.directSpecular *= ambient;
            reflectedLight.indirectSpecular *= ambient;
            `,
            );
    }

    // Match the volume texture's linear filter. Rounding to the nearest
    // cell makes numbers flicker when the camera passes a post or railing.
    const mix = ( a, b, t ) => a + ( b - a ) * t;
    function slice( i, u, v ) {
        const a = mix( cells[ i ], cells[ i + 1 ], u );
        const b = mix( cells[ i + width ], cells[ i + width + 1 ], u );
        return mix( a, b, v );
    }

    function occupancy( x, y, z ) {
        const u = Math.floor( x );
        const v = Math.floor( y );
        const w = Math.floor( z );
        const index = ( w * height + v ) * width + u;
        const near = slice( index, x - u, y - v );
        const far = slice( index + width * height, x - u, y - v );
        return mix( near, far, z - w ) / 255;
    }

    // Walk the same grid toward the orthographic camera. A label behind a
    // bookcase, gate or monitor should not float on the front of that object.
    function obscured( [ x, y, z ], { yaw, pitch } ) {
        const scale = gridScale.value;
        const dx = Math.sin( yaw ) * Math.cos( pitch );
        const dz = Math.cos( yaw ) * Math.cos( pitch );
        const dy = Math.sin( pitch );
        // The hollow lampshade and the saddle have large gaps inside
        // their bounds. Test their actual faces only when a pin is behind
        // them. A pin on the sculpture's own base stays with it.
        ray.origin.set( x, y, z );
        ray.direction.set( dx, dy, dz );
        for ( const { mesh, bounds } of curved ) {
            if ( bounds.distanceToPoint( ray.origin ) <= 3 / density || !ray.intersectsBox( bounds ) )
                continue;
            ray.at( 2 * span, sight.ray.origin );
            sight.ray.direction.copy( ray.direction ).negate();
            hits.length = 0;
            mesh.raycast( sight, hits );
            if ( hits.length ) return true;
        }
        for ( const { local, round } of panels ) {
            ray.direction.set( dx, dy, dz );
            ray.origin.set( x, y, z ).addScaledVector( ray.direction, 3 / density );
            if ( !ray.applyMatrix4( local ).intersectBox( unitBox, point ) ) continue;
            if ( !round || point.x ** 2 + point.z ** 2 <= 0.25 ) return true;
        }
        point
            .set( x * scale, y, z * scale )
            .multiplyScalar( density )
            .add( base )
            .addScalar( -0.5 );
        // Skip the support itself. Two successive samples must be mostly
        // solid so a single rail or a grazing contact can pass the number.
        let previous = 0;
        for ( let i = 3; i < 2 * width; i++ ) {
            const u = point.x + i * dx * scale;
            const v = point.y + i * dy;
            const w = point.z + i * dz * scale;
            if ( u < 0 || u >= width - 1 || v < 0 || v >= height - 1 || w < 0 || w >= width - 1 )
                break;
            const current = occupancy( u, v, w );
            if ( previous + current > 1.45 ) return true;
            previous = current;
        }
        return false;
    }
    return {
        update,
        obscured,
        shade,
        shadeWall( shader, side ) {
            shader.uniforms.occupancy.value = mounted.get( axisOf( side ) );
        },
    };
}
