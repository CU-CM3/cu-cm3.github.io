import { TorusGeometry } from 'three';
import { cloth, glaze, metal, wood } from './finishes.js';
import { speakerCone } from './profiles.js';

const ink = '#172b41';
const steel = metal( '#c3d3dd' );
const brass = metal( '#ffcb86' );
const rubber = '#23303d';
const band = () => new TorusGeometry( 0.48, 0.036, 12, 44, Math.PI ).rotateX( -Math.PI / 2 );
const earPad = () => new TorusGeometry( 0.38, 0.12, 14, 42 ).rotateX( Math.PI / 2 );

// Both cushions lie on the desk. The sliders reach from the ends of
// the semicircular band to the two swivel joints.
export function headphones( { at, shape, bevel, cylinder, sphere, ring, box, stem } ) {
    const enamel = glaze( '#184c60' );
    shape( band, 0, 0.108, -0.139, 1, 3, 1, cloth( ink ) );
    shape( band, 0, 0.116, -0.139, 1.067, 0.84, 1.067, enamel );
    for ( const side of [ -1, 1 ] ) {
        const edge = side * 0.48;
        bevel( edge, 0.108, -0.133, 0.079, 0.213, 0.151, enamel );
        bevel( edge, 0.108, -0.077, 0.081, 0.217, 0.019, brass );
        bevel( edge, 0.108, 0.035, 0.041, 0.119, 0.225, steel );
        cylinder( edge, 0.112, 0.142, 0.11, 0.083, 0.11, rubber, 0, Math.PI / 2 );
        cylinder( edge * 1.08, 0.112, 0.142, 0.061, 0.018, 0.061, brass, 0, Math.PI / 2 );
        stem( [ edge, 0.112, 0.142 ], [ side * 0.402, 0.138, 0.221 ], 0.061, rubber );
        at( side * 0.265, 0, 0.342, side * 0.075, () => {
            shape( earPad, 0, 0.072, 0, 0.485, 0.6, 0.594, cloth( '#1d3046' ) );
            cylinder( 0, 0.15, 0, 0.462, 0.073, 0.564, rubber );
            cylinder( 0, 0.186, 0, 0.448, 0.017, 0.55, brass );
            sphere( 0, 0.192, 0, 0.449, 0.174, 0.546, enamel );
            cylinder( 0, 0.264, 0, 0.271, 0.042, 0.271, ink );
            ring( 0, 0.284, 0, 0.263, 0.147, 0.263, steel );
            box( 0, 0.286, 0, 0.11, 0.007, 0.11, brass, Math.PI / 4 );
            box( 0, 0.29, 0, 0.08, 0.005, 0.08, ink, Math.PI / 4 );
        } );
    }
}

// The lecture room and the living room use the same two-way speaker.
export function speaker( { at, bevel, cylinder, sphere, ring, shape }, cabinet, trim ) {
    bevel( 0, 0, 0, 0.49, 0.81, 0.3, cabinet );
    bevel( 0, 0, 0.15, 0.426, 0.754, 0.044, ink );
    for ( const [ y, d ] of [
        [ -0.133, 0.344 ],
        [ 0.195, 0.196 ],
    ] ) {
        at(
            0,
            y,
            0.17,
            0,
            () => {
                cylinder( 0, 0.005, 0, d, 0.018, d, trim );
                shape( speakerCone, 0, 0.022, 0, 0.89 * d, 0.025, 0.89 * d, metal( '#50677d' ) );
                ring( 0, 0.034, 0, d * 0.91, 0.232, d * 0.91, rubber );
                sphere( 0, 0.025, 0, d * 0.402, 0.058, d * 0.402, glaze( ink ) );
            },
            1,
            Math.PI / 2,
        );
    }
}

// The record, platter, arm and stylus share one coordinate system on the
// cabinet. The arm starts at the rear pivot and ends in the outer grooves.
function turntable( { at, bevel, cylinder, ring, sphere, stem } ) {
    for ( const side of [ -1, 1 ] )
        for ( const z of [ -0.258, 0.258 ] )
            cylinder( side * 0.421, 0.012, z, 0.103, 0.024, 0.103, rubber );
    bevel( 0, 0.055, 0, 1.037, 0.067, 0.711, wood( '#8d4a33' ) );
    bevel( 0, 0.089, 0, 1.018, 0.025, 0.694, metal( '#496173' ) );
    at( -0.102, 0.1, 0, 0, () => {
        cylinder( 0, 0.012, 0, 0.629, 0.024, 0.629, steel );
        cylinder( 0, 0.03, 0, 0.608, 0.012, 0.608, glaze( '#0d2133' ) );
        for ( const d of [ 0.347, 0.458, 0.551 ] ) ring( 0, 0.036, 0, d, 0.019, d, metal( '#32435b' ) );
        cylinder( 0, 0.037, 0, 0.201, 0.003, 0.201, '#dc7453' );
        cylinder( 0, 0.049, 0, 0.024, 0.023, 0.024, brass );
    } );
    cylinder( 0.4, 0.134, -0.231, 0.113, 0.069, 0.113, rubber );
    sphere( 0.4, 0.17, -0.231, 0.083, 0.055, 0.083, brass );
    stem( [ 0.4, 0.173, -0.231 ], [ 0.277, 0.177, 0.074 ], 0.026, steel );
    stem( [ 0.277, 0.177, 0.074 ], [ 0.115, 0.165, 0.149 ], 0.026, steel );
    bevel( 0.117, 0.157, 0.149, 0.087, 0.04, 0.049, brass, 0.42 );
    for ( const x of [ 0.328, 0.442 ] ) cylinder( x, 0.121, 0.258, 0.063, 0.04, 0.063, steel );
}

export function stereo( model ) {
    for ( const side of [ -1, 1 ] ) {
        model.at(
            1.548 * side,
            0.405 * 0.63,
            0,
            -side * 0.142,
            () => speaker( model, wood( '#945a39' ), brass ),
            0.63,
        );
    }
    turntable( model );
}
