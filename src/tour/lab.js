import { CatmullRomCurve3, CircleGeometry, TubeGeometry, Vector3 } from 'three';
import { contourAt, halfWidth } from './energy.js';
import { cloth, glaze, light, metal, stone, wood } from './finishes.js';
import { chalkboard, doublePendulum } from './apparatus.js';
import { membrane, surface } from './sculptures.js';
import { layout } from './view.js';
import { draftingLamp, sketchbook, workstations } from './workbench.js';

const ink = '#162f49';
const navy = glaze( '#204860' );
const silver = metal( '#c7d5da' );
const steel = metal( '#4a6275' );
const brass = metal( '#ffcc7d' );
const maple = wood( '#e8ba83' );
const edges = [ -1, 1 ];

export function labFloor( { box }, width, depth ) {
    const tiles = [ '#c7d1d2', '#d1dadd', '#cbd7dc', '#c4cfd4' ].map( stone );
    box( 0, -0.041, 0, width, 0.046, depth, '#8b9caa' );
    const columns = Math.round( width / 0.86 );
    const rows = Math.round( depth / 0.86 );
    const dx = width / columns,
        dz = depth / rows;
    for ( let i = 0; i < columns; i++ )
        for ( let j = 0; j < rows; j++ )
            box(
                ( i + 0.5 ) * dx - width / 2,
                -0.01,
                ( j + 0.5 ) * dz - depth / 2,
                dx - 0.012,
                0.02,
                dz - 0.012,
                tiles[ ( 3 * i + j * j + j ) % 4 ],
            );
}

function patchCord( start, end, sag ) {
    return () => {
        const [ x, y, z ] = start;
        const [ u, v ] = end;
        const path = [
            start,
            [ x, y, z + 0.066 ],
            [ ( x + u ) / 2, Math.min( y, v ) - sag, z + 0.123 ],
            [ u, v, z + 0.066 ],
            end,
        ];
        const curve = new CatmullRomCurve3( path.map( ( p ) => new Vector3( ...p ) ) );
        return new TubeGeometry( curve, 30, 0.0125, 7 );
    };
}

function computeRack( { box, bevel, stem, shape } ) {
    for ( const x of edges )
        for ( const z of edges ) {
            bevel( 0.47 * x, 0.044, 0.36 * z, 0.147, 0.088, 0.186, steel );
        }
    bevel( 0, 1.218, 0, 1.19, 2.28, 0.961, ink );
    // The front and back rails carry the individual compute nodes.
    for ( const side of edges ) {
        box( side * 0.562, 1.216, 0, 0.077, 2.257, 0.995, steel );
        box( side * 0.559, 1.215, 0.51, 0.053, 2.23, 0.053, silver );
        for ( let i = 0; i < 14; i++ )
            box( side * 0.603, 0.401 + i * 0.114, 0, 0.01, 0.038, 0.657, '#0c2535' );
    }
    bevel( 0, 2.39, 0, 1.223, 0.083, 1.009, steel );
    for ( let i = 0; i < 9; i++ ) bevel( 0, 2.433, -0.31 + i * 0.078, 0.72, 0.012, 0.039, ink );
    for ( let row = 0; row < 8; row++ ) {
        const y = 0.262 + row * 0.214;
        bevel( 0, y, 0.493, 1.032, 0.191, 0.077, row % 2 ? steel : metal( '#637a89' ) );
        for ( let i = 0; i < 5; i++ ) {
            const x = -0.386 + i * 0.157;
            box( x, y, 0.536, 0.136, 0.122, 0.021, ink );
            box( x - 0.034, y, 0.549, 0.027, 0.082, 0.01, silver );
            box(
                x + 0.033,
                y + 0.022,
                0.548,
                0.045,
                0.023,
                0.008,
                ( i + row ) % 7 ? '#49c6bd' : brass,
            );
        }
        for ( let i = 0; i < 2; i++ )
            bevel(
                0.393,
                y + 0.038 - i * 0.072,
                0.544,
                0.117,
                0.032,
                0.033,
                i ? '#4bbaac' : light( '#f9c465' ),
            );
    }
    for ( let row = 0; row < 2; row++ ) {
        const y = 2.01 + row * 0.21;
        box( 0, y, 0.511, 1.041, 0.156, 0.07, steel );
        for ( let j = 0; j < 9; j++ ) box( -0.428 + 0.107 * j, y, 0.55, 0.08, 0.08, 0.016, ink );
    }
    for ( const [ a, b, slack, color ] of [
        [ 0, 3, 0.113, '#52cad4' ],
        [ 4, 7, 0.07, '#edb965' ],
        [ 7, 8, 0.17, '#fa7543' ],
        [ 2, 1, 0.08, '#5d9acc' ],
    ] ) {
        const x = -0.428 + 0.107 * a,
            u = -0.428 + 0.107 * b;
        const p = [ x, 2.22, 0.589 ],
            q = [ u, 2.01, 0.589 ];
        for ( const [ x, y, z ] of [ p, q ] ) stem( [ x, y, z - 0.037 ], [ x, y, z + 0.006 ], 0.049, color );
        shape( patchCord( p, q, slack ), 0, 0, 0, 1, 1, 1, color );
    }
}

