import {
    BoxGeometry,
    Color,
    CylinderGeometry,
    DoubleSide,
    Float32BufferAttribute,
    LatheGeometry,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    Plane,
    SphereGeometry,
    TorusGeometry,
    Vector2,
    Vector3,
} from 'three';
import {
    elevationAt,
    halfWidth,
    initialProbe,
    sectionAxis,
    sectionPoint,
    sectionThrough,
    slopeAt,
} from './energy.js';
import { sectionSteps, vesicleGauge, vesicleSection } from './vesicle.js';

// Put the lines in the finish. The ink and the color now share one surface,
// one depth and one shadow, including on the underside of the graph.
export function sculpture( { scene, own, shade }, geometry, center, size ) {
    const sectionNormal = new Vector2();
    const sectionProbe = new Vector2();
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
        shader.uniforms.sectionProbe = { value: sectionProbe };
        shader.vertexShader =
            'varying vec2 grid;\n' +
            shader.vertexShader.replace( '#include <uv_vertex>', 'grid = uv;' );
        shader.fragmentShader =
            'varying vec2 grid;\nuniform vec2 sectionNormal, sectionProbe;\n' +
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
            if (dot(sectionNormal, sectionNormal) > 0.5 && grid.x > -0.25) {
                vec2 p = grid - 8.0;
                float signedDistance = dot(p, sectionNormal);
                float d = min(abs(signedDistance), length(p) - 0.23);
                float width = max(fwidth(signedDistance), 0.001);
                float border = clamp((0.203 - d) / width + 0.5, 0.0, 1.0);
                float center = clamp((0.115 - d) / width + 0.5, 0.0, 1.0);
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.013, 0.042, 0.071), border);
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.445, 0.022), center);
                float radius = length(p - sectionProbe);
                float edge = max(fwidth(radius), 0.001);
                float ring = 1.0 - smoothstep(0.49 - edge, 0.49 + edge, radius);
                float spot = 1.0 - smoothstep(0.33 - edge, 0.33 + edge, radius);
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.003, 0.015, 0.035), ring);
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), spot);
                totalEmissiveRadiance += center * (1.0 - ring) * vec3(0.43, 0.132, 0.004) + spot * 0.68;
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
    let lastAngle, lastProbe;
    function section( degrees, probe = initialProbe ) {
        if ( lastAngle === degrees && lastProbe === probe ) return;
        lastAngle = degrees;
        lastProbe = probe;
        if ( degrees == null ) return sectionNormal.set( 0, 0 );
        const [ dx, dz ] = sectionAxis( degrees );
        sectionNormal.set( -dz, dx );
        const { x, z } = sectionPoint( degrees, probe );
        sectionProbe.set( x, z ).multiplyScalar( 8 / halfWidth );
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
            // Keep the brass edge outside the selectable 16 × 16 grid.
            uv.setXY( i, -0.5, -0.5 );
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
    const { solid, section } = sculpture( model, sheet, new Vector3( x, y, z ), size );
    solid.userData.pick = ( { x, y } ) => {
        // Allow for rounding at the surface boundary (x = 0). The brass
        // rim has a separate, constant coordinate of -0.5.
        if ( x <= -0.25 ) return null;
        // The entire center dot represents the saddle, even on a small screen.
        if ( Math.hypot( x - 8, y - 8 ) <= 0.4 ) return [ 1, { probe: 50 }, 'Measure the saddle height' ];
        const point = sectionThrough( ( ( x - 8 ) * halfWidth ) / 8, ( ( y - 8 ) * halfWidth ) / 8 );
        return [ 1, point, 'Measure the height here' ];
    };
    return section;
}

function vesicle() {
    const profile = vesicleSection( 100 ).points.slice( 0, sectionSteps / 2 + 1 );
    const geometry = new LatheGeometry(
        profile.map( ( p ) => new Vector2( ...p ) ),
        96,
    );
    const { position } = geometry.attributes;
    const tint = new Color();
    const edge = new Color( '#7042b1' );
    const center = new Color( '#f85ca3' );
    const dimple = new Color( '#9c53a9' );
    const colors = [];
    for ( let i = 0; i < position.count; i++ ) {
        const radial = Math.hypot( position.getX( i ), position.getZ( i ) );
        colors.push(
            ...tint
                .lerpColors( center, edge, ( 2 * radial ) ** 3 )
                .lerp( dimple, Math.exp( -45 * radial ** 2 ) ),
        );
    }
    geometry.setAttribute( 'color', new Float32BufferAttribute( colors, 3 ) );
    return geometry;
}

