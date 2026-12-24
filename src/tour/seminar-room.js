import { layout } from './view.js';
import { diffusionBoard } from './diffusion-board.js';
import { seminarScreen } from './seminar-screen.js';
import { seminarClock } from './wall-displays.js';
import { speaker } from './stereo.js';
import { lecturer, student } from './figures.js';
import { cloth, glaze, light, metal, wood as timber } from './finishes.js';

const ink = '#203d60';
const wood = timber( '#b5754c' );
const brass = metal( '#ffcc81' );
const trim = '#fbf9ee';

// Two straps pass over the back of the empty chair. Keep the satchel
// below the shelf on the wall and behind the seat cushion.
function satchel( { at, softBox, bevel, box, sphere } ) {
    const leather = cloth( '#915039' );
    const canvas = cloth( '#98502c' );
    at( 0.62, 0.812, 0.591, 0, () => {
        softBox( 0, 0, 0, 0.596, 0.497, 0.21, canvas );
        softBox( 0, -0.089, 0.09, 0.495, 0.22, 0.077, cloth( '#c9814e' ) );
        softBox( 0, 0.125, 0.09, 0.603, 0.238, 0.101, leather );
        bevel( 0, 0.042, 0.136, 0.529, 0.019, 0.014, '#dc9f61' );
        for ( const x of [ -0.163, 0.163 ] ) {
            box( x, 0.255, -0.098, 0.061, 0.201, 0.024, leather );
            bevel( x, 0.359, -0.206, 0.062, 0.022, 0.236, leather );
            at( x, 0.133, -0.354, 0, () => box( 0, 0, 0, 0.061, 0.449, 0.024, leather ), 1, 0.16 );
            softBox( x, -0.004, 0.139, 0.062, 0.261, 0.026, '#6d3b27' );
            bevel( x, 0.004, 0.155, 0.084, 0.061, 0.017, brass );
            sphere( x, -0.088, 0.151, 0.021, 0.021, 0.013, brass );
        }
    } );
}

function studyKit( { at, bevel, box, cylinder, taper, ring } ) {
    at( 0.615, 0.94, -0.701, -0.167, () => {
        const jacket = cloth( '#335677' );
        bevel( 0, 0.053, 0, 0.59, 0.106, 0.436, jacket );
        box( 0.016, 0.052, 0.002, 0.565, 0.074, 0.441, trim );
        for ( const x of [ -0.254, 0.249 ] ) box( x, 0.107, 0, 0.012, 0.006, 0.432, brass );
        box( 0, 0.107, 0, 0.106, 0.006, 0.106, brass, Math.PI / 4 );
        box( 0, 0.111, 0, 0.077, 0.005, 0.077, jacket, Math.PI / 4 );
        cylinder( 0.421, 0.019, 0, 0.038, 0.458, 0.038, ink, 1.535, Math.PI / 2 );
    } );
    // Keep the bottle on the aisle side, clear of the date on the board.
    at( 0.119, 0.94, -0.753, 0, () => {
        const bottle = glaze( '#277472' );
        cylinder( 0, 0.219, 0, 0.177, 0.438, 0.177, bottle );
        taper( 0, 0.474, 0, 0.177, 0.072, 0.177, bottle );
        ring( 0, 0.017, 0, 0.186, 0.14, 0.186, brass );
        cylinder( 0, 0.544, 0, 0.14, 0.074, 0.14, brass );
    } );
}