function consoleDesk( model, { keyboard } ) {
    const { at, bevel, box, cylinder } = model;
    for ( const s of edges ) {
        for ( const z of edges ) {
            box( s * 1.684, 0.46, z * 0.416, 0.085, 0.92, 0.085, steel );
            bevel( s * 1.684, 0.043, z * 0.416, 0.105, 0.086, 0.105, ink );
        }
        box( 1.28, 0.48, 0.446 * s, 0.77, 0.86, 0.05, navy );
    }
    box( 1.28, 0.481, 0, 0.79, 0.869, 0.878, navy );
    for ( let i = 0; i < 3; i++ ) {
        bevel( 1.28, 0.213 + i * 0.273, 0.475, 0.71, 0.247, 0.06, steel );
        bevel( 1.28, 0.274 + i * 0.273, 0.526, 0.32, 0.038, 0.05, silver );
    }
    box( 0, 0.89, 0, 3.49, 0.12, 0.93, steel );
    bevel( 0, 0.976, 0, 3.65, 0.092, 1.091, maple );
    model.tabletop( 1.022 );
    bevel( -0.104, 1.033, 0.076, 1.897, 0.022, 0.758, cloth( '#2f485a' ) );
    model.tabletop( 1.044 );
    at( -0.247, 1.045, 0.077, 0, () => keyboard( 0, 0 ), 0.93 );
    at( -1.59, 1.022, 0.142, -0.025, () => draftingLamp( model ), 0.56 );
    // Jog wheel and three square transport keys on a sloping console.
    at(
        1.257,
        1.112,
        0.031,
        -0.12,
        () => {
            bevel( 0, 0, 0, 0.709, 0.139, 0.525, ink );
            cylinder( -0.144, 0.107, 0, 0.269, 0.084, 0.269, silver );
            cylinder( -0.144, 0.154, 0, 0.197, 0.012, 0.197, steel );
            for ( let j = 0; j < 3; j++ )
                bevel(
                    0.171,
                    0.077,
                    -0.132 + j * 0.132,
                    0.141,
                    0.046,
                    0.102,
                    j === 0 ? '#60b4c4' : brass,
                );
        },
        1,
        0.082,
    );
}

function simulation( model, analysis, archive ) {
    const { box, bevel, panel, picture, display } = model;
    const w = 3.55,
        h = 1.988;
    const x = 0.454,
        y = 2.269;
    const screen = analysis.capacity && model.projector( w / h, analysis.capacity );
    screen?.project( archive ?? { topic: 'analysis', files: analysis.slides } );
    display( 0, () => {
        box( x, y, 0.066, w + 0.205, h + 0.205, 0.132, steel );
        bevel( x, y, 0.141, w + 0.155, h + 0.155, 0.084, ink );
        panel( screen?.slides ?? picture( analysis.slides, w / h ), x, y, 0.186, w, h );
        box( x, y - h / 2 - 0.052, 0.185, 0.579, 0.014, 0.013, silver );
        box( x + w / 2 - 0.103, y - h / 2 - 0.047, 0.185, 0.067, 0.021, 0.013, '#65d9ca' );
    } );
    return screen?.project;
}

