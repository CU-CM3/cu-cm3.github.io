import { CylinderGeometry, TorusGeometry } from 'three';
import { cloth, metal } from './finishes.js';
import { handle } from './profiles.js';

const skin = [ '#bd7751', '#edb78e', '#965b40', '#dda679' ];
const coats = [ '#246e9e', '#ea8546', '#a94856', '#358372', '#e1a634', '#515e9b' ];
const hair = [ '#352524', '#77442e', '#25222b', '#352922' ];
const edges = [ -1, 1 ];
const ivory = '#fff3dd';
const gold = metal( '#ffca5d' );
const navy = cloth( '#122946' );
const stole = cloth( '#a2d4f6' );
const smile = () => new TorusGeometry( 0.4, 0.049, 5, 10, 1.45 ).rotateZ( 1.5 * Math.PI - 0.725 );

function head( { sphere, shape, stem }, i, face, graduate ) {
    const dark = hair[ i % hair.length ];
    const glasses = i === 0 || i === 5;
    sphere( 0, 1.306, 0.015, 0.4, 0.432, 0.392, face );
    sphere( 0, 1.328, -0.065, 0.419, 0.415, 0.336, dark );
    sphere( 0, 1.442, -0.012, 0.43, 0.233, 0.407, dark );
    sphere( -0.082, 1.433, 0.132, 0.249, 0.108, 0.13, dark, 0, 0.31 );
    shape( smile, 0, 1.298, 0.203, 0.14, 0.135, 0.144, '#582e2a' );
    for ( const side of edges ) {
        sphere( side * 0.19, 1.29, 0.012, 0.071, 0.095, 0.074, face );
        sphere( side * 0.074, 1.33, 0.197, 0.032, 0.045, 0.02, '#27212a' );
        sphere( side * 0.074 - 0.005, 1.337, 0.206, 0.009, 0.009, 0.006, ivory );
        if ( glasses ) {
            shape( handle, side * 0.079, 1.328, 0.208, 0.144, 0.112, 0.071, '#413238' );
            stem( [ side * 0.136, 1.337, 0.201 ], [ side * 0.196, 1.34, 0.042 ], 0.017, '#413238' );
        }
    }
    if ( glasses ) stem( [ -0.03, 1.335, 0.208 ], [ 0.03, 1.335, 0.208 ], 0.014, '#413238' );
    if ( i === 3 || ( graduate && i === 0 ) ) {
        sphere( 0, 1.171, -0.148, 0.424, 0.443, 0.2, dark );
    } else if ( i % 3 === 1 ) {
        sphere( 0, graduate ? 1.326 : 1.5, -0.199, 0.254, 0.242, 0.248, dark );
    } else if ( !graduate ) {
        for ( let j = -1; j < 2; j++ )
            sphere( j * 0.122, 1.496 - Math.abs( j ) * 0.042, 0.037, 0.2, 0.177, 0.24, dark );
    }
}

function gown( band = false ) {
    const skirt = new CylinderGeometry( band ? 0.498 : 0.34, 0.5, 1, 64 );
    const p = skirt.attributes.position;
    // Shallow folds spread from the waist and open up at the hem.
    for ( let i = 0; i < p.count; i++ ) {
        const angle = Math.atan2( p.getX( i ), p.getZ( i ) );
        const scale = 1 + ( !band && p.getY( i ) > 0 ? 0.01 : 0.039 ) * Math.cos( 16 * angle );
        p.setX( i, p.getX( i ) * scale );
        p.setZ( i, p.getZ( i ) * scale );
    }
    skirt.computeVertexNormals();
    return skirt;
}

const hem = () => gown( true );

function graduationDress( { box, shape, cylinder, sphere, stem, taper }, coat ) {
    shape( gown, 0, 0.563, 0, 0.545, 0.585, 0.427, coat );
    shape( hem, 0, 0.255, 0, 0.545, 0.037, 0.427, navy );
    for ( const side of edges ) {
        box( side * 0.096, 0.824, 0.164, 0.069, 0.53, 0.033, stole, 0, side * 0.068 );
        box( side * 0.111, 0.589, 0.185, 0.07, 0.025, 0.01, gold );
        box(
            side * 0.073,
            1.012,
            -0.148 + side * 0.003,
            0.065,
            0.208,
            0.047,
            stole,
            0,
            -side * 0.81,
        );
    }
    cylinder( 0, 1.516, 0, 0.421, 0.136, 0.421, navy );
    box( 0, 1.595, 0, 0.544, 0.047, 0.544, navy, Math.PI / 4 );
    sphere( 0, 1.621, 0, 0.054, 0.031, 0.054, gold );
    stem( [ 0, 1.622, 0 ], [ 0.379, 1.622, 0 ], 0.016, gold );
    cylinder( 0.376, 1.492, 0, 0.017, 0.266, 0.017, gold );
    sphere( 0.376, 1.42, 0, 0.046, 0.044, 0.046, gold );
    taper( 0.376, 1.361, 0, 0.063, 0.096, 0.063, gold );
}