export function seminarRoom(
    model,
    room,
    { west, north, east, south },
    { framePrint, windowPane, chair, plant, medallion },
) {
    const { box, bevel, softBox, at, cylinder, sphere, stem, glow, display } = model;
    const steel = metal( '#bbcbd4' );
    const dark = '#162c43';
    const presentation = seminarScreen( model, room.exhibits[ 2 ].file );
    let setTime;
    south( () => {
        setTime = display( [ 2, 'clock', 'Seminar clock' ], () => seminarClock( model ) );
    } );
    const { end } = layout.seminars;
    west( () => {
        display( 0, () => framePrint( -0.43, 2.14, 3.82, 2.39, room.exhibits[ 0 ].file ) );
        windowPane( 3.47, 2.23, 0.49 );
        windowPane( -3.92, 1.9 );
    } );
    north( () => {
        display( 2, () => {
            box( 0.61, 2.016, 0.088, 5.08, 2.85, 0.09, ink );
            presentation.mount( 0.61, 2.016, 0.135, 4.92, 2.72 );
            box( 0.61, 3.473, 0.11, 5.08, 0.064, 0.039, ink );
            cylinder( 0.61, 3.539, 0.186, 0.204, 5.28, 0.204, steel, 0, Math.PI / 2 );
            for ( const x of [ -2.03, 3.25 ] ) {
                box( x, 3.539, 0.079, 0.069, 0.13, 0.158, ink );
                cylinder( x, 3.539, 0.186, 0.22, 0.07, 0.22, ink, 0, Math.PI / 2 );
            }
            box( 0.61, 0.547, 0.15, 5.18, 0.09, 0.14, ink );
            box( 0.61, 0.464, 0.15, 0.21, 0.076, 0.034, steel );
        } );
        // Slatted acoustic panels carry the brackets for the loudspeakers.
        for ( const x of [ -4.11, 4.26 ] ) {
            box( x, 1.922, 0.035, 1.324, 2.945, 0.07, cloth( '#3a414b' ) );
            for ( let i = -5; i <= 5; i++ )
                box( x + i * 0.119, 1.922, 0.111, 0.078, 2.945, 0.082, timber( '#b7794b' ) );
            for ( const y of [ 0.44, 3.407 ] ) box( x, y, 0.075, 1.334, 0.027, 0.15, brass );
            box( x, 2.69, 0.175, 0.244, 0.404, 0.046, steel );
            at( x, 2.69, 0.348, 0, () => speaker( model, ink, steel ) );
        }
    } );
    glow( 0.61, 2.64, -end + 1.12, 0xc7e4ff, 2.06, 5 );
    function lectern() {
        lecturer( model );
        bevel( 0, 0.7, 0, 1.15, 1.4, 0.76, ink );
        for ( const x of [ -0.541, 0.541 ] ) {
            box( x, 0.705, 0, 0.091, 1.41, 0.815, wood );
            box( x, 0.705, 0.412, 0.033, 1.37, 0.018, brass );
        }
        bevel( 0, 0.091, 0, 1.244, 0.178, 0.868, wood );
        bevel( 0, 1.45, 0, 1.32, 0.11, 0.88, wood );
        model.tabletop( 1.505 );
        medallion( 0, 0.93, 0.402, 0.755 );
        cylinder( -0.401, 1.537, 0.15, 0.151, 0.063, 0.151, dark );
        stem( [ -0.401, 1.546, 0.15 ], [ -0.401, 1.91, 0.145 ], 0.027, dark );
        stem( [ -0.401, 1.902, 0.145 ], [ -0.307, 1.974, 0.041 ], 0.036, dark );
        sphere( -0.307, 1.974, 0.041, 0.117, 0.112, 0.124, dark );
        at(
            0.221,
            1.77,
            0.178,
            0,
            () => {
                bevel( 0, 0, 0, 0.73, 0.505, 0.054, steel );
                box( 0, 0, -0.028, 0.68, 0.449, 0.012, dark );
                at( 0, 0, -0.035, Math.PI, () => presentation.mount( 0, 0, 0, 0.654, 0.361 ) );
                sphere( 0, 0, 0.028, 0.113, 0.113, 0.022, ink );
            },
            1,
            0.18,
        );
        bevel( 0.22, 1.532, -0.06, 0.73, 0.053, 0.47, steel );
        cylinder( 0.22, 1.547, 0.132, 0.057, 0.634, 0.057, dark, 0, Math.PI / 2 );
        box( 0.22, 1.559, -0.023, 0.642, 0.007, 0.195, '#557083' );
        for ( let row = 0; row < 4; row++ ) {
            for ( let key = 0; key < 11; key++ ) {
                if ( row === 0 && key > 2 && key < 8 ) continue;
                box(
                    0.22 + ( key - 5 ) * 0.057,
                    1.564,
                    row * 0.046 - 0.092,
                    0.048,
                    0.006,
                    0.038,
                    dark,
                );
            }
        }
        box( 0.22, 1.564, -0.092, 0.278, 0.006, 0.038, dark );
        bevel( 0.22, 1.559, -0.199, 0.237, 0.005, 0.123, metal( '#89a8ba' ) );
    }
    // A low stage ends before the cross aisle. The lectern and its speaker
    // stand to the left of the entire projected image.
    const stage = -end + 1.434;
    box( 0, 0.057, stage, 9.52, 0.114, 2.48, ink );
    bevel( 0, 0.137, stage, 9.61, 0.046, 2.56, timber( '#be8a60' ) );
    box( 0, 0.098, stage + 1.245, 9.46, 0.023, 0.012, brass );
    model.tabletop( 0.16 );
    display( 1, () => at( -2.685, 0.16, -end + 1.917, 0.144, lectern ) );
    at( 4.072, 0.16, stage + 0.377, 0, () => plant( 0, 0, 1, true ), 0.813 );
    at( -4.121, 0.16, stage + 0.482, 0, () => plant( 0, 0 ), 0.625 );

    // Each bank has three seats. Leave clear routes along both side walls,
    // down the middle and across the room behind the back row.
    const front = -end + 2.714;
    const back = end - 0.4;
    const length = back - front;
    const middle = ( front + back ) / 2;
    box( 0, 0.01, middle, 1.464, 0.02, length, cloth( '#204c69' ) );
    for ( const side of [ -1, 1 ] )
        box( side * 0.652, 0.022, middle, 0.03, 0.006, length - 0.012, cloth( '#d9bd81' ) );

    const spacing = 1.956;
    function bank( row, side, seats ) {
        const rise = row * 0.16;
        at( side * 2.68, rise, -0.657 + row * spacing, 0, () => {
            if ( row ) {
                model.tabletop( 0 );
                box( 0, -( rise + 0.045 ) / 2, -0.262, 3.765, rise - 0.045, spacing - 0.003, wood );
                box( 0, -0.0225, -0.262, 3.78, 0.045, spacing - 0.003, timber( '#c99764' ) );
                box( -side * 1.84, 0.004, -0.262, 0.041, 0.008, spacing - 0.012, brass );
                box( -side * 1.886, -0.095, 0.083, 0.012, 0.049, 0.37, light( '#ffda86' ) );
            }
            for ( const x of [ -1.66, -0.589, 0.589, 1.66 ] )
                box( x, 0.42, -0.71, 0.112, 0.84, 0.55, ink );
            box( 0, 0.686, -0.937, 3.254, 0.307, 0.08, timber( '#a05a3a' ) );
            bevel( 0, 0.89, -0.7, 3.65, 0.1, 0.63, timber( '#dfaa72' ) );
            model.tabletop( 0.94 );
            seats.forEach( ( seat, col ) => {
                const x = ( col - 1 ) * 1.178;
                chair( x, 0, 0, '#2b6483' );
                if ( !seat ) return;
                const [ pose, index, color ] = seat;
                if ( pose === 'bag' ) {
                    at( x - 0.62, 0, 0, 0, () => {
                        satchel( model );
                        studyKit( model );
                    } );
                    return;
                }
                const turn = Math.atan2( x + side * 2.68 + 0.94, 6 + row * spacing ) * 0.6;
                student( model, x, pose, index, color, turn );
                if ( pose === 'writing' )
                    at( x, 0.94, -0.665, 0.118, () => {
                        box( 0, 0.019, 0, 0.614, 0.038, 0.451, ink );
                        box( 0.009, 0.052, 0, 0.563, 0.043, 0.422, trim );
                        for ( let i = 0; i < 5; i++ )
                            box( 0.014, 0.075, 0.069 * ( i - 2 ), 0.453, 0.005, 0.008, '#829bb0' );
                    } );
                if ( pose === 'listening' )
                    at( x, 0.94, -0.69, -0.12, () => {
                        softBox( 0, 0.042, 0, 0.527, 0.084, 0.422, cloth( '#266c6c' ) );
                        box( 0.012, 0.043, 0, 0.508, 0.044, 0.424, trim );
                        box( 0.17, 0.044, 0, 0.028, 0.09, 0.433, ink );
                    } );
            } );
        } );
    }
    bank( 0, -1, [ null, [ 'listening', 5 ], [ 'writing', 3, '#b8603b' ] ] );
    bank( 0, 1, [ [ 'writing', 1, '#287978' ], null, null ] );
    bank( 1, -1, [ null, [ 'writing', 4 ], [ 'listening', 0 ] ] );
    bank( 1, 1, [ null, [ 'listening', 3 ], null ] );
    bank( 2, -1, [ null, [ 'asking', 2, '#2d7769' ], null ] );
    bank( 2, 1, [ [ 'writing', 5, '#745785' ], [ 'bag' ], [ 'listening', 2 ] ] );

    function project( page ) {
        presentation.project( page );
        setTime( page?.start );
    }
    project( room.archive );
    return { project, showSample: diffusionBoard( model, east ) };
}
