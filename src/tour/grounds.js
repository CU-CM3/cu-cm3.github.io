import {
    BoxGeometry,
    Color,
    Float32BufferAttribute,
    QuadraticBezierCurve3,
    RingGeometry,
    SphereGeometry,
    TorusGeometry,
    TubeGeometry,
    Vector3,
} from 'three';
import { cloth, foliage, glaze, light, metal, stone, wood } from './finishes.js';
import { pedestal } from './profiles.js';
import { crown, tree } from './trees.js';

// The campus map uses small renders of these models. The fountain stands
// at the junction of the paths, away from the steps of Low Library.
const bronze = metal( '#456572' );
const brass = metal( '#ffcf83' );

// The hull tapers to the bow. Use the same section for the deck and the rails.
function hull() {
    const shell = new BoxGeometry( 1, 1, 1, 36 );
    shell.type = 'HullGeometry';
    const p = shell.attributes.position;
    for ( let i = 0; i < p.count; i++ ) {
        const beam = 1 - 2.31 * ( p.getX( i ) + 0.15 ) ** 2;
        p.setZ( i, p.getZ( i ) * beam * ( 0.88 + 0.24 * p.getY( i ) ) );
    }
    shell.computeVertexNormals();
    return shell;
}

function sail() {
    const sheet = new BoxGeometry( 1, 1, 1, 16, 48 );
    // The ambient shadow grid must not treat the space between the sails
    // as a solid box. The curved cloth casts its own directional shadow.
    sheet.type = 'SailGeometry';
    const p = sheet.attributes.position;
    const colors = [];
    for ( let i = 0; i < p.count; i++ ) {
        const height = p.getY( i ) + 0.5;
        const chord = p.getX( i ) + 0.5;
        const span = 1 - 0.98 * height;
        const billow = Math.sin( Math.PI * chord ) * 0.2 * span;
        p.setXYZ( i, -span * ( 1 - chord ), height, p.getZ( i ) * 0.012 + billow );
        const stripe = Math.round( height * 48 );
        if ( stripe >= 6 && stripe <= 9 ) colors.push( 0.08, 0.34, 0.68 );
        else if ( stripe === 12 ) colors.push( 0.36, 0.68, 1 );
        else colors.push( 1, 1, 1 );
    }
    sheet.setAttribute( 'color', new Float32BufferAttribute( colors, 3 ) );
    sheet.computeVertexNormals();
    return sheet;
}

export function sailboat( { at, bevel, cylinder, ground, ring, shape, stem } ) {
    at( 0, 0, 0, 0.24, () => {
        ground( 3.55, 1.07, -0.0005, Infinity );
        shape( hull, 0, 0.14, 0, 3.64, 0.28, 1.21, glaze( '#295e92' ) );
        shape( hull, 0, 0.32, 0, 3.72, 0.08, 1.28, '#fff6e5' );
        shape( hull, 0, 0.376, 0, 3.61, 0.032, 1.09, wood( '#c7894f' ) );
        bevel( -0.47, 0.43, 0, 1.61, 0.1, 0.74, '#fff9eb' );
        bevel( -0.47, 0.49, 0, 1.36, 0.057, 0.53, '#365367' );
        bevel( -0.68, 0.545, 0, 0.24, 0.054, 0.67, wood( '#e2a05a' ) );
        ring( -1.52, 0.432, 0, 0.41, 0.41, 0.41, '#f45e27' );
        cylinder( 0.23, 2.35, 0, 0.059, 3.84, 0.059, bronze );
        stem( [ 0.23, 3.67, 0 ], [ 1.79, 0.39, 0 ], 0.019, bronze );
        stem( [ 0.23, 0.86, 0 ], [ -1.65, 0.86, 0 ], 0.06, brass );
        shape( sail, 0.18, 0.895, 0, 1.81, 3.07, 1, cloth( '#ffffff' ) );
        shape( sail, 0.351, 0.77, 0, 1.232, 2.59, 1, cloth( '#fdfbf2' ), Math.PI );
        shape( sail, 0.21, 4.05, 0, 0.51, 0.21, 0.4, '#145bac' );
    } );
}

export function lamppost( { at, shape, cylinder, taper, sphere }, x, z, base = 0.02 ) {
    at(
        x,
        base,
        z,
        0,
        () => {
            shape( pedestal, 0, 0.119, 0, 0.367, 0.238, 0.367, bronze );
            taper( 0, 0.373, 0, 0.173, 0.482, 0.173, bronze );
            cylinder( 0, 1.24, 0, 0.082, 1.436, 0.082, bronze );
            for ( const y of [ 0.603, 1.852 ] ) cylinder( 0, y, 0, 0.14, 0.055, 0.14, brass );
            taper( 0, 1.966, 0, 0.245, 0.148, 0.245, bronze, 0, Math.PI );
            cylinder( 0, 2.035, 0, 0.29, 0.047, 0.29, bronze );
            sphere( 0, 2.236, 0, 0.418, 0.494, 0.418, light( '#ffe7ac' ) );
            taper( 0, 2.464, 0, 0.193, 0.089, 0.193, bronze );
            sphere( 0, 2.53, 0, 0.075, 0.096, 0.075, brass );
        },
        0.931,
    );
}