// Etch the level curves of the sculpture into its slate base. The brass
// mounts and the sheet cast their real shadows on this disk.
function contourDial( ctx ) {
    const radius = ctx.canvas.width / 2;
    ctx.translate( radius, radius );
    ctx.fillStyle = '#203d55';
    ctx.fillRect( -radius, -radius, 2 * radius, 2 * radius );
    const pixels = radius / 1.177;
    for ( let i = -7; i <= 7; i++ ) {
        ctx.beginPath();
        for ( const sign of edges ) {
            let start = true;
            for ( let j = -100; j <= 100; j++ ) {
                const z = ( j * halfWidth ) / 100;
                const x = contourAt( z, Math.abs( i ) / 8 );
                if ( x === null || x > halfWidth ) continue;
                const u = ( i > 0 ? z : sign * x ) * pixels;
                const v = ( i > 0 ? sign * x : z ) * pixels;
                if ( start ) ctx.moveTo( u, v );
                else ctx.lineTo( u, v );
                start = false;
            }
        }
        ctx.lineWidth = i % 2 ? 2 : 3;
        ctx.strokeStyle = i ? '#538499' : '#e5bd7b';
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc( 0, 0, radius - 9, 0, 2 * Math.PI );
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#dcb479';
    ctx.stroke();
}

function landscape( model ) {
    const { at, box, cylinder, ring, own, print, panel } = model;
    const x = -0.328,
        z = 0.405;
    cylinder( x, 0.061, z, 2.575, 0.122, 2.575, steel );
    cylinder( x, 0.144, z, 2.44, 0.068, 2.44, brass );
    cylinder( x, 0.462, z, 2.282, 0.585, 2.282, navy );
    for ( let i = 0; i < 48; i++ ) {
        at( x, 0, z, ( i * Math.PI ) / 24, () => box( 0, 0.462, 1.148, 0.026, 0.544, 0.023, steel ) );
    }
    cylinder( x, 0.765, z, 2.39, 0.048, 2.39, silver );
    cylinder( x, 0.809, z, 2.443, 0.055, 2.443, ink );
    cylinder( x, 0.899, z, 2.714, 0.156, 2.714, steel );
    cylinder( x, 0.992, z, 2.774, 0.053, 2.774, brass );
    cylinder( x, 1.022, z, 2.639, 0.038, 2.639, ink );
    ring( x, 1.047, z, 2.524, 0.17, 2.524, glaze( '#428eaa' ) );
    cylinder( x, 1.048, z, 2.359, 0.02, 2.359, stone( '#29475e' ) );
    panel(
        print( 768, 768, contourDial ),
        x,
        1.059,
        z,
        2.353,
        2.353,
        true,
        own( new CircleGeometry( 0.5, 64 ) ),
    );
    for ( let i = 0; i < 48; i++ ) {
        at( x, 0, z, ( i * Math.PI ) / 24, () =>
            box( 0, 1.051, 1.243, 0.023, 0.008, i % 4 ? 0.064 : 0.106, brass ),
        );
    }
    // The center of the gridded surface is a saddle. The two brass
    // supports meet the tangent planes on either side of the saddle.
    return surface( model, x, 2.146, z, 1.002, 1.059, brass );
}

function membraneStand( model, x, z ) {
    const { cylinder, stem } = model;
    cylinder( x, 0.067, z, 1.201, 0.134, 1.201, steel );
    cylinder( x, 0.146, z, 1.081, 0.056, 1.081, brass );
    cylinder( x, 0.506, z, 0.889, 0.67, 0.889, navy );
    cylinder( x, 0.88, z, 1.182, 0.115, 1.182, steel );
    cylinder( x, 0.947, z, 1.137, 0.032, 1.137, brass );
    cylinder( x, 0.99, z, 1.055, 0.056, 1.055, ink );
    // Mount the back half so even the central cut clears the post.
    stem( [ x, 1.01, z + 0.09 ], [ x, 1.4, z + 0.09 ], 0.068, brass );
    return membrane( model, x, 1.458, z, 1.168 );
}

// All three prints have a square image area. Swap the selected plot
// into the large frame without stretching it or uploading a new texture.
function transitionPlots( { box, display, panel, picture }, { pictureFrame }, files ) {
    box( -1.562, 0.785, 0.12, 4.581, 0.06, 0.24, brass );
    function plot( index, x, y, w, h ) {
        // The print, mat and outer frame share one picking target.
        const target = [ 3, index ];
        const face = display( target, () => {
            const z = pictureFrame( x, y, w, h );
            return panel( picture( files[ index ], 1, true ), x, y, z, h * 0.93, h * 0.93 );
        } );
        return { face, target, material: face.material };
    }
    const frames = [
        plot( 0, -2.554, 2.132, 2.42, 2.42 ),
        plot( 1, -0.311, 2.782, 1.717, 1.126 ),
        plot( 2, -0.311, 1.482, 1.717, 1.126 ),
    ];
    return ( selected ) => {
        if ( frames[ 0 ].target[ 1 ] === selected ) return;
        frames.forEach( ( { face, target }, slot ) => {
            const index = slot === 0 ? selected : slot === selected ? 0 : slot;
            target[ 1 ] = index;
            face.material = frames[ index ].material;
        } );
    };
}

export function researchLab( model, room, { west, north, east }, pieces ) {
    const { at, display, glow } = model;
    const { framePrint, windowPane, table, books, plant } = pieces;
    const { side, end } = layout.research;
    let project;
    west( () => {
        project = simulation( model, room.exhibits[ 0 ], room.archive );
        windowPane( 3.537, 1.841 );
        display( 1, () =>
            framePrint( -2.365, 2.982, 1.114, 0.811, room.exhibits[ 1 ].file, 0.05, true ),
        );
    } );

    // A clear sight line along the bench keeps both weights off the plotted path.
    const benchZ = -end + 0.78;
    let plot;
    north( () => {
        windowPane( -3.292, 2.724, -0.439 );
        display( 2, () => {
            plot = chalkboard( model, 2.435 );
            framePrint( 4.643, 2.285, 1.261, 1.745, room.exhibits[ 2 ].file, 0.05, true );
        } );
    } );
    glow( -3.292, 2.571, -end + 0.716, 0xc1e8ff, 3.27, 4.65 );
    display( 0, () => {
        at( -side + 0.615, 0, 2.365, Math.PI / 2, () => computeRack( model ) );
        at( -side + 0.642, 0, -0.454, Math.PI / 2, () => consoleDesk( model, pieces ) );
    } );
    const section = display( 1, () => landscape( model ) );
    at( 2.405, 0, benchZ, 0, () => {
        table( 5.366, 0.947, 1.124 );
        model.tabletop( 1.027 );
        at( 1.887, 1.027, -0.103, -0.204, () => books( 0, 0, 0 ), 0.862 );
        display( 1, () => at( 0.119, 1.027, 0.071, -0.111, () => sketchbook( model ), 0.944 ) );
    } );
    const pendulum = display( 2, () => doublePendulum( model, 0.586, benchZ + 0.122, 1.027, plot ) );
    const cut = display( 4, () => membraneStand( model, 1.566, end - 1.757 ) );
    let showPlot;
    east( () => {
        showPlot = display( 3, () => transitionPlots( model, pieces, room.east.files ) );
    } );
    at( 5.596, 0, -4.241, 0.254, () => plant( 0, 0, 1.041, true ), 0.856 );
    workstations( model, pieces, room );
    return { ...pendulum, section, cut, showPlot, project };
}
