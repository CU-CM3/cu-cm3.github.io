import {
    BoxGeometry,
    Color,
    Float32BufferAttribute,
    Mesh,
    MeshStandardMaterial,
    Vector2,
    Vector3,
} from 'three';
import { elevationAt, halfWidth, sectionAxis, slopeAt } from './energy.js';

// Put the lines in the finish. The ink and the color now share one surface,
// one depth and one shadow, including on the underside of the graph.
export function sculpture( { scene, own, shade }, geometry, center, size ) {
    const sectionNormal = new Vector2();
    const material = own(
        new MeshStandardMaterial( {
            roughness: 0.365,
            metalness: 0.14,
            vertexColors: true,
        } ),
    );
    material.onBeforeCompile = ( shader ) => {
        shade( shader );
        shader.uniforms.sectionNormal = { value: sectionNormal };
        shader.vertexShader =
            'varying vec2 grid;\n' +
            shader.vertexShader.replace( '#include <uv_vertex>', 'grid = uv;' );
        shader.fragmentShader =
            'varying vec2 grid;\nuniform vec2 sectionNormal;\n' +
            shader.fragmentShader.replace(
                '#include <color_fragment>',
                `
            #include <color_fragment>
            vec2 footprint = max(fwidth(grid), vec2(0.0001));
            vec2 distanceToEdge = abs(fract(grid + 0.5) - 0.5);
            vec2 coverage = clamp((0.028 - distanceToEdge) / footprint + 0.5, 0.0, 1.0);
            coverage = min(coverage, 0.056 / footprint);
            float ink = max(coverage.x, coverage.y);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.006, 0.046, 0.106), ink);
            // Measure in the sheet's own grid. The line stays on both faces
            // of the model and follows every fold without a depth offset.
            if (dot(sectionNormal, sectionNormal) > 0.5) {
                vec2 p = grid - 8.0;
                float signedDistance = dot(p, sectionNormal);
                float d = min(abs(signedDistance), length(p) - 0.23);
                float width = max(fwidth(signedDistance), 0.001);
                float border = clamp((0.203 - d) / width + 0.5, 0.0, 1.0);
                float center = clamp((0.115 - d) / width + 0.5, 0.0, 1.0);
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.013, 0.042, 0.071), border);
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.445, 0.022), center);
                totalEmissiveRadiance += center * vec3(0.43, 0.132, 0.004);
            }
            `,
            );
    };
    const solid = new Mesh( own( geometry ), material );
    solid.position.copy( center );
    solid.scale.setScalar( size );
    solid.userData.exhibit = 1;
    solid.castShadow = solid.receiveShadow = true;
    scene.add( solid );
    function section( degrees ) {
        if ( degrees == null ) return sectionNormal.set( 0, 0 );
        const [ dx, dz ] = sectionAxis( degrees );
        sectionNormal.set( -dz, dx );
    }
    return { solid, section };
}

export function surface( model, x, y, z, size, base, brass ) {
    const thickness = 0.028;
    const sheet = new BoxGeometry( 2 * halfWidth, thickness, 2 * halfWidth, 64, 1, 64 );
    sheet.userData.checkSilhouette = true;
    const { position, normal, uv } = sheet.attributes;
    const blue = new Color( '#1959ac' );
    const cyan = new Color( '#69e7cb' );
    const rim = new Color( '#eac387' );
    const pigment = new Color();
    const colors = [];
    for ( let i = 0; i < position.count; i++ ) {
        const elevation = elevationAt( position.getX( i ), position.getZ( i ) );
        position.setY( i, position.getY( i ) + elevation );
        if ( normal.getY( i ) ) {
            pigment.lerpColors( blue, cyan, ( ( elevation + 1 ) / 2 ) ** 1.48 );
            uv.setXY(
                i,
                8 + ( 8 * position.getX( i ) ) / halfWidth,
                8 + ( 8 * position.getZ( i ) ) / halfWidth,
            );
        } else {
            pigment.copy( rim );
            uv.setXY( i, 0.5, 0.5 );
        }
        colors.push( pigment.r, pigment.g, pigment.b );
    }
    sheet.computeVertexNormals();
    sheet.setAttribute( 'color', new Float32BufferAttribute( colors, 3 ) );
    // Use the tangent of the lower face for both brass mounting pads.
    for ( const u of [ -0.825, 0.825 ] ) {
        const top = y + ( elevationAt( u, 0 ) - thickness / 2 ) * size;
        const tilt = Math.atan( slopeAt( u ) );
        const gap = 0.015 / Math.cos( tilt );
        const height = top - 2 * gap - base + 0.006;
        model.cylinder( x + u * size, base + height / 2, z, 0.052, height, 0.052, brass );
        model.cylinder( x + u * size, top - gap, z, 0.128, 0.03, 0.128, brass, 0, tilt );
    }
    return sculpture( model, sheet, new Vector3( x, y, z ), size ).section;
}
