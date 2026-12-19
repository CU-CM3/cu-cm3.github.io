import { CircleGeometry } from 'three';
import { person, reader } from './figures.js';
import { foliage, metal, stone } from './finishes.js';
import { landing, library } from './library.js';
import { doorSign } from './furniture.js';
import { bench, flower, lamppost } from './grounds.js';
import { crown, tree } from './trees.js';

const paving = stone( '#e5d7be' );
const marble = stone( '#fff4df' );
const bronze = metal( '#456572' );
const brass = metal( '#ffcf83' );
const moss = foliage( '#50844a' );
const joint = stone( '#c3b19c' );

const plazaLevel = 0.032;

// Lay the compass, fine joints and paving on one continuous stone surface.
// Each shadow crosses the inlay and the surrounding slabs at the same height.
function pavingPattern( ctx ) {
    const { width, height } = ctx.canvas;
    ctx.translate( width / 2, height / 2 );
    ctx.scale( width / 7.95, height / 6.88 );
    const turn = 2 * Math.PI;
    function course( x, y, color ) {
        ctx.beginPath();
        ctx.ellipse( 0, 0, x, y, 0, 0, turn );
        ctx.fillStyle = color;
        ctx.fill();
    }
    course( 4.06, 3.54, '#fbefdb' );
    course( 3.88, 3.36, '#bba88f' );
    course( 3.804, 3.284, '#eadbc0' );
    for ( const [ band, x, y ] of [
        [ 0, 3.796, 3.276 ],
        [ 1, 2.66, 2.28 ],
    ] ) {
        for ( let i = 0; i < 24; i++ ) {
            ctx.beginPath();
            ctx.moveTo( 0, 0 );
            const start = ( ( i + band * 0.5 ) * turn ) / 24;
            ctx.ellipse( 0, 0, x, y, 0, start, start + turn / 24 );
            ctx.closePath();
            const tone = 222 + Math.round( 4 * Math.sin( i * 17 + band ) ) + 4 * band;
            ctx.fillStyle = 'rgb(' + ( tone + 14 ) + ',' + tone + ',' + ( tone - 23 ) + ')';
            ctx.fill();
            ctx.lineWidth = 0.013;
            ctx.strokeStyle = '#c7b59e';
            ctx.stroke();
        }
    }
    // Vary the limestone within each slab. These marks are part of the
    // paving texture and follow its shadow, even at low camera angles.
    let seed = 7323;
    function grain() {
        seed = ( seed * 16807 ) % 2147483647;
        return seed / 2147483647;
    }
    for ( const color of [ 'rgba(136,90,50,.07)', 'rgba(255,253,230,.28)' ] ) {
        ctx.fillStyle = color;
        for ( let i = 0; i < 7200; i++ )
            ctx.fillRect(
                7.95 * ( grain() - 0.5 ),
                6.88 * ( grain() - 0.5 ),
                0.007 + grain() * 0.019,
                0.007 + grain() * 0.012,
            );
    }
    course( 1.266, 1.266, '#405c63' );
    ctx.fillStyle = '#e4be79';
    for ( let i = 0; i < 48; i++ ) {
        const width = i % 6 === 0 ? 0.046 : 0.017;
        ctx.fillRect( -width / 2, 1.199, width, i % 2 ? 0.023 : 0.043 );
        ctx.rotate( turn / 48 );
    }
    course( 1.204, 1.204, '#d1a35e' );
    course( 1.163, 1.163, '#fff3db' );
    // Each ray has a bronze and a brass face.
    for ( let i = 0; i < 8; i++ ) {
        const length = i % 2 ? 1.046 : 0.745;
        for ( const side of [ -1, 1 ] ) {
            ctx.beginPath();
            ctx.moveTo( 0, 0 );
            ctx.lineTo( 0, length );
            ctx.lineTo( side * 0.137, 0.331 );
            ctx.fillStyle = side === 1 ? '#c89c56' : '#365763';
            ctx.fill();
        }
        ctx.rotate( Math.PI / 4 );
    }
    course( 0.185, 0.185, '#365763' );
    course( 0.129, 0.129, '#dfb162' );
}

