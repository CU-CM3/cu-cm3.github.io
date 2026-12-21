import { windowFrame } from './window.js';
import { cloth, foliage, glaze, light, metal, wood } from './finishes.js';
import { cup, handle, leaf, mouseShell, pedestal, planter, swordLeaf } from './profiles.js';

// Each furnishing faces local +Z.
const ink = '#1c3956';
const frame = metal( '#52687a' );
const oak = wood( '#c88e59' );
const maple = wood( '#edc898' );
const brass = metal( '#ffcb86' );
const silver = metal( '#c1d1dc' );
const white = '#fcf8ec';
const edges = [ -1, 1 ];

export function doorSign( ctx ) {
    ctx.fillStyle = ink;
    ctx.fillRect( 0, 0, 480, 128 );
    ctx.fillStyle = brass.color;
    ctx.beginPath();
    ctx.moveTo( 22, 64 );
    ctx.lineTo( 63, 27 );
    ctx.lineTo( 63, 51 );
    ctx.lineTo( 98, 51 );
    ctx.lineTo( 98, 77 );
    ctx.lineTo( 63, 77 );
    ctx.lineTo( 63, 101 );
    ctx.fill();
    ctx.font = 'bold 70px Georgia, serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = white;
    ctx.fillText( 'Campus map', 117, 67, 342 );
}

const keys = [ '1234567890−=', 'QWERTYUIOP[]', "ASDFGHJKL;'↵", '⇧ZXCVBNM,./⇧', '⌘◆⌥      ◀▲▶' ];

function letters( ctx ) {
    ctx.fillStyle = '#314964';
    ctx.font = 'bold 37px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    keys.forEach( ( row, index ) => {
        for ( let i = 0; i < row.length; i++ ) ctx.fillText( row[ i ], 50 + 100 * i, 45 + 90 * index );
    } );
}

export function keyboard( { bevel, panel, print, cylinder, shape }, x, z, pigment = white ) {
    bevel( x, 0.026, z, 1.26, 0.052, 0.496, silver );
    bevel( x, 0.05, z, 1.218, 0.015, 0.461, frame );
    for ( let row = 0; row < keys.length; row++ ) {
        for ( let key = 0; key < 12; key++ ) {
            if ( keys[ row ][ key ] === ' ' ) continue;
            const color = row === 4 || ( key === 11 && row === 2 ) ? '#b1d4df' : pigment;
            bevel( x - 0.55 + key * 0.1, 0.073, z - 0.18 + row * 0.09, 0.09, 0.038, 0.078, color );
        }
    }
    bevel( x, 0.073, z + 0.18, 0.59, 0.038, 0.078, pigment );
    panel( print( 1200, 450, letters, true ), x, 0.093, z, 1.2, 0.45, true );
    cylinder( x + 0.88, 0.021, z, 0.188, 0.042, 0.296, frame );
    shape( mouseShell, x + 0.88, 0.038, z, 0.202, 0.173, 0.312, glaze( white ) );
    cylinder( x + 0.88, 0.108, z - 0.058, 0.074, 0.023, 0.074, ink, 0, Math.PI / 2 );
    cylinder( x + 0.88, 0.108, z - 0.058, 0.076, 0.012, 0.076, silver, 0, Math.PI / 2 );
}

function coffee( ctx ) {
    const foam = ctx.createRadialGradient( 116, 140, 12, 128, 128, 128 );
    foam.addColorStop( 0, '#895032' );
    foam.addColorStop( 0.85, '#a8653d' );
    foam.addColorStop( 1, '#f1bd78' );
    ctx.fillStyle = foam;
    ctx.arc( 128, 128, 128, 0, 2 * Math.PI );
    ctx.fill();
    ctx.strokeStyle = '#ffefcd';
    ctx.lineCap = 'round';
    for ( let i = 0; i < 5; i++ ) {
        ctx.lineWidth = 14 - i;
        const y = i * 22;
        ctx.beginPath();
        ctx.moveTo( 128, 97 + y );
        for ( const side of [ -1, 1 ] ) {
            ctx.quadraticCurveTo( 128 + side * ( 84 - i * 9 ), 53 + y, 128, 112 + y );
        }
        ctx.stroke();
    }
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo( 128, 66 );
    ctx.lineTo( 128, 210 );
    ctx.stroke();
}