export function bench( { at, bevel, stem, sphere }, x, z, yaw ) {
    const slat = wood( '#b47950' );
    const back = wood( '#c79064' );
    at( x, 0.002, z, yaw, () => {
        for ( const end of [ -0.82, 0.82 ] ) {
            for ( const side of [ -1, 1 ] ) {
                stem( [ end, 0, 0.236 * side ], [ end, 0.458, 0.17 * side ], 0.081, bronze );
                bevel( end, 0.023, 0.236 * side, 0.144, 0.05, 0.103, bronze );
            }
            bevel( end, 0.41, 0, 0.104, 0.061, 0.514, bronze );
            stem( [ end, 0.407, -0.214 ], [ end, 1.01, -0.317 ], 0.072, bronze );
            stem( [ end, 0.42, 0.197 ], [ end, 0.706, 0.197 ], 0.052, bronze );
            bevel( end, 0.711, -0.026, 0.097, 0.05, 0.529, bronze );
        }
        for ( let i = 0; i < 3; i++ ) {
            bevel( 0, 0.47, i * 0.185 - 0.151, 2.07, 0.072, 0.16, slat );
            const y = 0.611 + i * 0.153;
            const z = -0.187 - 0.026 * i;
            bevel( 0, y, z, 2.07, 0.13, 0.085, back );
            for ( const end of [ -0.82, 0.82 ] ) sphere( end, y, z + 0.04, 0.038, 0.038, 0.015, brass );
        }
    } );
}

const stream = () =>
    new TubeGeometry(
        new QuadraticBezierCurve3(
            new Vector3( 0, 0.905, 0 ),
            new Vector3( 0.574, 1.966, 0 ),
            new Vector3( 1.148, 0.282, 0 ),
        ),
        18,
        0.024,
        6,
    );
const ripple = () => new TorusGeometry( 0.495, 0.005, 5, 56 ).rotateX( Math.PI / 2 );
const coping = () => new TorusGeometry( 1.497, 0.1, 16, 96 ).rotateX( Math.PI / 2 );

// The eight streams fall into the same basin. Each impact makes a
// circular wave. The water grows darker under the lip of the basin.
function pool() {
    const disk = new RingGeometry( 0.28, 1.411, 128, 40 ).rotateX( -Math.PI / 2 );
    const p = disk.attributes.position;
    const colors = [];
    const edge = new Color( '#17688a' );
    const shallow = new Color( '#6de2e4' );
    const tint = new Color();
    for ( let i = 0; i < p.count; i++ ) {
        const x = p.getX( i );
        const z = p.getZ( i );
        const r = Math.hypot( x, z );
        const angle = Math.atan2( z, x ) + 0.12;
        const a = Math.asin( Math.sin( angle * 4 ) ) / 4;
        const d = Math.hypot( r * Math.cos( a ) - 1.14, r * Math.sin( a ) );
        const height = Math.cos( d * 46 ) * Math.exp( -3.8 * d );
        const light = Math.sin( ( r - 0.28 ) * 2.74 ) * ( 0.74 + 0.22 * height );
        colors.push( ...tint.lerpColors( edge, shallow, light ) );
        p.setY( i, 0.021 * height );
    }
    disk.setAttribute( 'color', new Float32BufferAttribute( colors, 3 ) );
    disk.computeVertexNormals();
    return disk;
}