// Bend one thin tube along the cut. Its rounded edge stays visible
// at shallow viewing angles as the visitor turns the room.
function cutEdge( own, shell ) {
    const radius = 0.01;
    const sides = 8;
    const border = own( new TorusGeometry( 0.5, radius, sides, sectionSteps ) );
    // The original circle bounds every section, including the full diameter.
    border.computeBoundingSphere();
    const gold = own(
        new MeshStandardMaterial( {
            color: '#ffbc49',
            emissive: '#c87815',
            roughness: 0.34,
            metalness: 0.3,
        } ),
    );
    const rim = new Mesh( border, gold );
    rim.userData.exhibit = shell.userData.exhibit;
    rim.visible = false;
    shell.add( rim );
    // Join the same points as the white line in the side view. At either
    // edge the height is zero, so show a dot instead of a flat cylinder.
    const gauge = new Mesh(
        own( new CylinderGeometry( 0.006, 0.006, 1, 8 ) ),
        own( new MeshBasicMaterial( { color: '#fffdf8' } ) ),
    );
    gauge.userData.exhibit = shell.userData.exhibit;
    const end = new Mesh( own( new SphereGeometry( 0.016, 10, 8 ) ), gauge.material );
    end.userData.exhibit = shell.userData.exhibit;
    rim.add( gauge, end );
    const { position, normal } = border.attributes;
    const ring = Array.from( { length: sides + 1 }, ( _, j ) => {
        const angle = ( j * 2 * Math.PI ) / sides;
        return [ Math.cos( angle ), Math.sin( angle ) ];
    } );
    function outline( section ) {
        rim.visible = !!section;
        if ( !section ) return;
        const { points, z } = section;
        rim.position.z = z;
        for ( let i = 0; i <= sectionSteps; i++ ) {
            const [ x, y ] = points[ i % sectionSteps ];
            const [ ax, ay ] = points[ ( i + sectionSteps - 1 ) % sectionSteps ];
            const [ bx, by ] = points[ ( i + 1 ) % sectionSteps ];
            const length = Math.hypot( bx - ax, by - ay );
            for ( let j = 0; j <= sides; j++ ) {
                const [ r, nz ] = ring[ j ];
                const nx = ( ( by - ay ) * r ) / length;
                const ny = ( ( ax - bx ) * r ) / length;
                const k = j * ( sectionSteps + 1 ) + i;
                normal.setXYZ( k, nx, ny, nz );
                position.setXYZ( k, x + radius * nx, y + radius * ny, radius * nz );
            }
        }
        position.needsUpdate = true;
        normal.needsUpdate = true;
    }
    function measure( { x, height } ) {
        gauge.visible = height > 0;
        end.visible = !gauge.visible;
        gauge.position.x = end.position.x = x;
        if ( gauge.visible ) gauge.scale.y = height;
    }
    return { rim, outline, measure };
}

export function membrane( { scene, own, shade, updateShadows }, x, y, z, size ) {
    const plane = new Plane();
    const paint = own(
        new MeshStandardMaterial( {
            vertexColors: true,
            roughness: 0.24,
            side: DoubleSide,
            clippingPlanes: [ plane ],
            clipShadows: true,
        } ),
    );
    paint.onBeforeCompile = ( shader ) => {
        shade( shader );
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            if (!gl_FrontFacing) diffuseColor.rgb *= vec3(0.37, 0.48, 0.76);`,
        );
    };
    const shell = new Mesh( own( vesicle() ), paint );
    shell.position.set( x, y, z );
    shell.scale.setScalar( size );
    // Keep the tilt of the stand. Turn around the symmetry axis so the
    // exposed section faces the visitor looking toward the south wall.
    const yaw = 1.15;
    shell.rotation.set( -0.175, yaw, 0, 'YXZ' );
    shell.rotateY( Math.PI - yaw );
    shell.updateMatrix();
    shell.userData.exhibit = 4;
    shell.castShadow = shell.receiveShadow = true;
    scene.add( shell );
    const { rim, outline, measure } = cutEdge( own, shell );
    let previous, lastPosition, section;
    function cut( depth, position = 50 ) {
        if ( depth === previous && position === lastPosition ) return;
        if ( depth !== previous ) {
            section = depth ? vesicleSection( depth ) : null;
            plane.setComponents( 0, 0, -1, section?.z ?? 1 ).applyMatrix4( shell.matrix );
            outline( section );
            if ( previous !== undefined ) updateShadows();
        }
        if ( section ) measure( vesicleGauge( section, position ) );
        previous = depth;
        lastPosition = position;
    }
    // A ray through the opening hits the back of the shell. Measure at
    // the nearer cut plane, independent of the visitor's camera angle.
    const point = new Vector3();
    function pick( _, ray ) {
        if ( !section ) return [ 4, { depth: 100, across: 50 }, 'Cut through the center' ];
        if ( plane.normal.dot( ray.direction ) <= 0 || !ray.intersectPlane( plane, point ) ) return null;
        shell.worldToLocal( point );
        const u = point.x / section.width;
        if ( Math.abs( point.x ) > section.width / 2 + 0.015 ) return null;
        const across = Math.max( 0, Math.min( 100, Math.round( 50 + u * 100 ) ) );
        const { height } = vesicleGauge( section, across );
        if ( Math.abs( point.y ) > height / 2 + 0.015 ) return null;
        return [ 4, { across }, 'Measure the height here' ];
    }
    shell.userData.pick = pick;
    rim.traverse( ( part ) => ( part.userData.pick = pick ) );
    cut( 0 );
    return cut;
}