function flowerbed( model, side ) {
    const { shape } = model;
    const lavender = '#d6c2ff';
    const petals = [ '#fff8e8', '#ff956e', '#fffbee', lavender, '#f9c351' ];
    for ( let i = 0; i < 13; i++ ) {
        const angle = 0.324 + 0.074 * i;
        const x = side * 4.416 * Math.sin( angle );
        const z = 3.748 * Math.cos( angle );
        if ( side === 1 && Math.abs( x - z ) < 1.26 ) continue;
        const phase = 2.471 * i + side;
        const height = 0.452 + 0.076 * Math.sin( phase );
        const shade = i % 3 ? moss : foliage( '#70a459' );
        shape( crown, x, 0.159, z, 0.635, height, 0.63, shade, phase );
        for ( let j = 0; j < 1 + ( i % 3 ); j++ ) {
            const a = phase + j * 2.31;
            const u = x + 0.143 * Math.cos( a );
            const v = z + 0.132 * Math.sin( a );
            const y = 0.192 + height * 0.54 + 0.025 * Math.cos( 5 * a );
            const size = 0.174 - j * 0.022;
            const color = petals[ ( i + 1 + j * 2 + side ) % petals.length ];
            flower( model, u, y, v, size, color, a );
        }
    }
}

function lawn( model ) {
    const { box, cylinder, at, print, own, panel, display } = model;
    cylinder( 0, -0.27, 0, 9.83, 0.33, 8.39, stone( '#9f8869' ) );
    cylinder( 0, -0.175, 0, 9.889, 0.085, 8.44, stone( '#d4bd91' ) );
    cylinder( 0, -0.073, 0, 9.94, 0.146, 8.48, foliage( '#91bf68' ) );
    for ( const angle of [ 0, Math.PI / 2 ] ) {
        // End each path inside the limestone rim. No strip extends under
        // the library or crosses another path on the far side.
        const edge = angle ? 4.864 : 4.151;
        const length = angle ? 1.142 : 0.978;
        for ( const direction of angle ? [ -1, 1 ] : [ 1 ] ) {
            at( 0, 0, 0, angle * direction, () => {
                const middle = edge - length / 2;
                box( 0, 0.004, middle, 1.45, 0.023, length, paving );
                for ( const side of [ -1, 1 ] )
                    box( side * 0.78, 0.002, middle, 0.105, 0.024, length - 0.035, marble );
                box( 0, 0.015, middle, 1.45, 0.003, 0.018, joint );
            } );
        }
    }
    // The diagonal walk meets the elliptical rim at a right angle. Mount the
    // map in the same local frame so the border follows the paving joints.
    at( 2.78, 0, 2.78, 0.608, () => {
        box( 0, 0.004, 0, 1.16, 0.023, 1.122, paving );
        for ( const side of [ -1, 1 ] ) {
            box( side * 0.59, 0.002, 0, 0.072, 0.024, 1.106, marble );
            box( 0, 0.015, side * 0.211, 1.148, 0.003, 0.017, joint );
        }
        display( 'map', () => {
            box( 0, 0.0225, 0, 1.052, 0.014, 0.349, brass );
            panel( print( 480, 128, doorSign ), 0, 0.0315, 0, 0.984, 0.266, true );
        } );
    } );
    cylinder( 0, 0.015, 0, 7.95, 0.03, 6.88, marble );
    const disc = own( new CircleGeometry( 0.5, 64 ) );
    panel( print( 1280, 1108, pavingPattern ), 0, plazaLevel, 0, 7.95, 6.88, true, disc );
    for ( const side of [ -1, 1 ] ) flowerbed( model, side );
}

