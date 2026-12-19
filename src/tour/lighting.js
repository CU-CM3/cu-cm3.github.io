import { DirectionalLight, Matrix4, Vector2, Vector4 } from 'three';

// Only the active location uses this shadow map. A turn changes the camera,
// leaving the light direction, occluders and shadow filter in world space.
const span = 10.6;
const near = 4;
const far = 20;
const sunHeight = 0.61;

export function daylight( own ) {
    const sun = new DirectionalLight( 0xffefd8 );
    const sky = new DirectionalLight( 0xd8eaff );
    sun.castShadow = true;
    const shadow = own( sun.shadow );
    shadow.mapSize.set( 1536, 1536 );
    shadow.normalBias = 0.005;
    shadow.bias = -0.00015;
    shadow.radius = 0.089;
    shadow.intensity = 0.95;
    shadow.autoUpdate = false;
    const toPane = new Matrix4();
    const pane = new Vector4();
    const frameHeights = new Vector2();
    function illuminate( scene, opening, diagonal = 0 ) {
        if ( sun.parent === scene ) return false;
        scene.add( sun, sky );
        // Keep the ratio of depth to width constant for the shadow filter.
        // The extra margin includes the cornices and the foot of the plinth.
        const extent = Math.max( span, diagonal / 0.94 );
        const factor = extent / span;
        const half = extent / 2;
        Object.assign( shadow.camera, {
            left: -half,
            right: half,
            bottom: 1 - half,
            top: 1 + half,
            near: near * factor,
            far: far * factor,
        } );
        shadow.camera.updateProjectionMatrix();
        if ( opening ) {
            const { frame, width, height, slope, columns } = opening;
            sun.position
                .set( slope, sunHeight, -1 )
                .transformDirection( frame )
                .multiplyScalar( 12 * factor );
            sky.position.set( 3.8, 7.1, 6.1 );
            sun.intensity = 2.25;
            sky.intensity = 1.86;
            // A sun ray and the pane it crosses have the same shadow coordinates.
            // Project back to the window once when entering the room. Neither
            // the camera nor the cutaway can move the pool of light.
            sun.updateMatrixWorld();
            shadow.updateMatrices( sun );
            toPane.copy( frame ).invert().multiply( shadow.matrix.clone().invert() );
            pane.set( width, height, slope, columns );
            frameHeights.set( opening.rail ?? 0.52, opening.blind ?? 0.96 );
        } else {
            sun.position.set( -3.8, 10, 5.6 ).multiplyScalar( factor );
            sky.position.set( 6.5, 4, -3.5 );
            sun.intensity = 2.98;
            sky.intensity = 1.13;
            pane.x = 0;
        }
        shadow.needsUpdate = true;
        return true;
    }
    function invalidate( scene ) {
        if ( sun.parent === scene ) shadow.needsUpdate = true;
    }
    return { illuminate, invalidate, pane, toPane, frameHeights };
}