function backpack( { box, softBox, stem, sphere } ) {
    softBox( 0, 0.835, -0.192, 0.401, 0.475, 0.229, navy );
    softBox( 0, 0.758, -0.299, 0.331, 0.213, 0.072, cloth( '#376f95' ) );
    box( 0, 0.821, -0.336, 0.29, 0.021, 0.016, gold );
    box( 0, 0.965, -0.312, 0.086, 0.074, 0.018, '#d09253', 0, Math.PI / 4 );
    for ( const side of edges ) {
        const x = side * 0.147;
        const corner = [ x, 1.044, 0.136 ];
        stem( [ x, 1.044, -0.12 ], corner, 0.056, navy );
        sphere( ...corner, 0.056, 0.056, 0.056, navy );
        stem( corner, [ x, 0.759, 0.133 ], 0.056, navy );
    }
}

function sleeve( { sphere, stem }, shoulder, elbow, hand, face, coat, cuffColor ) {
    sphere( ...shoulder, 0.158, 0.16, 0.174, coat );
    stem( shoulder, elbow, 0.16, coat );
    sphere( ...elbow, 0.16, 0.16, 0.16, coat );
    const cuff = hand.map( ( n, axis ) => n * 0.66 + elbow[ axis ] * 0.34 );
    stem( elbow, cuff, 0.142, coat );
    const wrist = hand.map( ( n, axis ) => n * 0.82 + elbow[ axis ] * 0.18 );
    stem( cuff, wrist, 0.132, cuffColor );
    stem( wrist, hand, 0.1, face );
    sphere( ...hand, 0.127, 0.134, 0.133, face );
}

function arms( model, i, face, coat, graduate ) {
    const { box, cylinder } = model;
    for ( const side of edges ) {
        const greeting = side === 1 && i % 3 === 1;
        const carrying = side === -1 && ( i % 3 === 0 || i === 5 );
        const shoulder = [ side * 0.199, 1.008, 0 ];
        const elbow = [ side * ( greeting ? 0.36 : 0.263 ), greeting ? 0.883 : 0.8, 0.027 ];
        let hand = [ side * 0.275, 0.59, 0.095 ];
        if ( greeting ) hand = [ 0.39, 1.057, 0.196 ];
        if ( carrying ) hand = [ -0.143, 0.848, 0.244 ];
        sleeve( model, shoulder, elbow, hand, face, coat, graduate ? navy : ivory );
        if ( !carrying ) continue;
        if ( graduate ) {
            cylinder( -0.146, 0.852, 0.232, 0.078, 0.429, 0.078, ivory, 0, 0.272 );
            cylinder( -0.168, 0.929, 0.232, 0.084, 0.036, 0.084, '#ad363a', 0, 0.272 );
        } else {
            box( -0.07, 0.887, 0.188, 0.298, 0.331, 0.058, navy, 0, 0.104 );
            box( -0.086, 1.012, 0.219, 0.221, 0.025, 0.01, gold, 0, 0.104 );
        }
    }
}

function shoe( softBox, u, v, side ) {
    softBox( u, 0.0325, v + 0.049, 0.175, 0.065, 0.302, ivory, side * 0.144 );
    softBox( u, 0.086, v + 0.039, 0.174, 0.115, 0.298, '#39333c', side * 0.144 );
}