export function coffeeCup( { shape, cylinder, panel, print }, x, y, z, color = white ) {
    const porcelain = glaze( color );
    shape( cup, x, y + 0.15, z, 0.298, 0.3, 0.298, porcelain );
    shape( handle, x + 0.163, y + 0.156, z, 0.199, 0.216, 0.22, porcelain );
    cylinder( x, y + 0.258, z, 0.262, 0.027, 0.262, '#864725' );
    panel( print( 256, 256, coffee, true ), x, y + 0.273, z, 0.262, 0.262, true );
}

export function furniture( model ) {
    const {
        box,
        bevel,
        softBox,
        stem,
        shape,
        at,
        cylinder,
        ring,
        sphere,
        print,
        panel,
        picture,
        badge,
        sunlight,
    } = model;
    function medallion( x, y, z, diameter ) {
        if ( !badge ) return;
        at(
            x,
            y,
            z,
            0,
            () => {
                cylinder( 0, 0, 0, diameter, 0.081, diameter, brass );
                panel( badge, 0, 0.043, 0, diameter, diameter, true );
            },
            1,
            Math.PI / 2,
        );
    }

    function pictureFrame( x, y, w, h, z = 0.05 ) {
        box( x, y, z, w + 0.12, h + 0.12, 0.1, frame );
        box( x, y, z + 0.05, w + 0.04, h + 0.04, 0.03, white );
        return z + 0.067;
    }

    function framePrint( x, y, w, h, file, z, contain ) {
        const face = pictureFrame( x, y, w, h, z );
        panel( picture( file, w / h, contain ), x, y, face, w * 0.93, h * 0.93 );
    }

    function windowPane( x, width, slope ) {
        windowFrame( { at, box, bevel, sphere, stem, panel, print, sunlight }, x, width, slope );
    }

    function door( x ) {
        const walnut = wood( '#855036' );
        const cherry = wood( '#b97446' );
        // Casing, recessed door leaf and transom.
        box( x, 1.52, 0.085, 1.74, 3.04, 0.09, walnut );
        box( x, 1.295, 0.14, 1.47, 2.49, 0.06, cherry );
        box( x, 2.8, 0.14, 1.5, 0.37, 0.06, '#a4d7f1' );
        for ( const edge of edges ) {
            box( x + edge * 0.83, 1.54, 0.15, 0.14, 3.08, 0.18, white );
            box( x + edge * 0.26, 2.8, 0.19, 0.045, 0.38, 0.07, walnut );
        }
        box( x, 3.08, 0.15, 1.94, 0.14, 0.24, white );
        box( x, 3.17, 0.15, 2.03, 0.05, 0.28, oak );
        box( x, 2.58, 0.18, 1.53, 0.09, 0.11, walnut );
        box( x, 0.025, 0.2, 1.47, 0.05, 0.4, oak );
        for ( const [ y, height ] of [
            [ 1.82, 1.14 ],
            [ 0.65, 0.76 ],
        ] ) {
            box( x, y, 0.18, 1.15, height, 0.04, walnut );
            bevel( x, y, 0.21, 1.06, height - 0.09, 0.045, wood( '#a76540' ) );
        }
        // Keep the plaque above the sculptures at the first quarter turn.
        box( x, 2.14, 0.245, 1.23, 0.37, 0.05, brass );
        panel( print( 480, 128, doorSign ), x, 2.14, 0.272, 1.15, 0.31 );
        box( x, 0.15, 0.18, 1.36, 0.15, 0.03, brass );
        box( x - 0.62, 1.16, 0.2, 0.115, 0.22, 0.09, ink );
        sphere( x - 0.62, 1.19, 0.29, 0.1, 0.1, 0.15, brass );
        box( x - 0.52, 1.19, 0.35, 0.26, 0.06, 0.065, brass );
    }

    function plant( x, z, size = 1, upright = false ) {
        at( x, 0, z, 0, () => {
            const height = 0.58 * size;
            const ceramic = glaze( '#fff5df' );
            cylinder( 0, 0.027, 0, 0.55, 0.054, 0.55, ceramic );
            ring( 0, 0.052, 0, 0.57, 0.37, 0.57, brass );
            shape( planter, 0, 0.05 + height / 2, 0, 0.71, height, 0.71, ceramic );
            ring( 0, 0.05 + height * 0.89, 0, 0.717, 0.48, 0.717, brass );
            cylinder( 0, height * 0.94, 0, 0.612, 0.058, 0.612, '#533f34' );
            for ( let i = 0; i < 15; i++ ) {
                at( 0, 0, 0, i * 2.4, () => {
                    if ( upright ) {
                        const length = ( 1.58 - i * 0.059 + 0.169 * Math.sin( 2 * i ) ) * size;
                        // The outer leaves spread parallel to the sill.
                        const angle = 0.036 + i * ( 0.009 + 0.014 * Math.sin( 2.4 * i ) ** 2 );
                        const u = 0.034 + 0.006 * i + ( Math.sin( angle ) * length ) / 2;
                        const v = height * 0.92 + ( Math.cos( angle ) * length ) / 2;
                        const green = i % 2 ? '#669450' : '#407853';
                        shape( swordLeaf, u, v, 0, 0.18, length, 0.176, foliage( green ), 0, -angle );
                        return;
                    }
                    const spread = 0.09 + 0.006 * i;
                    const base = ( 1.18 - 0.035 * i ) * size;
                    const green = [ '#347965', '#7dac60', '#1c665c', '#499266' ][ i % 4 ];
                    const angle = 0.19 + 0.089 * i;
                    const length = 0.85 * size;
                    const u = spread + ( Math.sin( angle ) * length ) / 2;
                    const v = base + ( Math.cos( angle ) * length ) / 2;
                    stem( [ 0.025, height * 0.92, 0 ], [ spread, base, 0 ], 0.026, '#507d43' );
                    shape( leaf, u, v, 0, 0.59, length, 0.32, foliage( green ), 0, -angle );
                } );
            }
        } );
    }

    function legs( width, height, depth ) {
        for ( const x of edges ) {
            for ( const z of edges ) {
                box(
                    x * ( width / 2 - 0.1 ),
                    height / 2,
                    z * ( depth / 2 - 0.1 ),
                    0.085,
                    height,
                    0.085,
                    frame,
                );
            }
        }
    }
    function table( width, height, depth ) {
        legs( width, height, depth );
        box( 0, height - 0.095, 0, width - 0.18, 0.14, depth - 0.18, wood( '#9c603d' ) );
        bevel( 0, height - 0.02, 0, width - 0.03, 0.095, depth - 0.03, oak );
        bevel( 0, height + 0.05, 0, width, 0.06, depth, maple );
    }
    function chair( x, z, yaw, color = '#397eae' ) {
        at( x, 0, z, yaw, () => {
            legs( 0.73, 0.407, 0.73 );
            bevel( 0, 0.425, 0, 0.77, 0.07, 0.75, oak );
            softBox( 0, 0.5, 0, 0.78, 0.16, 0.77, cloth( color ) );
            at(
                0,
                0.843,
                0.322,
                0,
                () => {
                    softBox( 0, 0.02, 0, 0.8, 0.59, 0.16, cloth( color ) );
                    softBox( 0, 0.02, 0.068, 0.79, 0.56, 0.068, wood( '#a46a48' ) );
                    for ( const side of edges ) {
                        box( side * 0.266, -0.145, 0.102, 0.059, 0.436, 0.044, frame );
                        sphere( side * 0.266, 0.018, 0.126, 0.041, 0.041, 0.014, brass );
                    }
                },
                1,
                0.13,
            );
        } );
    }
    function books( x, y, z ) {
        for ( let i = 0; i < 3; i++ ) {
            at( x, y + i * 0.1, z, 0.16 * ( i - 1 ), () => {
                const cover = [ ink, '#af544b', '#397784' ][ i ];
                box( 0, 0.05, 0, 0.465, 0.077, 0.62, white );
                for ( const y of [ 0.007, 0.093 ] ) box( 0, y, 0, 0.51, 0.014, 0.65, cover );
                softBox( -0.24, 0.05, 0, 0.056, 0.101, 0.65, cover );
                for ( const z of [ -0.22, 0.22 ] ) box( -0.244, 0.05, z, 0.06, 0.104, 0.02, brass );
                if ( i === 2 ) {
                    box( 0, 0.101, -0.075, 0.115, 0.004, 0.115, brass, Math.PI / 4 );
                    box( 0, 0.104, -0.075, 0.081, 0.004, 0.081, cover, Math.PI / 4 );
                    box( 0.17, 0.051, 0, 0.031, 0.105, 0.655, ink );
                }
            } );
        }
    }
    // The monitor sits on the work surface. The screen can hold a picture,
    // a slideshow or a set of independently selectable news windows.
    function monitor( width, height, drawScreen, outlet = 0.536 ) {
        const y = height / 2 + 0.38;
        const bezel = '#15283b';
        softBox( 0, 0.028, 0, width * 0.36, 0.055, 0.43, frame );
        softBox( 0, 0.061, 0, width * 0.356, 0.031, 0.415, silver );
        // A solid upright meets the hinge behind the panel. The vents and
        // fittings stay in place as the visitor walks around the desk.
        const back = -0.161;
        bevel( 0, y * 0.49, -0.143, width * 0.09, y * 0.95, 0.113, silver );
        softBox( 0, y, -0.082, width * 0.55, height * 0.53, 0.157, frame );
        cylinder( 0, y * 0.943, back, 0.142, width * 0.13, 0.142, bezel, 0, Math.PI / 2 );
        // The desk return is shallower than the news desk. Curve each lead
        // from the rear connector to a grommet inside the edge of that top.
        const port = Math.min( 0.64, 0.535 * y );
        const gauge = Math.min( 0.05, height * 0.021 );
        const offset = outlet < 0.32 ? -0.228 * width : 0;
        const diameter = Math.min( 0.243, outlet * 0.46 );
        bevel( 0, port, -0.208, 0.139, 0.092, 0.057, bezel );
        cylinder( offset, 0.009, -outlet, diameter, 0.018, diameter, brass );
        cylinder( offset, 0.015, -outlet, 0.76 * diameter, 0.023, 0.76 * diameter, bezel );
        let point = [ 0, port, -0.223 ];
        for ( let i = 1; i <= 16; i++ ) {
            const t = i / 16;
            const smooth = t * t * ( 3 - 2 * t );
            const end = [
                offset * smooth * ( 0.56 + 0.44 * t ),
                port + ( 0.014 - port ) * ( smooth + 0.5 * t * ( 1 - t ) ),
                -0.223 - ( outlet - 0.223 ) * t - 0.23 * t * ( 1 - t ) ** 2,
            ];
            stem( point, end, gauge, bezel );
            sphere( ...end, gauge, gauge, gauge, bezel );
            point = end;
        }
        for ( let i = -8; i <= 8; i++ ) {
            const x = ( width * i ) / 23;
            box( x, y + 0.418 * height, -0.097, width * 0.028, 0.022, 0.007, frame );
        }
        bevel( 0, y, -0.026, width + 0.176, height + 0.212, 0.14, silver );
        bevel( 0, y, 0.04, width + 0.16, height + 0.2, 0.06, bezel );
        box( 0, 0.32, 0.077, width + 0.097, 0.072, 0.018, silver );
        sphere( 0, height + 0.43, 0.071, 0.044, 0.044, 0.018, frame );
        sphere( width * 0.46, 0.32, 0.089, 0.035, 0.035, 0.01, '#59ffe9' );
        at( 0, y, 0.073, 0, drawScreen );
    }

    function lamp( x, y, z ) {
        shape( pedestal, x, y + 0.062, z, 0.44, 0.124, 0.44, brass );
        cylinder( x, y + 0.407, z - 0.118, 0.044, 0.62, 0.044, brass );
        stem( [ x, y + 0.096, z ], [ x, y + 0.15, z - 0.118 ], 0.067, brass );
        for ( const side of edges ) {
            stem( [ x, y + 0.44, z - 0.12 ], [ x + side * 0.346, y + 0.55, z - 0.09 ], 0.031, brass );
            stem(
                [ x + side * 0.346, y + 0.55, z - 0.09 ],
                [ x + side * 0.346, y + 0.72, z ],
                0.031,
                brass,
            );
            sphere( x + side * 0.343, y + 0.72, z, 0.086, 0.086, 0.086, brass );
        }
        softBox( x, y + 0.74, z, 0.656, 0.244, 0.407, glaze( '#137062' ) );
        softBox( x, y + 0.632, z, 0.666, 0.045, 0.425, brass );
        softBox( x, y + 0.605, z, 0.607, 0.042, 0.383, light( '#ffeda0' ) );
        stem( [ x + 0.24, y + 0.62, z ], [ x + 0.24, y + 0.35, z ], 0.012, brass );
        sphere( x + 0.24, y + 0.34, z, 0.044, 0.067, 0.044, brass );
    }

    function mug( x, y, z, color ) {
        cylinder( x, y + 0.012, z, 0.411, 0.024, 0.411, oak );
        coffeeCup( model, x, y + 0.024, z, color );
    }

    return {
        medallion,
        pictureFrame,
        framePrint,
        windowPane,
        door,
        plant,
        table,
        chair,
        books,
        monitor,
        keyboard: keyboard.bind( null, model ),
        lamp,
        mug,
    };
}