function noticeboard( { box, at, display }, room, framePrint ) {
    const patina = metal( '#80a99b' );
    for ( const x of [ -1.324, 1.324 ] ) {
        box( x, 0.588, 0, 0.115, 1.176, 0.115, bronze );
        box( x, 0.109, 0, 0.221, 0.218, 0.221, bronze );
        box( x, 0.246, 0, 0.156, 0.055, 0.156, brass );
    }
    box( 0, 1.802, 0, 2.994, 2.041, 0.14, bronze );
    box( 0, 0.783, 0, 3.042, 0.06, 0.301, brass );
    box( 0, 2.821, 0, 3.143, 0.08, 0.353, patina );
    box( 0, 2.879, 0, 3.055, 0.048, 0.259, bronze );
    display( 0, () => {
        room.portraits.forEach( ( file, i ) =>
            display( [ 0, i ], () =>
                framePrint( ( ( i % 4 ) - 1.5 ) * 0.694, i < 4 ? 2.262 : 1.342, 0.54, 0.709, file, 0.12 ),
            ),
        );
    } );
    for ( const side of [ -1, 1 ] ) {
        box( side * 1.304, 1.802, -0.079, 0.024, 1.782, 0.021, brass );
        box( side * 1.304, 1.802, -0.092, 0.106, 0.106, 0.021, brass, 0, Math.PI / 4 );
    }
    // The class photos hang on the other face of this same noticeboard.
    at( 0, 0, 0, Math.PI, () =>
        room.east.files.forEach( ( file, i ) =>
            display( [ 3, i ], () =>
                framePrint(
                    ( i % 2 ? 1 : -1 ) * 0.574,
                    i < 2 ? 2.262 : 1.342,
                    0.97,
                    0.758,
                    file,
                    0.12,
                    true,
                ),
            ),
        ),
    );
}

export function plaza( model, room, { west, north }, { framePrint } ) {
    const { at, display, glow } = model;
    lawn( model );
    glow( -0.64, 5.42, 1.45, 0xffebc9, 3.2, 9 );
    north( () => {
        library( model, room.south.files[ 0 ], framePrint );
        for ( const x of [ -2.347, 2.347 ] ) lamppost( model, x, 1.742, landing );
        display( 2, () => {
            at( 0, landing, 0, 0, () => {
                person( model, 0.456, 1.737, 1.241, 4 );
                person( model, 1.666, 1.757, -1.439, 5 );
            } );
        } );
    } );
    // Trees and the two low banks of shrubs frame the steps. Leave the
    // east and west paths clear and keep the rear gallery in view.
    for ( const side of [ -1, 1 ] ) {
        at( side * 3.65, 0, -1.803, side * 0.76, () =>
            tree( model, 0, 0, 0.797, side < 0 ? 'elm' : 'lime' ),
        );
        for ( let i = 0; i < 4; i++ ) {
            const angle = 0.639 + i * 0.067;
            model.shape(
                crown,
                side * 4.473 * Math.sin( angle ),
                0.109,
                -3.756 * Math.cos( angle ),
                0.542,
                0.391 + 0.09 * Math.sin( i * 5 ),
                0.491,
                i % 2 ? moss : foliage( '#6c9f4c' ),
                side * i * 2.09,
            );
        }
    }
    west( () => at( -0.713, 0, 0, 0, () => noticeboard( model, room, framePrint ) ) );
    at( 0, plazaLevel, 0, 0, () => {
        display( 0, () => {
            person( model, -2.398, 0.163, 0.908, 0 );
            person( model, -1.225, 0.648, -1.161, 1 );
            person( model, -2.226, 1.459, 2.605, 2 );
        } );
        display( 1, () => {
            person( model, -0.142, 0.257, 0.884, 3, true );
            person( model, 1.067, 0.144, -0.9, 2, true );
            person( model, 0.468, 1.627, 3.23, 0, true );
        } );
    } );
    at(
        3.281,
        plazaLevel,
        0.53,
        -1.761,
        () => {
            bench( model, 0, 0, 0 );
            display( 0, () => at( 0.21, 0, 0, 0, () => reader( model ) ) );
        },
        0.87,
    );
}