export function fountain( { at, shape, cylinder, sphere, taper } ) {
    const stonework = stone( '#d6cbb0' );
    const rim = stone( '#ffefd2' );
    const water = glaze( '#2699bb' );
    const spray = glaze( '#d4f8ff' );
    cylinder( 0, 0.089, 0, 3.18, 0.178, 3.18, stonework );
    cylinder( 0, 0.181, 0, 3.04, 0.122, 3.04, bronze );
    cylinder( 0, 0.248, 0, 3.189, 0.1, 3.189, rim );
    cylinder( 0, 0.308, 0, 2.986, 0.022, 2.986, brass );
    cylinder( 0, 0.329, 0, 2.879, 0.03, 2.879, bronze );
    shape( coping, 0, 0.342, 0, 1, 1, 1, rim );
    shape( pool, 0, 0.365, 0, 1, 1, 1, glaze( '#ffffff' ) );
    for ( const width of [ 1.117, 1.644, 2.701 ] )
        shape( ripple, 0, 0.372, 0, width, 0.83, width, glaze( '#a0edf4' ) );
    shape( pedestal, 0, 0.533, 0, 0.809, 0.458, 0.809, stonework );
    taper( 0, 0.784, 0, 0.501, 0.309, 0.501, rim, 0, Math.PI );
    taper( 0, 0.893, 0, 1.026, 0.199, 1.026, stonework, 0, Math.PI );
    cylinder( 0, 1.005, 0, 1.068, 0.066, 1.068, rim );
    cylinder( 0, 0.956, 0, 1.016, 0.036, 1.016, brass );
    cylinder( 0, 1.04, 0, 0.923, 0.033, 0.923, water );
    cylinder( 0, 1.353, 0, 0.075, 0.606, 0.075, spray );
    sphere( 0, 1.679, 0, 0.094, 0.151, 0.094, spray );
    for ( let i = 0; i < 8; i++ ) {
        at( 0, 0, 0, ( Math.PI * i ) / 4 + 0.12, () => {
            shape( stream, 0, 0.06, 0, 1, 1, 1, spray );
            shape( stream, 0, 0.84, 0, 0.332, 0.49, 0.332, spray );
            sphere( 1.139, 0.388, 0, 0.175, 0.091, 0.142, glaze( '#b8f2ff' ) );
            shape( ripple, 1.14, 0.391, 0, 0.277, 1.16, 0.277, spray );
            for ( let j = 1; j < 6; j++ )
                sphere(
                    1.14 + 0.105 * Math.cos( 2.4 * j ),
                    0.43 + 0.083 * Math.sin( j + i ) ** 2,
                    0.09 * Math.sin( 2.4 * j ),
                    0.034,
                    0.052,
                    0.034,
                    spray,
                );
        } );
    }
}

// The flower has five cupped petals. The outer edge curves up from
// a low center, leaving room for the yellow disk.
function blossom() {
    const flower = new SphereGeometry( 0.5, 40, 7 );
    const p = flower.attributes.position;
    for ( let i = 0; i < p.count; i++ ) {
        const x = p.getX( i );
        const z = p.getZ( i );
        const notch = ( 0.5 + 0.5 * Math.cos( 5 * Math.atan2( z, x ) ) ) ** 2;
        const r = 1 - 0.54 * notch;
        const rise = 1.21 * r * ( x * x + z * z );
        p.setXYZ( i, x * r, p.getY( i ) * 0.275 + rise, z * r );
    }
    flower.computeVertexNormals();
    return flower;
}

export function flower( { at, stem, shape, sphere }, x, y, z, size, color, angle ) {
    stem( [ x, 0.128, z ], [ x, y, z ], 0.016, foliage( '#50844a' ) );
    at(
        x,
        y,
        z,
        angle,
        () => {
            shape( blossom, 0, 0, 0, size, size, size, color );
            sphere( 0, size * 0.16, 0, size * 0.344, size * 0.218, size * 0.344, '#ffae25' );
        },
        1,
        0.31 * Math.sin( angle * 3 ),
        0.23,
    );
}

function shrub( model, x, z, height, i, flowers ) {
    const green = i % 3 ? '#5e9249' : '#93b84c';
    model.shape( crown, x, height * 0.41, z, 0.814, height, 0.706, foliage( green ), i );
    if ( !flowers ) return;
    for ( const offset of [ -0.112, 0.112 ] )
        flower( model, x + offset, height, z + offset, 0.207, i % 2 ? '#ffae66' : '#ffeacb', i );
}

export function elm( model ) {
    tree( model, 0, 0, 1 );
    model.at( 0, 0, 0, Math.PI / 4, () => {
        shrub( model, -0.46, -0.05, 0.489, 0, true );
        shrub( model, 0.47, 0.16, 0.39, 1, true );
        shrub( model, 0.75, -0.246, 0.631, 2, false );
        model.ground( 1.72, 0.87, -0.0015, Infinity );
    } );
}

// Render a whole group at once for the map. A single ground plane catches
// the combined shadow and a nearer trunk can shade the lower plants.
export function grove( model, spring ) {
    const { at, cylinder, ground } = model;
    at( 0, 0, 0, Math.PI / 4, () => {
        cylinder( 0, 0.033, 0, 4.19, 0.066, 3.08, foliage( '#81aa60' ) );
        ground( 4.19, 3.08, -0.0015, Infinity );
        at( 0, 0.066, 0, 0, () => {
            if ( spring ) {
                tree( model, -0.74, -0.24, 1.095, 'elm' );
                tree( model, 1.08, -0.11, 0.845, 'cherry' );
            } else {
                tree( model, -1.06, -0.47, 0.91 );
                tree( model, 0.81, -0.29, 1.15, 'elm' );
            }
            for ( let i = 0; i < 17; i++ ) {
                const angle = ( Math.PI * 2 * i ) / 17;
                const x = 1.69 * Math.cos( angle );
                const z = 1.191 * Math.sin( angle );
                const height = 0.54 + 0.164 * Math.cos( i * 2.8 );
                shrub( model, x, z, height, i, z >= -0.15 && i % 3 !== 1 );
            }
        } );
    } );
}
