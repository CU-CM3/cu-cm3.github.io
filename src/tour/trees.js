import { CylinderGeometry, Float32BufferAttribute, SphereGeometry, Vector3 } from 'three';
import { foliage, stone, wood } from './finishes.js';
import { leaf } from './profiles.js';

const bark = wood( '#805139' );

// A single instanced shape describes both the core of a spray and its leaves.
// Use the same surface for the visible canopy and for its cast shadow.
export function crown() {
    const clump = new SphereGeometry( 0.5, 20, 12 );
    const p = clump.attributes.position;
    const positions = [];
    const indices = Array.from( clump.index.array );
    const texture = Array.from( clump.attributes.uv.array );
    const colors = [];
    function radius( x, y, z ) {
        const spray = Math.cos( x * 13 + y * 6 ) * Math.sin( z * 14 - y * 11 );
        const tip = Math.sin( x * 27 + y * 28 + z * 21 ) * Math.cos( y * 19 - z * 7 );
        return 0.92 + 0.11 * spray + 0.078 * tip;
    }
    function point( x, y, z, tint ) {
        positions.push( x, y, z );
        const light = ( 0.87 + 0.94 * y ) * tint;
        colors.push( light * ( 1 + 0.43 * y ), light, ( 1.07 + 0.61 * y ) * tint );
    }
    for ( let i = 0; i < p.count; i++ ) {
        const x = p.getX( i );
        const y = p.getY( i );
        const z = p.getZ( i );
        const r = radius( x, y, z );
        point( x * r, y * r, z * r, r );
    }

    // The golden angle spreads the leaves over the branch without rows.
    // Each leaf curves away from the core and folds along its central vein.
    const n = new Vector3();
    const along = new Vector3();
    const across = new Vector3();
    const vertex = new Vector3();
    const leaves = 109;
    for ( let i = 0; i < leaves; i++ ) {
        const phase = i * 2.399963;
        const angle = Math.acos( 1 - ( 2 * i + 1 ) / leaves );
        n.setFromSphericalCoords( 1, angle, phase );
        along.set( 0, -1, 0 ).addScaledVector( n, n.y ).normalize();
        along.applyAxisAngle( n, 1.53 * Math.sin( phase * 7 ) );
        across.crossVectors( n, along );
        const r = 0.5 * radius( n.x / 2, n.y / 2, n.z / 2 );
        const length = 0.169 + 0.031 * Math.cos( phase * 3 );
        const tint = 1.14 + 0.195 * Math.sin( 5.1 * phase );
        const first = positions.length / 3;
        function edge( u, v, rise, shade ) {
            vertex
                .copy( n )
                .multiplyScalar( r + rise )
                .addScaledVector( along, length * u )
                .addScaledVector( across, length * v );
            point( vertex.x, vertex.y, vertex.z, tint * shade );
            texture.push( u * 0.18, v * 0.18 );
        }
        edge( -0.21, 0, -0.128, 0.84 );
        edge( 0.16, -0.315, 0.009, 0.93 );
        edge( 0.21, 0, 0.033, 1.08 );
        edge( 0.18, 0.31, 0.009, 0.92 );
        edge( 0.77, 0, 0.04, 1 );
        for ( const index of [ 0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3 ] ) indices.push( first + index );
    }
    clump.setIndex( indices );
    clump.setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) );
    clump.setAttribute( 'uv', new Float32BufferAttribute( texture, 2 ) );
    clump.setAttribute( 'color', new Float32BufferAttribute( colors, 3 ) );
    clump.deleteAttribute( 'normal' );
    clump.computeVertexNormals();
    return clump;
}

// Flute the trunk at each root. The bark runs continuously from the soil
// into the fork, with a small bend below the first branch.
function trunk() {
    const shape = new CylinderGeometry( 0.5, 0.5, 1, 42, 25 );
    const p = shape.attributes.position;
    for ( let i = 0; i < p.count; i++ ) {
        const x = p.getX( i );
        const z = p.getZ( i );
        const h = p.getY( i ) + 0.5;
        const angle = Math.atan2( z, x );
        const root = Math.max( 0, Math.cos( 6 * angle + h * 3 ) ) ** 3;
        const bark = 0.069 * Math.sin( angle * 11 + Math.sin( 4 * h ) );
        const base = ( 0.45 + 1.27 * root ) * Math.max( 0, 1 - h / 0.2 ) ** 3;
        const radius = 1 - h * 0.29 + base + bark;
        p.setXYZ( i, x * radius + 0.086 * Math.sin( h * 4 ), h - 0.5, z * radius );
    }
    shape.computeVertexNormals();
    return shape;
}

