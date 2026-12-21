import { CylinderGeometry } from 'three';
import { cloth, glaze, light, metal, wood } from './finishes.js';
import { person, student } from './figures.js';
import { swivelChair } from './office-furniture.js';
import { layout, officeUnit } from './view.js';
import { pedestal, reflector } from './profiles.js';
import { elevationAt, halfWidth } from './energy.js';

const ink = '#263e59';
const brass = metal( '#ffc378' );

export function draftingLamp( { shape, cylinder, sphere, stem, ring, at, spotlight } ) {
    const enamel = glaze( '#265665' );
    const steel = metal( '#45566c' );
    shape( pedestal, 0, 0.065, 0, 0.489, 0.13, 0.489, enamel );
    ring( 0, 0.041, 0, 0.493, 0.284, 0.493, brass );
    cylinder( 0, 0.161, 0, 0.101, 0.128, 0.101, brass );
    const pivots = [
        [ 0.216, 0 ],
        [ 0.884, -0.241 ],
        [ 1.352, 0.401 ],
    ];
    for ( const [ y, z ] of pivots ) {
        cylinder( 0, y, z, 0.112, 0.174, 0.112, steel, 0, Math.PI / 2 );
        cylinder( 0, y, z, 0.065, 0.199, 0.065, brass, 0, Math.PI / 2 );
    }
    for ( const x of [ -0.061, 0.061 ] ) {
        for ( let i = 1; i < pivots.length; i++ )
            stem( [ x, ...pivots[ i - 1 ] ], [ x, ...pivots[ i ] ], 0.036, enamel );
    }
    // The shade and the light pivot together about the last hinge.
    at(
        0,
        ...pivots[ 2 ],
        0,
        () => {
            cylinder( 0, -0.068, 0, 0.07, 0.144, 0.07, brass );
            shape( reflector, 0, -0.278, 0, 0.462, 0.368, 0.462, enamel );
            ring( 0, -0.451, 0, 0.471, 0.298, 0.471, brass );
            cylinder( 0, -0.39, 0, 0.381, 0.014, 0.381, light( '#ffedb5' ) );
            sphere( 0, -0.398, 0, 0.22, 0.171, 0.22, light( '#fff2d2' ) );
            spotlight( 0, -0.508, 0 );
        },
        1,
        -0.518,
    );
}

// Draw the same surface as the brass-mounted model next to the notebook.
function graph( ctx ) {
    ctx.fillStyle = '#fff9e8';
    ctx.fillRect( 0, 0, 512, 384 );
    ctx.fillStyle = '#c8d7df';
    for ( let i = 0; i < 512; i += 16 ) {
        ctx.fillRect( 0, i, 512, 1 );
        ctx.fillRect( i, 0, 1, 384 );
    }
    ctx.beginPath();
    for ( const direction of [ -1, 1 ] ) {
        for ( let i = 0; i <= 16; i++ ) {
            const u = ( ( i - 8 ) * halfWidth ) / 8;
            for ( let j = 0; j <= 64; j++ ) {
                const v = ( ( j - 32 ) * halfWidth ) / 32;
                const h = direction > 0 ? elevationAt( u, v ) : elevationAt( v, u );
                const x = 262 + direction * 92 * ( u - v );
                const y = 192 + 56 * ( u + v ) - 88 * h;
                if ( j === 0 ) ctx.moveTo( x, y );
                else ctx.lineTo( x, y );
            }
        }
    }
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = '#28648a';
    ctx.stroke();
    ctx.fillStyle = ink;
    for ( let i = -4; i <= 4; i++ ) {
        ctx.beginPath();
        ctx.arc( 23, 192 + 39.66 * i, 5.8, 0, 2 * Math.PI );
        ctx.fill();
    }
}

const barrel = () => new CylinderGeometry( 0.5, 0.5, 1, 6 );
const point = () => new CylinderGeometry( 0.115, 0.5, 1, 12 );
const lead = () => new CylinderGeometry( 0, 0.5, 1, 12 );

export function sketchbook( { box, bevel, panel, print, shape, ring, cylinder, at } ) {
    bevel( 0, 0.022, 0, 0.849, 0.044, 0.651, cloth( ink ) );
    box( 0.006, 0.067, 0, 0.81, 0.051, 0.612, '#f6dfb6' );
    panel( print( 512, 384, graph ), 0.006, 0.094, 0, 0.811, 0.61, true );
    // The brass loops pass through the holes in the printed page.
    at(
        -0.396,
        0.064,
        0,
        0,
        () => {
            for ( let i = -4; i <= 4; i++ ) ring( 0, 0.063 * i, 0, 0.101, 0.126, 0.1, brass );
        },
        1,
        Math.PI / 2,
    );
    at( 0.156, 0.114, 0.19, 0.124, () => {
        const turn = Math.PI / 2;
        shape( barrel, 0, 0, 0, 0.044, 0.378, 0.044, '#efa131', 0, turn );
        shape( point, -0.219, 0, 0, 0.039, 0.061, 0.039, '#f7d59d', 0, turn );
        shape( lead, -0.258, 0, 0, 0.01, 0.018, 0.01, ink, 0, turn );
        cylinder( 0.189, 0, 0, 0.041, 0.043, 0.041, brass, 0, turn );
        for ( const x of [ 0.174, 0.204 ] )
            cylinder( x, 0, 0, 0.042, 0.005, 0.042, metal( '#b18147' ), 0, turn );
        cylinder( 0.223, 0, 0, 0.037, 0.027, 0.037, '#ce7264', 0, turn );
    } );
}

