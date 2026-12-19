import {
    BoxGeometry,
    CatmullRomCurve3,
    Color,
    CylinderGeometry,
    Float32BufferAttribute,
    SphereGeometry,
    TorusGeometry,
    TubeGeometry,
    Vector3,
} from 'three';
import { glaze, metal, stone } from './finishes.js';

const limestone = stone( '#e4d6bd' );
const marble = stone( '#fff3dc' );
const bronze = metal( '#546c71' );
const copper = metal( '#ffffff' );
const seam = metal( '#b2d1bb' );

function flutedShaft() {
    // Give each shaft a slight swell. The grooves run the full height
    // between the two collars, with a narrow ridge between adjacent flutes.
    const shaft = new CylinderGeometry( 0.438, 0.5, 1, 80, 5, true );
    const p = shaft.attributes.position;
    for ( let i = 0; i < p.count; i++ ) {
        const a = Math.atan2( p.getX( i ), p.getZ( i ) );
        const radius =
            1 + 0.036 * Math.cos( Math.PI * p.getY( i ) ) - 0.059 * Math.abs( Math.sin( 8 * a ) );
        p.setX( i, p.getX( i ) * radius );
        p.setZ( i, p.getZ( i ) * radius );
    }
    shaft.computeVertexNormals();
    return shaft;
}

// A pair of scrolls rolls out from the center of each Ionic capital.
function scroll() {
    const path = [ new Vector3( -0.114, 0.062, 0 ) ];
    for ( let i = 0; i <= 26; i++ ) {
        const t = i / 26;
        const angle = 2.925 * Math.PI * t;
        const radius = 0.062 - 0.053 * t;
        path.push( new Vector3( radius * Math.sin( angle ), radius * Math.cos( angle ), 0 ) );
    }
    return new TubeGeometry( new CatmullRomCurve3( path ), 32, 0.011, 6 );
}

function colonnade( { at, box, cylinder, shape } ) {
    for ( let i = 0; i < 10; i++ ) {
        const x = ( i - 4.5 ) * 0.48;
        box( x, 0.698, 1.24, 0.342, 0.096, 0.37, marble );
        cylinder( x, 0.778, 1.24, 0.311, 0.071, 0.311, limestone );
        cylinder( x, 0.827, 1.24, 0.26, 0.041, 0.26, marble );
        shape( flutedShaft, x, 1.425, 1.24, 0.217, 1.18, 0.217, marble );
        cylinder( x, 2.005, 1.24, 0.24, 0.057, 0.24, limestone );
        cylinder( x, 2.065, 1.24, 0.31, 0.08, 0.31, marble );
        box( x, 2.15, 1.24, 0.365, 0.093, 0.37, marble );
        for ( const side of [ -1, 1 ] ) {
            const u = x + side * 0.114;
            at(
                u,
                2.065,
                1.24,
                0,
                () => cylinder( 0, 0, 0, 0.137, 0.357, 0.137, limestone ),
                1,
                Math.PI / 2,
            );
            shape( scroll, u, 2.065, 1.42, 1, 1, 1, marble, side === 1 ? 0 : Math.PI );
        }
    }
}

function dome() {
    // Copper weathers differently on each of the twenty panels. The deeper
    // green near the bottom follows the ribs down to the gutter.
    const roof = new SphereGeometry( 0.5, 160, 32, 0, 2 * Math.PI, 0, Math.PI / 2 );
    const p = roof.attributes.position;
    const eave = new Color( '#4a887f' );
    const crown = new Color( '#a4d3be' );
    const tint = new Color();
    const colors = [];
    for ( let i = 0; i < p.count; i++ ) {
        const t = p.getY( i ) * 2;
        const a = Math.atan2( p.getX( i ), p.getZ( i ) );
        const streak = 0.11 * Math.sin( 13 * a ) + 0.085 * Math.cos( 37 * a + t * 9 );
        const joint = 0.147 * ( 1 - Math.abs( Math.sin( 10 * a ) ) );
        const patina = 0.055 * Math.sin( 71 * a + t * 23 );
        tint.lerpColors( eave, crown, 0.2 + 0.67 * t + ( patina + streak - joint ) * ( 1 - t ** 3 ) );
        colors.push( tint.r, tint.g, tint.b );
    }
    roof.setAttribute( 'color', new Float32BufferAttribute( colors, 3 ) );
    return roof;
}