const palettes = {
    lime: [
        '#396c47',
        '#558649',
        '#70a050',
        '#86af50',
        '#659945',
        '#639b5d',
        '#699e50',
        '#88b157',
        '#93b54b',
        '#9fbb56',
    ],
    elm: [
        '#275943',
        '#427854',
        '#448552',
        '#629d63',
        '#448759',
        '#53976a',
        '#47945e',
        '#68a661',
        '#73ad61',
        '#84b858',
    ],
    cherry: [
        '#814857',
        '#984b67',
        '#c46580',
        '#db7996',
        '#df879b',
        '#dd7387',
        '#e58696',
        '#f794ae',
        '#ffabba',
        '#ffb2bf',
    ],
};
export function tree( { at, shape, taper, cylinder, stem }, x, z, scale, species = 'lime' ) {
    const green = palettes[ species ];
    at(
        x,
        0,
        z,
        species === 'elm' ? 1.92 : 0,
        () => {
            cylinder( 0, 0.021, 0, 0.72, 0.042, 0.72, stone( '#b8aa85' ) );
            cylinder( 0, 0.049, 0, 0.605, 0.022, 0.605, '#67412e' );
            shape( trunk, 0, 0.945, 0, 0.213, 1.784, 0.213, bark );
            for ( let i = 0; i < 6; i++ ) {
                at( 0, 0, 0, ( Math.PI * i ) / 3, () => {
                    at( 0.223, 0.056, 0.119, i, () => {
                        for ( let j = 0; j < 4; j++ ) {
                            const a = 0.37 + j * 0.248;
                            const r = 0.061 * Math.sin( a );
                            const direction = j * 2.42;
                            shape(
                                leaf,
                                r * Math.cos( direction ),
                                0.061 * Math.cos( a ),
                                -r * Math.sin( direction ),
                                0.13,
                                0.122,
                                0.068,
                                foliage( j % 2 ? '#729141' : '#8cad4b' ),
                                direction,
                                -a,
                            );
                        }
                    } );
                    const rise = 0.197 * Math.cos( 8 * i );
                    const reach = 0.49 + 0.11 * Math.sin( 5 * i );
                    stem( [ 0.22, 1.45 + rise, 0 ], [ reach, 2.22 + rise, 0.28 ], 0.078, bark );
                    stem( [ 0.37, 1.7 + rise, 0 ], [ 0.65, 2.01 + rise, -0.24 ], 0.055, bark );
                    taper( 0.255, 1.48 + rise, 0, 0.14, 1.06, 0.125, bark, 0, -0.535 );
                    shape(
                        crown,
                        reach,
                        2.079 + rise,
                        0,
                        0.911,
                        0.782,
                        0.901,
                        foliage( green[ i % 2 ] ),
                        i * 1.032,
                    );
                    shape(
                        crown,
                        0.445 + rise * 0.58,
                        2.601 + rise,
                        0.173,
                        0.937,
                        1.105,
                        0.997,
                        foliage( green[ 2 + ( i % 2 ) ] ),
                        i * 2.32,
                    );
                    const tip = 0.73 + 0.07 * Math.sin( 11 * i );
                    shape(
                        crown,
                        0.682,
                        1.993 + rise,
                        -0.235,
                        0.529,
                        0.469,
                        0.547,
                        foliage( green[ 4 + ( i % 2 ) ] ),
                        i * 1.23,
                    );
                    shape(
                        crown,
                        tip,
                        2.327 - rise,
                        0.23,
                        0.646,
                        0.649,
                        0.597,
                        foliage( green[ 6 + ( i % 2 ) ] ),
                        i * 2.7,
                    );
                    if ( i % 2 )
                        shape(
                            crown,
                            0.447,
                            2.972 - rise,
                            -0.06,
                            0.686,
                            0.717,
                            0.7,
                            foliage( green[ 8 ] ),
                            i * 1.401,
                        );
                } );
            }
            shape( crown, -0.155, 3.077, 0.114, 1.061, 0.949, 1.055, foliage( green[ 9 ] ) );
        },
        scale,
    );
}