// The long bench has two seats on opposite sides. Keep the cable ports,
// screens and keyboard in the same local frame as the person using them.
export function workstations( model, pieces, room ) {
    const { at, bevel, box, cylinder, display, panel, picture, tabletop } = model;
    const { keyboard, monitor, mug, books, plant } = pieces;
    const { end, side } = layout.research;
    const steel = metal( '#415868' );
    const maple = wood( '#e8ba83' );
    const top = 0.94;
    function bench( width ) {
        bevel( 0, top - 0.044, 0, width, 0.088, 1.36, maple );
        box( 0, 0.827, 0, width - 0.34, 0.14, 0.171, steel );
        for ( const sign of [ -1, 1 ] ) {
            const x = sign * ( width / 2 - 0.156 );
            for ( const z of [ -0.51, 0.51 ] ) {
                box( x, 0.459, z, 0.105, 0.874, 0.105, steel );
                bevel( x, 0.023, z, 0.127, 0.046, 0.127, ink );
            }
            box( x, 0.811, 0, 0.109, 0.146, 1.15, steel );
        }
        tabletop( top );
    }
    function screen( index, file, x, angle, scale ) {
        at(
            x,
            top,
            -0.242,
            angle,
            () =>
                display( index, () => {
                    const width = 1.74;
                    monitor(
                        width,
                        1,
                        () => panel( picture( file, width, true, true ), 0, 0, 0, width, 1 ),
                        0.384,
                    );
                } ),
            scale,
        );
    }
    function seat( index, color ) {
        // Lower the gas lift so the seat meets the thighs at 0.58.
        at( 0, 0, 1.092, Math.PI, () => swivelChair( model, '#356073' ), [
            officeUnit,
            0.58 / 50.75,
            officeUnit,
        ] );
        at( 0, 0, 1.092, 0, () => student( model, 0, 'typing', index, color ) );
        bevel( 0.109, top + 0.006, 0.42, 1.384, 0.012, 0.478, cloth( '#25415a' ) );
        tabletop( top + 0.012 );
        at( 0, top + 0.012, 0.433, 0, () => keyboard( 0, 0 ), 0.702 );
    }
    // Paired simulations at the window, with a notebook to the right.
    at( -3.092, 0, -end + 0.946, 0, () => {
        bench( 3.746 );
        at( -0.206, 0, 0, 0, () => {
            const { slides } = room.exhibits[ 0 ];
            const paths = slides.length - 2;
            screen( [ 0, 0 ], slides[ 0 ], -0.691, 0.168, 0.692 );
            screen( [ 0, paths ], slides[ paths ], 0.691, -0.168, 0.692 );
            seat( 5, '#3b7883' );
        } );
        at( 1.279, top, 0.298, -0.137, () => sketchbook( model ), 0.835 );
        at( -1.404, top, 0.264, 0.46, () => mug( 0, 0, 0 ), 0.73 );
    } );
    // A shared island keeps the central model visible between the monitors.
    at( 3.96, 0, 1.796, Math.PI / 2, () => {
        bench( 4.337 );
        at( -1.076, 0, 0, 0, () => {
            screen( [ 3, 1 ], room.east.files[ 1 ], 0, 0, 0.846 );
            seat( 1, '#b6503d' );
            at( -0.842, top, 0.337, 0.061, () => mug( 0, 0, 0, '#a75235' ), 0.642 );
        } );
        at( 1.076, 0, 0, Math.PI, () => {
            screen( [ 3, 2 ], room.east.files[ 2 ], 0, 0, 0.846 );
            seat( 2, '#49649b' );
            at( -0.817, top, 0.321, -0.084, () => books( 0, 0, 0 ), 0.584 );
        } );
    } );
    // The simulation console has a chair pulled back from the controls.
    at( -side + 1.772, 0, -0.14, -1.937, () => swivelChair( model, '#355865' ), officeUnit );

    // Low storage along the south wall leaves room to approach the model.
    at( -4.114, 0, end - 0.519, Math.PI, () => {
        box( 0, 0.07, 0, 2.965, 0.14, 0.651, ink );
        box( 0, 0.545, 0, 3.102, 0.825, 0.727, steel );
        bevel( 0, 0.978, 0, 3.159, 0.088, 0.78, maple );
        tabletop( 1.022 );
        for ( const x of [ -1.014, 0, 1.014 ] ) {
            bevel( x, 0.539, 0.37, 0.993, 0.753, 0.054, wood( '#bf885a' ) );
            box( x, 0.813, 0.417, 0.292, 0.034, 0.052, brass );
        }
        at( -1.031, 1.022, 0, 0.327, () => books( 0, 0, 0 ), 0.911 );
        at( -0.425, 1.022, 0, -0.133, () => books( 0, 0, 0 ), 0.783 );
        at( 1.095, 1.022, 0, 0, () => plant( 0, 0 ), 0.505 );
        // Tubes for rolled prints sit on the same surface as the journals.
        for ( const [ x, z, h ] of [
            [ 0.17, 0.14, 0.54 ],
            [ 0.36, -0.115, 0.734 ],
        ] ) {
            cylinder( x, 1.022 + h / 2, z, 0.176, h, 0.176, cloth( '#c6935c' ) );
            cylinder( x, 1.013 + h, z, 0.186, 0.035, 0.186, ink );
        }
    } );
    at( -3.066, 0, 2.538, 2.151, () => person( model, 0, 0, 0, 3 ), 1.718 );
}