const rib = () => new TorusGeometry( 0.5, 0.006, 6, 32, Math.PI );

const course = () => new TorusGeometry( 0.5, 0.0023, 5, 120 ).rotateX( Math.PI / 2 );

function rotunda( { box, cylinder, shape } ) {
    cylinder( 0, 2.864, 0, 2.69, 0.092, 2.02, marble );
    cylinder( 0, 3.046, 0, 2.41, 0.319, 1.84, limestone );
    for ( let i = 0; i < 20; i++ ) {
        const a = ( i * Math.PI ) / 10;
        const x = Math.sin( a );
        const z = Math.cos( a );
        const angle = Math.atan2( 0.92 * x, 1.2 * z );
        box( 1.194 * x, 3.046, 0.92 * z, 0.176, 0.231, 0.037, bronze, angle );
        box( 1.214 * x, 3.039, 0.938 * z, 0.024, 0.223, 0.02, limestone, angle );
    }
    cylinder( 0, 3.222, 0, 2.59, 0.08, 1.97, marble );
    cylinder( 0, 3.284, 0, 2.51, 0.055, 1.935, metal( '#487875' ) );
    shape( dome, 0, 3.31, 0, 2.457, 1.47, 1.88, copper );
    // Each arch crosses the crown. Its width follows the ellipse of the drum.
    for ( let i = 0; i < 10; i++ ) {
        const angle = ( i * Math.PI ) / 10;
        const x = 2.457 * Math.cos( angle );
        const z = 1.88 * Math.sin( angle );
        shape( rib, 0, 3.31, 0, Math.hypot( x, z ), 1.47, 1.8, seam, Math.atan2( z, x ) );
    }
    for ( const t of [ 0.26, 0.51, 0.721, 0.872, 0.954 ] ) {
        const width = Math.sqrt( 1 - t * t );
        shape( course, 0, 3.31 + t * 0.735, 0, 2.457 * width, 1.47, 1.88 * width, metal( '#74a697' ) );
    }
    cylinder( 0, 4.045, 0, 0.399, 0.056, 0.317, bronze );
    cylinder( 0, 4.081, 0, 0.386, 0.021, 0.296, seam );
    cylinder( 0, 4.096, 0, 0.312, 0.018, 0.239, bronze );
    shape( dome, 0, 4.1, 0, 0.282, 0.077, 0.219, copper );
}

function inscription( ctx ) {
    const name = 'L O W   M E M O R I A L   L I B R A R Y';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff5dd';
    ctx.fillText( name, 512, 57, 1000 );
    ctx.fillStyle = '#524738';
    ctx.fillText( name, 512, 54, 1000 );
}

// The front steps and the rear gallery share one plinth. Coordinates are
// measured from the back of the two wings, with the stairs facing +Z.
export const landing = 0.13;
const treads = [ 2, 1.49, 1.38, 1.27, 1.16 ];

function windows( { box }, x, z ) {
    const entrance = x === 0;
    const frame = entrance ? metal( '#b78e57' ) : bronze;
    box( x, 1.393, z, 0.415, 1.477, 0.084, frame );
    box( x, 1.397, z + 0.049, 0.351, 1.403, 0.022, glaze( '#2e5969' ) );
    box( x, 1.91, z + 0.059, 0.355, 0.367, 0.012, glaze( '#507781' ) );
    box( x, 1.391, z + 0.066, 0.024, 1.42, 0.031, frame );
    for ( const y of [ 0.88, 1.72, 1.908 ] ) box( x, y, z + 0.066, 0.377, 0.031, 0.033, frame );
    if ( !entrance ) return;
    for ( const side of [ -1, 1 ] ) {
        box( side * 0.094, 0.79, z + 0.063, 0.149, 0.139, 0.022, bronze );
        box( side * 0.054, 1.103, z + 0.064, 0.059, 0.321, 0.016, frame );
        box( side * 0.054, 1.103, z + 0.112, 0.029, 0.252, 0.029, metal( '#ffcc82' ) );
        for ( const y of [ 1.003, 1.203 ] ) box( side * 0.054, y, z + 0.086, 0.026, 0.026, 0.052, frame );
    }
    box( 0, 1.74, z + 0.081, 0.407, 0.074, 0.077, frame );
    box( 0, 0.665, z + 0.066, 0.42, 0.036, 0.094, marble );
}

