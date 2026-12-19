import { cloth, foliage, glaze, metal, stone } from './finishes.js';
import { bench, flower, lamppost } from './grounds.js';
import { crown, tree } from './trees.js';

// The map uses small renders of these groups. Render each tree with
// the objects underneath so that the branches shade the bench and bike.
const brass = metal( '#efc584' );
const rail = metal( '#364e59' );
const limestone = stone( '#f6e6c9' );
const pavers = stone( '#e4c6a0' );

function bicycle( { at, bevel, cylinder, ring, sphere, stem } ) {
    const enamel = glaze( '#cc422f' );
    const steel = metal( '#bcd1d3' );
    const tire = '#273139';
    const leather = '#714332';
    const pedal = [ -0.073, 0.29, 0 ];
    const saddle = [ -0.245, 0.943, 0 ];
    const fork = [ 0.425, 0.787, 0 ];
    const front = [ 0.619, 0.391, 0 ];
    const rear = [ -0.619, 0.391, 0 ];
    for ( const [ x, y ] of [ front, rear ] ) {
        at(
            x,
            y,
            0,
            0,
            () => {
                ring( 0, 0, 0, 0.782, 0.83, 0.782, tire );
                ring( 0, 0, 0, 0.659, 0.54, 0.659, steel );
                cylinder( 0, 0, 0, 0.081, 0.188, 0.081, rail );
                for ( let i = 0; i < 14; i++ ) {
                    const a = ( i * Math.PI ) / 7;
                    stem(
                        [ 0, i % 2 ? -0.05 : 0.05, 0 ],
                        [ 0.31 * Math.cos( a ), 0, 0.31 * Math.sin( a ) ],
                        0.013,
                        steel,
                    );
                }
            },
            1,
            Math.PI / 2,
        );
    }
    for ( const [ a, b ] of [
        [ pedal, fork ],
        [ fork, [ -0.193, 0.761, 0 ] ],
        [ pedal, saddle ],
        [ fork, [ 0.491, 0.64, 0 ] ],
    ] )
        stem( a, b, 0.067, enamel );
    for ( const side of [ -1, 1 ] ) {
        const join = [ rear[ 0 ], rear[ 1 ], side * 0.076 ];
        stem( join, pedal, 0.042, enamel );
        stem( join, [ -0.193, 0.761, side * 0.021 ], 0.042, enamel );
        stem( [ front[ 0 ], front[ 1 ], side * 0.076 ], [ 0.491, 0.64, side * 0.034 ], 0.049, steel );
        stem( [ 0.435, 1.046, 0 ], [ 0.355, 1.088, side * 0.338 ], 0.038, rail );
        stem( [ 0.395, 1.067, side * 0.17 ], [ 0.355, 1.088, side * 0.338 ], 0.061, leather );
    }
    stem( fork, [ 0.375, 1.046, 0 ], 0.043, steel );
    stem( [ 0.375, 1.046, 0 ], [ 0.435, 1.046, 0 ], 0.049, rail );
    sphere( ...saddle, 0.33, 0.103, 0.177, leather );
    stem( [ -0.073, 0.29, -0.071 ], [ -0.073, 0.29, 0.071 ], 0.222, rail );
    stem( [ -0.073, 0.29, 0.087 ], [ 0.047, 0.17, 0.087 ], 0.046, steel );
    bevel( 0.047, 0.17, 0.136, 0.127, 0.046, 0.136, tire );
    stem( [ -0.073, 0.185, 0.052 ], [ -0.619, 0.34, 0.052 ], 0.024, rail );
    stem( [ -0.073, 0.398, 0.052 ], [ -0.619, 0.446, 0.052 ], 0.024, rail );
    stem( [ -0.218, 0.326, -0.041 ], [ -0.27, 0.005, -0.251 ], 0.035, rail );
}

function border( model, x, z, size, i ) {
    const y = size * 0.58;
    const green = [ '#658b48', '#51804a', '#94b653', '#599e59' ];
    model.shape( crown, x, y * 0.44, z, size, y, size * 0.91, foliage( green[ i % 4 ] ), i );
    for ( const side of [ -1, 1 ] ) {
        const color = [ '#ffb42f', '#ffe4c3', '#f46869', '#fffbfc' ][ ( 3 * i + side + 1 ) % 4 ];
        flower( model, x + 0.14 * side, y, z + 0.052 * side, 0.192, color, i + side );
    }
}

export function terrace( model ) {
    const { at, cylinder, ground, sphere } = model;
    at( 0, 0, 0, Math.PI / 4, () => {
        ground( 5.97, 3.22, -0.0015, Infinity );
        cylinder( 0, 0.056, 0, 5.97, 0.112, 3.22, stone( '#a18762' ) );
        cylinder( 0, 0.127, 0, 6.01, 0.061, 3.255, limestone );
        cylinder( 0, 0.146, 0, 5.64, 0.034, 2.93, pavers );
        at( 0, 0.163, 0, 0, () => {
            tree( model, 1.086, -0.549, 1.169, 'cherry' );
            bench( model, -0.849, -0.136, 0.152 );
            at( 0.927, 0, 0.556, 0.418, () => bicycle( model ), 1.072 );
            for ( let i = 0; i < 12; i++ ) {
                const angle = 0.061 - i * 0.287;
                const x = 2.437 * Math.cos( angle );
                const z = 1.023 * Math.sin( angle );
                border( model, x, z, 0.697 + 0.237 * Math.sin( 3.71 * i ) ** 2, i );
            }
            // Petals stay inside the kerb and clear of the sides of the step.
            for ( let i = 0; i < 61; i++ ) {
                const a = i * 2.4;
                const r = Math.sqrt( i / 60 );
                sphere(
                    2.405 * r * Math.cos( a ),
                    0.008,
                    1.31 * r * Math.sin( a ),
                    0.064,
                    0.016,
                    0.039,
                    i % 3 ? '#fcacc3' : '#fff8ed',
                    a,
                );
            }
        } );
    } );
}

// Hang a blue banner between the two brass rails. The enamel badge uses
// the same campus emblem as the lectern in the seminar room.
export function banner( model ) {
    const { at, badge, bevel, cylinder, ground, panel, sphere, stem } = model;
    ground( 2.164, 1.91, -0.0015, Infinity );
    cylinder( 0, 0.069, 0, 2.164, 0.138, 1.91, pavers );
    cylinder( 0, 0.162, 0, 2.201, 0.064, 1.94, limestone );
    cylinder( 0, 0.187, 0, 1.94, 0.039, 1.69, '#755644' );
    at( 0, 0.206, 0, 0.489, () => {
        for ( let i = 0; i < 9; i++ ) {
            const a = ( i * 2 * Math.PI ) / 9;
            border(
                model,
                0.724 * Math.cos( a ),
                0.636 * Math.sin( a ),
                0.536 + 0.075 * Math.sin( 4.7 * i ),
                i,
            );
        }
        at( 0, 0, 0, 0, () => lamppost( model, 0, 0, 0 ), 1.4 );
        for ( const y of [ 1.012, 2.428 ] ) {
            stem( [ -1.254, y, 0 ], [ 0, y, 0 ], 0.056, rail );
            sphere( -1.259, y, 0, 0.112, 0.114, 0.112, brass );
        }
        bevel( -0.683, 1.72, 0, 0.976, 1.414, 0.044, cloth( '#135599' ) );
        for ( const y of [ 1.121, 2.319 ] ) bevel( -0.683, y, 0.023, 0.97, 0.075, 0.014, brass );
        if ( badge ) panel( badge, -0.683, 1.727, 0.029, 0.786, 0.786 );
    } );
}
