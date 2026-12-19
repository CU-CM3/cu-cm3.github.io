import {
    BufferGeometry,
    CatmullRomCurve3,
    Float32BufferAttribute,
    TubeGeometry,
    Vector3,
} from 'three';
import { light, metal, stone } from './finishes.js';

const brass = metal( '#ffd288' );
const trim = '#fbf9ee';
const granite = stone( '#e4d9c0' );
const bronze = metal( '#324f5c' );

function pier( { box, at, cylinder, taper, sphere } ) {
    const brick = [ '#994b39', '#ac5e4a', '#a0523d', '#b86953' ].map( stone );
    box( 0, 1.494, 0, 0.561, 2.434, 0.561, stone( '#d6c4ac' ) );
    for ( let i = 0; i < 14; i++ ) {
        // Rotate alternate courses to stagger the joints on all four faces.
        at( 0, 0.388 + 0.17 * i, 0, ( i * Math.PI ) / 2, () => {
            box( 0, 0, 0.147, 0.57, 0.157, 0.276, brick[ ( 3 * i ) % 4 ] );
            box( 0, 0, -0.147, 0.57, 0.157, 0.276, brick[ ( i + 1 ) % 4 ] );
        } );
    }
    box( 0, 0.123, 0, 0.756, 0.246, 0.756, granite );
    box( 0, 0.265, 0, 0.661, 0.108, 0.661, trim );
    box( 0, 2.722, 0, 0.667, 0.091, 0.667, granite );
    box( 0, 2.826, 0, 0.779, 0.127, 0.779, trim );
    box( 0, 2.91, 0, 0.626, 0.069, 0.626, granite );
    taper( 0, 3.017, 0, 0.412, 0.151, 0.412, bronze );
    cylinder( 0, 3.107, 0, 0.339, 0.059, 0.339, brass );
    sphere( 0, 3.369, 0, 0.539, 0.599, 0.539, light( '#ffe4a7' ) );
    taper( 0, 3.645, 0, 0.211, 0.087, 0.211, bronze );
    sphere( 0, 3.708, 0, 0.091, 0.121, 0.091, brass );
}

// The open gates mark the entrance on the campus map. They have no
// plaque or exhibit of their own. The desk phone is in the office.
export function gate( model ) {
    const { box, at, ring, cylinder, sphere, stem, taper } = model;
    const arch = ( i ) => 2.728 - 0.009 * ( 6 - i ) ** 2;
    for ( const side of [ -1, 1 ] ) {
        at( side * 1.58, 0, 0, 0, () => pier( model ) );
        at( side * 1.287, 0, 0, -side * 1.69, () => {
            for ( const y of [ 0.21, 0.48, 1.914, 2.162 ] )
                box( -side * 0.632, y, 0, 1.266, 0.059, 0.075, bronze );
            for ( let i = 0; i < 6; i++ ) {
                const x = -side * ( 0.043 + 0.2 * i );
                for ( const y of [ 0.345, 2.038 ] )
                    at(
                        x - side * 0.1,
                        y,
                        0,
                        0,
                        () => ring( 0, 0, 0, 0.193, 0.356, 0.224, bronze ),
                        1,
                        Math.PI / 2,
                    );
                stem(
                    [ x, arch( i ) - 0.156, 0 ],
                    [ x - side * 0.2, arch( i + 1 ) - 0.156, 0 ],
                    0.057,
                    bronze,
                );
            }
            for ( let i = 0; i <= 6; i++ ) {
                const x = -side * ( 0.043 + 0.2 * i );
                const h = arch( i );
                cylinder( x, h / 2 + 0.05, 0, 0.052, h - 0.1, 0.052, bronze );
                sphere( x, h, 0, 0.109, 0.104, 0.109, brass );
                taper( x, h + 0.074, 0, 0.085, 0.117, 0.085, brass );
            }
            for ( const y of [ 0.481, 1.915 ] ) cylinder( 0, y, 0, 0.099, 0.234, 0.099, brass );
        } );
    }
}

// One continuous helix joins the handset to the socket. Both ends turn
// with the telephone and the middle of the cord rests on the counter.
function cord() {
    const path = [ new Vector3( -0.373, 0.32, 0.341 ), new Vector3( -0.476, 0.292, 0.409 ) ];
    for ( let i = 0; i <= 96; i++ ) {
        const t = i / 96;
        const angle = t * 24 * Math.PI;
        const y = 0.055 + 0.078 * ( 2 * t - 1 ) ** 4;
        path.push(
            new Vector3(
                -0.503 + 0.038 * Math.sin( angle ),
                y + 0.038 * Math.cos( angle ),
                0.352 - t * 0.513,
            ),
        );
    }
    path.push( new Vector3( -0.393, 0.126, -0.221 ) );
    return new TubeGeometry( new CatmullRomCurve3( path ), 208, 0.014, 6 );
}