// The lecturer stands between the screen and the lectern. Keep the feet on
// the floor and the resting hand on the top of the lectern at 1.505.
export function lecturer( model ) {
    const { at, box, softBox, cylinder, sphere, stem } = model;
    const face = skin[ 3 ];
    const jacket = cloth( '#275074' );
    const trousers = cloth( '#37445c' );
    at( -0.178, 0, -0.711, 0, () => {
        for ( const side of edges ) {
            const u = side * 0.167;
            const z = side * 0.052;
            softBox( u, 0.535, z, 0.242, 0.813, 0.256, trousers, 0, side * 0.081 );
            at( u, 0, z, 0, () => shoe( softBox, 0, 0, side ), 1.429 );
        }
        softBox( 0, 1.19, 0, 0.622, 0.826, 0.414, jacket );
        cylinder( 0, 1.608, 0, 0.219, 0.212, 0.219, face );
        cylinder( 0, 1.587, 0, 0.363, 0.058, 0.363, ivory );
        box( 0, 1.363, 0.204, 0.172, 0.386, 0.019, ivory );
        // One lapel crosses the other at the top button.
        for ( const side of edges )
            box(
                side * 0.103,
                1.357,
                0.218 + side * 0.002,
                0.114,
                0.466,
                0.025,
                cloth( '#3b688c' ),
                0,
                -side * 0.35,
            );
        for ( const y of [ 0.974, 1.101 ] ) sphere( 0.016, y, 0.216, 0.041, 0.041, 0.024, gold );
        at(
            0,
            1.622,
            0,
            0.29,
            () => at( 0, -1.11, 0, 0, () => head( model, 0, face, false ) ),
            1.456,
            0.062,
        );
        at(
            0,
            0,
            0,
            0,
            () => {
                sleeve(
                    model,
                    [ -0.204, 1.016, 0 ],
                    [ -0.298, 0.889, 0.146 ],
                    [ -0.204, 1.103, 0.303 ],
                    face,
                    jacket,
                    ivory,
                );
                sleeve(
                    model,
                    [ 0.203, 1.016, 0 ],
                    [ 0.383, 1.067, 0.085 ],
                    [ 0.505, 1.256, 0.018 ],
                    face,
                    jacket,
                    ivory,
                );
                stem( [ 0.513, 1.274, 0.017 ], [ 0.559, 1.349, -0.038 ], 0.049, face );
                sphere( 0.559, 1.349, -0.038, 0.049, 0.049, 0.049, face );
            },
            1.45,
        );
    } );
}

// The seminar desks and lab benches have the same work height. Place
// fingers on the keyboard or the pencil tip on the open notebook.
export function student( model, x, pose, i, color, gaze = 0 ) {
    const { at, softBox, cylinder, sphere, stem } = model;
    const writing = pose === 'writing';
    const asking = pose === 'asking';
    const typing = pose === 'typing';
    const face = skin[ i % 4 ];
    const jacket = cloth( color ?? coats[ i ] );
    const trousers = cloth( '#35445a' );
    at( x, 0, 0, Math.PI, () => {
        for ( const side of edges ) {
            const u = side * 0.123;
            const z = 0.492 + side * 0.047;
            softBox( u, 0.681, 0.179, 0.206, 0.206, 0.604, trousers );
            at(
                u,
                0.394,
                ( z + 0.386 ) / 2,
                0,
                () => softBox( 0, 0, 0, 0.194, 0.621, 0.193, trousers ),
                1,
                Math.atan2( 0.386 - z, 0.548 ),
            );
            at( u, 0, z, 0, () => shoe( softBox, 0, 0, side ), 1.16 );
        }
        const tilt = writing ? 0.299 : typing ? 0.158 : 0.087;
        at(
            0,
            0.681,
            -0.033,
            0,
            () => {
                softBox( 0, 0.304, 0, 0.51, 0.628, 0.348, jacket );
                cylinder( 0, 0.62, 0, 0.276, 0.048, 0.266, ivory );
                cylinder( 0, 0.657, 0, 0.195, 0.166, 0.195, face );
                const turn = writing ? 0 : gaze;
                at(
                    0,
                    0.67,
                    0,
                    turn,
                    () => at( 0, -1.11, 0, 0, () => head( model, i, face, false ) ),
                    1.18,
                    writing ? 0.308 : typing ? -0.04 : -0.202,
                );
            },
            1,
            tilt,
        );
        at(
            0,
            0,
            0,
            0,
            () => {
                for ( const side of edges ) {
                    const raised = asking && side === -1;
                    const shoulder = [ side * 0.198, 0.978, writing ? 0.094 : 0.007 ];
                    const elbow = raised ? [ -0.36, 1.133, 0.051 ] : [ side * 0.26, 0.87, 0.255 ];
                    const hand = raised
                        ? [ -0.375, 1.401, 0.146 ]
                        : typing
                          ? [ side * 0.142, 0.914, 0.539 ]
                          : writing
                            ? [ side * 0.145, 0.917, side < 0 ? 0.506 : 0.456 ]
                            : [ side * 0.123, asking ? 0.848 : 0.919, 0.473 ];
                    sleeve( model, shoulder, elbow, hand, face, jacket, ivory );
                    if ( raised ) {
                        stem( hand, [ -0.382, 1.49, 0.16 ], 0.045, face );
                        sphere( -0.382, 1.49, 0.16, 0.045, 0.045, 0.045, face );
                    }
                }
            },
            1.2,
        );
        if ( writing ) {
            stem( [ -0.092, 1.015, 0.691 ], [ -0.129, 1.055, 0.654 ], 0.017, '#413638' );
            stem( [ -0.129, 1.055, 0.654 ], [ -0.269, 1.196, 0.505 ], 0.031, gold );
        }
    } );
}