// Nine tapered stones form a semicircle around the fanlight. Make the
// inner edge of each stone shorter so the joints follow the radii.
const spring = 1.789;
const archRadius = 0.253;
const courseHeight = 0.084;
function archStone() {
    const stone = new BoxGeometry();
    const p = stone.attributes.position;
    for ( let i = 0; i < p.count; i++ )
        p.setX( i, p.getX( i ) * ( 1 + ( p.getY( i ) * courseHeight ) / archRadius ) );
    stone.computeVertexNormals();
    return stone;
}

function sideWindow( { at, box, cylinder, shape, stem } ) {
    const sill = 0.925;
    const height = spring - sill;
    const center = sill + height / 2;
    // The lower half of the round transom sits behind the rectangular sash.
    at(
        0,
        spring,
        0.012,
        0,
        () => {
            cylinder( 0, 0, 0, 0.431, 0.033, 0.431, bronze );
            cylinder( 0, 0.019, 0, 0.382, 0.01, 0.382, glaze( '#61929e' ) );
        },
        1,
        Math.PI / 2,
    );
    for ( let i = -4; i <= 4; i++ ) {
        const a = ( i * Math.PI ) / 9;
        const width = 2 * archRadius * Math.tan( Math.PI / 18 ) - 0.004;
        shape(
            archStone,
            Math.sin( a ) * archRadius,
            spring + Math.cos( a ) * archRadius,
            0.033,
            width,
            courseHeight,
            i ? 0.079 : 0.118,
            i % 2 ? limestone : marble,
            0,
            -a,
        );
    }
    for ( let i = -2; i <= 2; i++ ) {
        const a = ( i * Math.PI ) / 6;
        stem(
            [ 0, spring, 0.036 ],
            [ 0.201 * Math.sin( a ), spring + 0.201 * Math.cos( a ), 0.036 ],
            0.012,
            bronze,
        );
    }
    box( 0, center, 0.019, 2 * archRadius - courseHeight, height, 0.052, bronze );
    box( 0, center, 0.047, 0.368, height - 0.039, 0.015, glaze( '#2d5969' ) );
    // The rails terminate at the central mullion, just below its front face.
    box( 0, center, 0.06, 0.022, height, 0.026, bronze );
    for ( const y of [ 1.124, 1.538, spring ] )
        for ( const side of [ -1, 1 ] ) box( side * 0.109, y, 0.059, 0.196, 0.021, 0.022, bronze );
    for ( const side of [ -1, 1 ] )
        box( side * archRadius, center, 0.035, courseHeight, height, 0.08, marble );
    box( 0, 0.891, 0.062, 0.657, 0.069, 0.144, marble );
    box( 0, 0.821, 0.036, 0.557, 0.072, 0.089, limestone );
}