// Each section gives the distance from the midpoint, the half-width and
// the heights of the two faces. Both ends sit in the cradle, with a gap
// under the grip. The mouthpiece meets the first turn of the cord.
function handset() {
    const sections = [
        [ 0, 0.076, 0.351, 0.46 ],
        [ 0.118, 0.078, 0.346, 0.457 ],
        [ 0.171, 0.084, 0.335, 0.454 ],
        [ 0.208, 0.098, 0.304, 0.451 ],
        [ 0.229, 0.112, 0.262, 0.447 ],
        [ 0.255, 0.121, 0.244, 0.443 ],
        [ 0.324, 0.126, 0.244, 0.432 ],
        [ 0.37, 0.125, 0.244, 0.427 ],
        [ 0.406, 0.111, 0.252, 0.412 ],
        [ 0.427, 0.089, 0.274, 0.395 ],
        [ 0.436, 0.057, 0.301, 0.368 ],
    ];
    const vertices = [ 0, 0.335, -0.438 ],
        indices = [];
    const curve = ( t ) => Math.sign( t ) * Math.abs( t ) ** 0.63;
    const sides = 20;
    for ( let j = 1 - sections.length; j < sections.length; j++ ) {
        const [ z, r, bottom, top ] = sections[ Math.abs( j ) ];
        const first = vertices.length / 3;
        for ( let i = 0; i < sides; i++ ) {
            const angle = ( 2 * Math.PI * i ) / sides;
            const y = ( bottom + top + ( top - bottom ) * curve( Math.sin( angle ) ) ) / 2;
            vertices.push( r * curve( Math.cos( angle ) ), y, Math.sign( j ) * z );
            const a = first + i,
                b = first + ( ( i + 1 ) % sides );
            if ( first === 1 ) indices.push( 0, b, a );
            else indices.push( a - sides, b - sides, a, b - sides, b, a );
        }
    }
    const end = vertices.length / 3;
    vertices.push( 0, 0.335, 0.438 );
    for ( let i = 0; i < sides; i++ )
        indices.push( end - sides + i, end - sides + ( ( i + 1 ) % sides ), end );
    const geometry = new BufferGeometry();
    geometry.setAttribute( 'position', new Float32BufferAttribute( vertices, 3 ) );
    geometry.setIndex( indices );
    geometry.computeVertexNormals();
    return geometry;
}

function dial( ctx, phone ) {
    ctx.fillStyle = '#b6d8bc';
    ctx.fillRect( 46, 17, 364, 96 );
    ctx.fillStyle = '#223f41';
    for ( let i = 0; i < 4; i++ ) ctx.fillRect( 64 + 10 * i, 79 - i * 10, 6, 8 + i * 10 );
    ctx.font = 'bold 38px monospace';
    ctx.fillText( phone, 117, 80, 277 );
    ctx.fillStyle = '#243d55';
    ctx.font = 'bold 52px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for ( const [ i, key ] of [ ...'123456789*0#' ].entries() )
        ctx.fillText( key, 76 + 152 * ( i % 3 ), 235 + Math.floor( i / 3 ) * 110 );
}

export function telephone( { softBox, bevel, shape, panel, print, sphere }, phone ) {
    const receiver = '#1b2c43';
    softBox( 0, 0.059, 0, 0.84, 0.118, 0.8, '#101c2b' );
    softBox( 0, 0.175, 0, 0.86, 0.154, 0.82, '#334b61' );
    shape( handset, -0.268, 0, 0, 1, 1, 1, receiver );
    bevel( 0.106, 0.265, -0.251, 0.418, 0.045, 0.146, receiver );
    sphere( 0.344, 0.251, -0.25, 0.036, 0.024, 0.036, light( '#8cdeae' ) );
    for ( let i = 0; i < 8; i++ )
        softBox( 0.363, 0.251, -0.071 + i * 0.041, 0.043, 0.006, 0.014, '#142434' );
    for ( let i = 0; i < 12; i++ )
        bevel(
            -0.046 + ( i % 3 ) * 0.152,
            0.268,
            -0.081 + Math.floor( i / 3 ) * 0.11,
            0.112,
            0.039,
            0.081,
            i === 9 ? '#ed9859' : trim,
        );
    // The LCD and the key tops share one plane and one print.
    panel(
        print( 456, 620, ( ctx ) => dial( ctx, phone ), true ),
        0.106,
        0.289,
        -0.006,
        0.456,
        0.62,
        true,
    );
    shape( cord, 0, 0, 0, 1, 1, 1, receiver );
}