// The figures represent groups. Only the directory uses individual portraits.
export function person( model, x, z, yaw, index, graduate = false ) {
    const { at, box, softBox, cylinder } = model;
    const face = skin[ index % skin.length ];
    const jacket = cloth( graduate ? '#165586' : coats[ index ] );
    const trousers = cloth( index % 2 ? '#263a54' : '#555361' );
    at(
        x,
        0,
        z,
        yaw,
        () => {
            for ( const side of edges ) {
                const u = side * 0.101;
                const v = side * 0.041 * Math.cos( index * 4 );
                softBox( u, 0.357, v, 0.162, 0.552, 0.181, trousers, 0, side * 0.058 );
                shoe( softBox, u, v, side );
            }
            softBox( 0, 0.821, 0, 0.427, 0.565, 0.291, jacket );
            cylinder( 0, 1.109, 0, 0.163, 0.141, 0.163, face );
            cylinder( 0, 1.098, 0, 0.24, 0.05, 0.24, graduate ? navy : ivory );
            if ( graduate ) graduationDress( model, jacket );
            else {
                box( 0, 0.827, 0.148, 0.012, 0.485, 0.01, ivory );
                if ( index % 2 === 0 ) backpack( model );
            }
            head( model, index, face, graduate );
            arms( model, index, face, jacket, graduate );
        },
        0.86 + 0.045 * ( index % 3 ),
    );
}

// The bench, shoes and seat share the same local frame. Bend the knees
// over the front slat and rotate the head about the collar toward the book.
export function reader( model ) {
    const { at, softBox, sphere, box, cylinder } = model;
    const face = skin[ 1 ];
    const jacket = cloth( '#397f72' );
    const trousers = cloth( '#454969' );
    for ( const side of edges ) {
        const x = side * 0.106;
        softBox( x, 0.589, 0.175, 0.177, 0.17, 0.523, trousers );
        const ankle = 0.44 + side * 0.04;
        const lean = Math.atan2( 0.357 - ankle, 0.47 );
        at(
            x,
            0.337,
            ( 0.357 + ankle ) / 2,
            0,
            () => {
                softBox( 0, 0, 0, 0.166, 0.506, 0.167, trousers );
            },
            1,
            lean,
        );
        shoe( softBox, x, ankle, side );
        sleeve(
            model,
            [ side * 0.193, 1.001, 0.085 ],
            [ side * 0.259, 0.795, 0.192 ],
            [ side * 0.219, 0.849, 0.419 ],
            face,
            jacket,
            ivory,
        );
    }
    at(
        0,
        0.834,
        0.048,
        0,
        () => {
            softBox( 0, 0, 0, 0.421, 0.516, 0.303, jacket );
            cylinder( 0, 0.251, 0, 0.242, 0.043, 0.234, ivory );
            cylinder( 0, 0.274, 0, 0.169, 0.138, 0.167, face );
        },
        1,
        0.182,
    );
    at( 0, 1.113, 0.097, 0, () => at( 0, -1.11, 0, 0, () => head( model, 5, face, false ) ), 1, 0.56 );
    at(
        0,
        0.857,
        0.436,
        0,
        () => {
            for ( const side of edges ) {
                at(
                    0,
                    0,
                    0,
                    0,
                    () => {
                        box( side * 0.125, 0, 0, 0.25, 0.021, 0.318, '#a74430' );
                        box( side * 0.119, 0.021, 0, 0.233, 0.029, 0.303, ivory );
                        for ( let line = 0; line < 6; line++ )
                            box(
                                side * 0.112,
                                0.036,
                                0.106 - 0.039 * line,
                                line === 5 ? 0.105 : 0.152,
                                0.003,
                                0.012,
                                '#677084',
                            );
                    },
                    1,
                    0,
                    side * 0.122,
                );
            }
            sphere( 0, 0, 0, 0.033, 0.034, 0.324, '#a74430' );
        },
        1,
        -0.537,
    );
}