function gallery( model, file, framePrint ) {
    const { box, at, panel, print, display } = model;
    // Recessed windows in both wings flank a shallow projecting gallery.
    for ( const side of [ -1, 1 ] ) {
        windows( model, side * 2.008, 0.169 );
        box( side * 2.01, 0.728, 0.23, 0.535, 0.121, 0.182, marble );
        box( side * 2.01, 2.146, 0.23, 0.542, 0.111, 0.193, marble );
        box( side * 2.325, 1.417, 0.188, 0.172, 1.554, 0.087, limestone );
    }
    box( 0, 0.081, 0.229, 3.496, 0.162, 0.754, limestone );
    box( 0, 0.175, 0.222, 3.532, 0.066, 0.796, marble );
    box( 0, 1.442, 0.209, 3.353, 2.478, 0.643, limestone );
    for ( const y of [ 0.469, 0.667, 2.214, 2.641 ] ) box( 0, y, 0.224, 3.433, 0.061, 0.724, marble );
    for ( const side of [ -1, 1 ] ) {
        const x = side * 1.568;
        box( x, 1.43, 0.567, 0.182, 1.545, 0.125, marble );
        for ( const y of [ 0.775, 2.111 ] ) box( x, y, 0.567, 0.203, 0.154, 0.164, limestone );
    }
    display( 4, () => at( 0, 0, 0.53, 0, () => framePrint( 0, 1.445, 2.78, 0.989, file, 0.05, true ) ) );
    const name = print(
        896,
        88,
        ( ctx ) => {
            ctx.font = 'bold 60px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#594f40';
            ctx.fillText( 'COLUMBIA  UNIVERSITY', 448, 65, 860 );
        },
        true,
    );
    panel( name, 0, 2.432, 0.534, 2.61, 0.256 );
    box( 0, 2.703, 0.209, 3.565, 0.11, 0.852, marble );
    box( 0, 2.799, 0.212, 3.33, 0.082, 0.701, stone( '#cbbca9' ) );
    box( 0, 2.872, 0.519, 3.32, 0.076, 0.102, marble );
}

export function library( model, file, framePrint ) {
    const { at, box, panel, print } = model;
    for ( const [ i, depth ] of treads.entries() ) {
        const width = 5.19 - i * 0.1;
        const back = -0.196;
        const middle = ( depth + back ) / 2;
        box( 0, 0.053 + i * landing, middle, width, 0.106, depth - back, limestone );
        box( 0, 0.117 + i * landing, middle, width + 0.024, 0.026, depth - back + 0.024, marble );
    }
    box( 0, 1.425, 0.216, 4.8, 1.55, 0.756, stone( '#c5b9a4' ) );
    for ( let i = -4; i <= 4; i++ ) windows( model, i * 0.48, 0.597 );
    for ( const side of [ -1, 1 ] ) {
        for ( let i = 0; i < 7; i++ )
            box( side * 2.284, 0.76 + i * 0.22, 0.219, 0.308, 0.209, 0.806, limestone );
        at( side * 2.438, 0, 0.219, ( side * Math.PI ) / 2, () => sideWindow( model ) );
    }
    at( 0, 0, -0.274, 0, () => colonnade( model ) );
    box( 0, 2.25, 0.508, 5.07, 0.124, 1.456, marble );
    box( 0, 2.461, 0.508, 4.99, 0.316, 1.362, limestone );
    panel( print( 1024, 70, inscription, true ), 0, 2.461, 1.193, 4.11, 0.28 );
    for ( const side of [ -1, 1 ] ) {
        for ( let i = -15; i <= 15; i++ )
            box( i * 0.161, 2.638, 0.508 + side * 0.705, 0.098, 0.076, 0.113, marble );
        for ( let i = -4; i <= 4; i++ )
            box( side * 2.516, 2.638, 0.508 + 0.149 * i, 0.112, 0.076, 0.098, marble );
    }
    box( 0, 2.704, 0.508, 5.22, 0.109, 1.603, marble );
    box( 0, 2.799, 0.508, 4.86, 0.081, 1.362, stone( '#cbbca9' ) );
    for ( const side of [ -1, 1 ] ) {
        box( side * 2.37, 2.87, 0.508, 0.113, 0.077, 1.366, marble );
        box( side * 1.831, 2.87, 1.136, 0.965, 0.077, 0.103, marble );
        box( side * 2.005, 2.87, -0.122, 0.617, 0.077, 0.103, marble );
        box( side * 1.635, 2.871, -0.27, 0.123, 0.074, 0.396, marble );
    }
    at( 0, 0, 0, Math.PI, () => gallery( model, file, framePrint ) );
    at( 0, 0, 0.393, 0, () => rotunda( model ) );
}