// A small disk of samples estimates the distance between the shadow caster
// and the surface. Spread the filter with that distance so feet have a firm
// contact while the shadows of leaves and table tops have soft edges.
const softShadows = `
#include <shadowmap_pars_fragment>
#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF )
    #ifdef STANDARD
    uniform mat4 toPane;
    uniform vec4 pane;
    uniform vec2 frameHeights;
    float windowLight(vec3 p) {
        vec3 q = (toPane * vec4(p, 1.0)).xyz;
        if (q.z <= 0.0) return 0.0;
        vec2 uv = q.xy + vec2(pane.z, ${sunHeight}) * q.z;
        float blur = 0.014 + 0.041 * q.z;
        vec2 gap = 0.5 * pane.xy - abs(uv) - 0.03;
        // The rail and lowered slats follow the dimensions of the actual window.
        if (pane.w == 3.0) gap.y = min(gap.y, frameHeights.y - uv.y);
        float edge = smoothstep(-blur, blur, min(gap.x, gap.y));
        // Filter both edges of each muntin. Its shadow gets wider and
        // lighter as the light travels farther from the glass.
        vec2 bars = abs(vec2(abs(uv.x) - (pane.w == 3.0 ? pane.x / 6.0 : 0.0), uv.y - frameHeights.x));
        vec2 halfSize = vec2(0.0225, 0.025);
        vec2 openArea = 1.0 + smoothstep(vec2(-blur), vec2(blur), bars - halfSize)
                            - smoothstep(vec2(-blur), vec2(blur), bars + halfSize);
        return edge * openArea.x * openArea.y;
    }
    #endif
    float daylightShadow( sampler2D depths, vec2 size, float intensity, float bias, float radius, vec4 projected ) {
        vec3 p = projected.xyz / projected.w;
        // Compare each sample on the receiver plane. A tilted surface must
        // not shadow itself along the edges of a wide filter.
        vec3 n = cross(dFdx(p), dFdy(p));
        vec2 slope = clamp(-n.xy * sign(n.z) / max(abs(n.z), 1e-9), vec2(-2.0), vec2(2.0));
        if (any(lessThan(p, vec3(0.0))) || any(greaterThan(p, vec3(1.0)))) return 1.0;
        p.z += bias;
        // Vary the pattern within each shadow texel. A single rotation per
        // texel leaves large square patches on the desk in a close-up.
        vec2 cell = floor(p.xy * size * 8.0);
        float seed = fract(52.982 * fract(dot(cell, vec2(0.06711, 0.005837))));
        vec2 direction = vec2(cos(seed * 6.283), sin(seed * 6.283));
        const mat2 rotate = mat2(-0.737369, 0.67549, -0.67549, -0.737369);
        float thickness = 0.0;
        float weight = 0.0;
        for (int i = 0; i < 8; i++) {
            vec2 offset = direction * (0.014 * sqrt(float(i) / 7.0));
            float depth = unpackRGBAToDepth(texture2D(depths, p.xy + offset));
            float gap = p.z + dot(slope, offset) - depth;
            float w = smoothstep(0.0, 0.004, gap);
            thickness += w * gap;
            weight += w;
            direction = rotate * direction;
        }
        float spread = thickness / max(weight, 1.0) * ${( ( far - near ) / span ).toFixed( 5 )} * radius;
        float blur = clamp(spread, 1.45 / size.x, 0.016);
        float light = 0.0;
        // Give the rim of the disk less weight. The mean weight stays
        // at one, so the filter preserves fully lit surfaces.
        for (int i = 0; i < 20; i++) {
            float f = (float(i) + 0.5) / 20.0;
            vec2 offset = direction * (blur * sqrt(f));
            light += (1.52 - 1.04 * f) * texture2DCompare(depths, p.xy + offset, p.z + dot(slope, offset));
            direction = rotate * direction;
        }
        light /= 20.0;
        float value = mix(1.0, light, intensity);
        #ifdef STANDARD
        // Only direct rays can pass through the glass. Furniture and people
        // block those rays in the same depth test as all the other shadows.
        if (pane.x > 0.0) value += 1.56 * light * windowLight(p);
        #endif
        return value;
    }
    #define getShadow daylightShadow
#endif
`;

// A broad overhead reflector and two long side lights provide highlights
// on curved brass and enamel. Feed incident light to the standard material
// so the surface color, roughness and viewing angle control its reflection.
const reflections = `
#include <lights_fragment_maps>
#if defined( RE_IndirectSpecular )
    if (material.roughness < 0.55) {
        vec3 r = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
        float blur = material.roughness * material.roughness;
        float polish = 1.0 - smoothstep(0.3, 0.55, material.roughness);
        float sky = smoothstep(-0.32, 0.72, r.y);
        vec3 fill = mix(vec3(0.14, 0.10, 0.085), vec3(0.46, 0.54, 0.64), sky);
        float upright = 1.0 - smoothstep(0.36, 0.6 + blur, abs(r.y - 0.25));
        float strip = smoothstep(0.86 - blur, 0.98, abs(dot(r.xz, vec2(0.80, -0.60))));
        float top = smoothstep(0.92 - blur, 0.99, dot(r, vec3(-0.24, 0.91, 0.34)));
        radiance += polish * (fill + 1.16 * strip * upright * vec3(0.88, 0.96, 1.0)
                               + 1.28 * top * vec3(1.0, 0.92, 0.79));
    }
#endif
`;

// Compress bright highlights in linear light. A single gain for all three
// channels retains the color of copper, stone and the gold trim.
const highlights = `
    #include <tonemapping_fragment>
    float peak = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
    if (peak > 0.79) {
        float extra = peak - 0.79;
        float mapped = 0.79 + extra * 0.21 / (0.21 + extra);
        gl_FragColor.rgb = mix(gl_FragColor.rgb * (mapped / peak), vec3(mapped),
            0.42 * smoothstep(0.92, 2.4, peak));
    }
`;

export function filterShadows( shader ) {
    shader.fragmentShader = shader.fragmentShader.replace(
        '#include <shadowmap_pars_fragment>',
        softShadows,
    );
}

export function lightSurfaces( shader, { pane, toPane, frameHeights } ) {
    filterShadows( shader );
    shader.uniforms.pane = { value: pane };
    shader.uniforms.toPane = { value: toPane };
    shader.uniforms.frameHeights = { value: frameHeights };
    shader.fragmentShader = shader.fragmentShader
        .replace( '#include <lights_fragment_maps>', reflections )
        .replace( '#include <tonemapping_fragment>', highlights );
}
