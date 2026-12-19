import { BoxGeometry, Float32BufferAttribute, PlaneGeometry } from 'three';
import { cloth, metal, wood } from './finishes.js';
import { binding, foil, miteredBoard } from './profiles.js';
import { layout } from './view.js';
import { rug } from './rugs.js';
import { doorSign } from './furniture.js';

const brass = metal( '#ffd289' );
const trim = '#fbf9ee';
const walnut = wood( '#865137' );
const oak = wood( '#bd7648' );
const cherry = wood( '#d99a61' );
const ink = '#203d60';

function volumes( { box, at, shape }, bay, row ) {
    const colors = [ '#19466f', '#a24639', '#d4a45c', '#3d7976', '#f1dfc8', '#4c7197', '#683e46' ];
    const pattern = ( 3 * bay + 7 * row ) % 5;
    const count = pattern === 2 ? 5 : 7 + ( pattern % 3 );
    const widths = Array.from( { length: count }, ( _, i ) => 1 + Math.sin( ( row + i ) * 7.1 ) * 0.29 );
    const sum = widths.reduce( ( a, b ) => a + b );
    let x = -0.669;
    for ( const [ index, weight ] of widths.entries() ) {
        const width = ( weight * ( pattern === 2 ? 0.81 : 1.326 ) ) / sum;
        const number = row + 11 * bay + index;
        const h = 0.413 + 0.067 * Math.cos( number * 11 );
        const z = 0.488 + 0.015 * Math.sin( number );
        const cover = colors[ ( number + pattern ) % colors.length ];
        const u = x + width / 2;
        const w = width - 0.009;
        shape( binding, u, h / 2, z - 0.17, w, h, 0.34, cloth( cover ) );
        box( u, h, z - 0.178, w - 0.018, 0.009, 0.287, trim );
        const rule = ( y, height, pigment ) => shape( foil, u, y, z - 0.17, w, height, 0.34, pigment );
        rule( 0.048, 0.013, brass );
        if ( number % 3 === 0 ) {
            rule( h - 0.047, 0.009, brass );
            rule( h - 0.141, 0.009, brass );
            box( u, h - 0.094, z, 0.045, 0.045, 0.007, brass, 0, Math.PI / 4 );
        } else {
            rule( h * 0.746, 0.061, number % 2 ? ink : '#efe4c9' );
            const letter = number % 2 ? trim : ink;
            for ( const y of [ -0.013, 0.012 ] )
                box( u, h * 0.746 + y, z + 0.002, w * ( y < 0 ? 0.32 : 0.494 ), 0.007, 0.005, letter );
        }
        x += width;
    }
    if ( pattern === 2 ) {
        for ( let i = 0; i < 4; i++ )
            at( 0.403, 0.053 + i * 0.105, 0.326, 0.063 * Math.cos( i * 3 ), () => {
                box( 0, 0, 0, 0.463, 0.105, 0.362, colors[ 1 + i ] );
                box( 0, 0, 0.018, 0.425, 0.069, 0.34, trim );
            } );
    }
}

// Print the same paper title and citation that appear in the guide.
function typeset( ctx, text, size, y ) {
    ctx.font = 'bold ' + size + 'px Georgia, serif';
    ctx.fillStyle = '#26415a';
    ctx.textAlign = 'center';
    let line = '';
    for ( const word of text.split( ' ' ) ) {
        if ( line && ctx.measureText( line + word ).width > 268 ) {
            ctx.fillText( line.trim(), 160, y, 268 );
            line = '';
            y += size * 1.22;
        }
        line += word + ' ';
    }
    ctx.fillText( line.trim(), 160, y, 268 );
    return y + size * 1.22;
}

// The paper rises out of the binding, then drapes over the fore edge.
// Both the printed sheet and the cut edges use the same profile.
function pageHeight( x ) {
    const t = 2 * Math.abs( x );
    return 1 - 0.37 * Math.exp( -14 * t ) - 0.21 * t * t;
}

function pages() {
    // The bindings, page edges and printed sheet meet along one curve.
    // Tint the cut edge of one solid block to show the individual signatures.
    const block = new BoxGeometry( 1, 1, 1, 64, 12 );
    const p = block.attributes.position;
    const colors = [];
    for ( let i = 0; i < p.count; i++ ) {
        const t = p.getY( i ) + 0.5;
        const seam = Math.round( 12 * t ) % 4 === 0 && t < 1;
        const tint = seam ? 0.72 : 1;
        colors.push( tint, tint ** 1.31, tint ** 1.76 );
        p.setY( i, t * pageHeight( p.getX( i ) ) - 0.5 );
    }
    block.setAttribute( 'color', new Float32BufferAttribute( colors, 3 ) );
    block.computeVertexNormals();
    return block;
}

// The ribbon slips between the signatures, folds over the cover and
// crosses the edge of the writing pad before it rests on the oak.
function bookmark() {
    const path = [
        [ 0.424, 1.14 ],
        [ 0.48, 1.14 ],
        [ 0.498, 1.134 ],
        [ 0.513, 1.106 ],
        [ 0.52, 1.073 ],
        [ 0.535, 1.049 ],
        [ 0.579, 1.032 ],
        [ 0.602, 1.013 ],
        [ 0.634, 1.006 ],
        [ 0.683, 1.006 ],
    ];
    // Bend a single strip. Offset each pair of faces along the local normal
    // so the thickness stays constant at the folds. Notch the loose end.
    const last = path.length - 1;
    const ribbon = new BoxGeometry( 1, 1, 1, 2, 1, last );
    ribbon.type = 'RibbonGeometry';
    const p = ribbon.attributes.position;
    for ( let i = 0; i < p.count; i++ ) {
        const j = Math.round( ( p.getZ( i ) + 0.5 ) * last );
        const [ z, y ] = path[ j ];
        const [ a, b ] = path[ Math.max( 0, j - 1 ) ];
        const [ c, d ] = path[ Math.min( last, j + 1 ) ];
        const t = ( p.getY( i ) * 0.012 ) / Math.hypot( c - a, d - b );
        const notch = j === last && p.getX( i ) === 0 ? 0.024 : 0;
        p.setXYZ( i, p.getX( i ) * 0.056, y + ( c - a ) * t, z - ( d - b ) * t - notch );
    }
    ribbon.computeVertexNormals();
    return ribbon;
}

function openBook( model, [ title, authors, venue ] ) {
    const { bevel, shape, panel, print, own } = model;
    const spread = print(
        640,
        448,
        ( ctx ) => {
            ctx.fillStyle = '#b58549';
            for ( const x of [ 160, 480 ] ) {
                ctx.fillRect( x - 102, 381, 89, 2 );
                ctx.fillRect( x + 13, 381, 89, 2 );
                ctx.fillRect( x - 5, 377, 10, 10 );
            }
            typeset( ctx, 'CM³', 58, 96 );
            ctx.fillStyle = '#b58549';
            ctx.fillRect( 96, 133, 128, 5 );
            typeset( ctx, title, 27, 191 );
            ctx.translate( 320, 0 );
            const end = typeset( ctx, authors, 23, 88 );
            typeset( ctx, venue, 19, end + 36 );
        },
        true,
    );
    bevel( 0, 1.063, 0.07, 1.265, 0.044, 0.874, ink );
    const base = 1.085;
    const thickness = 0.145;
    const width = 1.176;
    shape( pages, 0, base + thickness / 2, 0.07, width, thickness, 0.819, trim );
    const page = own( new PlaneGeometry( 1, 1, 64 ) );
    const p = page.attributes.position;
    const inset = 0.985;
    for ( let i = 0; i < p.count; i++ ) p.setZ( i, pageHeight( inset * p.getX( i ) ) * thickness );
    page.computeVertexNormals();
    panel( spread, 0, base + 0.002, 0.07, inset * width, 0.807, true, page );
    shape( bookmark, 0.172, 0, 0, 1, 1, 1, cloth( '#bb3933' ) );
}

function spectacles( { ring, stem, sphere } ) {
    const frame = metal( '#503126' );
    const bridge = [ 0, 0.065, -0.026 ];
    for ( const side of [ -1, 1 ] ) {
        const x = 0.144 * side;
        const y = side < 0 ? 0.031 : 0.011;
        ring( x, 0.055, 0, 0.253, 0.289, 0.202, frame );
        stem( bridge, [ side * 0.027, 0.055, -0.01 ], 0.016, brass );
        const hinge = [ side * 0.273, 0.05, -0.022 ];
        const joint = [ side * 0.272, y, -0.037 ];
        const bend = [ -side * 0.11, y, 0.022 ];
        sphere( ...hinge, 0.037, 0.027, 0.03, brass );
        stem( hinge, joint, 0.023, frame );
        stem( joint, bend, 0.017, frame );
        stem( bend, [ -side * 0.215, 0.012, 0.069 ], 0.023, frame );
    }
}

function writingDesk( { box, bevel, taper, cylinder, sphere, tabletop } ) {
    tabletop( 1 );
    tabletop( 1.041 );
    for ( const side of [ -1, 1 ] ) {
        const x = side * 1.433;
        for ( const z of [ -0.537, 0.537 ] ) {
            cylinder( x, 0.067, z, 0.141, 0.134, 0.141, brass );
            taper( x, 0.451, z, 0.177, 0.703, 0.177, walnut, 0, Math.PI );
            cylinder( x, 0.656, z, 0.214, 0.073, 0.214, cherry );
        }
    }
    box( 0, 0.804, 0, 3.036, 0.211, 1.18, walnut );
    for ( const x of [ -0.98, 0, 0.98 ] ) {
        bevel( x, 0.805, 0.594, 0.917, 0.157, 0.044, oak );
        sphere( x, 0.813, 0.64, 0.071, 0.071, 0.063, brass );
    }
    bevel( 0, 0.912, 0, 3.178, 0.055, 1.352, brass );
    bevel( 0, 0.964, 0, 3.25, 0.072, 1.43, wood( '#deaa71' ) );
    bevel( 0, 1.012, 0, 1.6, 0.024, 1.157, cloth( '#265b55' ) );
    box( 0, 1.028, 0, 1.507, 0.01, 1.071, brass );
    box( 0, 1.036, 0, 1.475, 0.01, 1.034, cloth( '#275752' ) );
}

// The two runs of shelving follow a circle. Cut every board along the
// radius at each end, including the wider bay for the journal cover.
const radius = layout.publications.side;
const shelfAngle = 0.25;
const coverAngle = 0.342;
// The wider bay is a longer chord. Use one outer radius for the shelf
// corners so the cap and lower boards meet without steps at the joint.
const chord = ( angle ) => Math.cos( angle ) / Math.cos( shelfAngle );
const span = ( angle, z ) => 2 * ( radius - z ) * Math.tan( angle ) * chord( angle );

function board( z, depth ) {
    const profile = miteredBoard( radius, z, depth );
    return ( shape, angle, y, height, finish ) => {
        const k = chord( angle );
        shape( profile, 0, y, k * z, span( angle, z ), height, depth * k, finish );
    };
}

const ceiling = board( 0.247, 0.696 );
const backing = board( 0.045, 0.17 );
// Stop each shelf at the inner face of the back panel. This also keeps
// the end grain clear of the panel's side when seen from the aisle.
const shelfBoard = board( 0.35, 0.44 );

export function readingRoom(
    model,
    room,
    sides,
    { framePrint, chair, books, lamp, plant, medallion },
) {
    const { box, bevel, at, display, cylinder, picture, panel, print, glow, shape } = model;
    cylinder( 0, -0.27, 0, 7.41, 0.34, 7.41, walnut );
    cylinder( 0, -0.16, 0, 7.5, 0.06, 7.5, brass );
    cylinder( 0, -0.07, 0, 7.59, 0.14, 7.59, cherry );
    cylinder( 0, -0.03, 0, 7.316, 0.066, 7.316, walnut );
    cylinder( 0, -0.02, 0, 7.238, 0.052, 7.238, wood( '#e8c496' ) );

    function shelf( bay ) {
        for ( const side of [ -1, 1 ] ) {
            box( side * 0.783, 1.635, 0.276, 0.095, 2.87, 0.562, oak, -side * shelfAngle );
            box( side * 0.715, 1.635, 0.555, 0.068, 2.87, 0.037, cherry );
        }
        shelfBoard( shape, shelfAngle, 0.06, 0.12, walnut );
        box( 0, 3.1, 0.566, 1.505, 0.044, 0.045, brass );
        shelfBoard( shape, shelfAngle, 3.1, 0.06, cherry );
        for ( let row = 0; row < 5; row++ ) {
            const y = 0.16 + row * 0.59;
            shelfBoard( shape, shelfAngle, y, 0.08, cherry );
            at( 0, y + 0.04, 0, 0, () => volumes( model, bay, row ) );
        }
    }

    function ladder() {
        cylinder( 0, 2.84, 0.65, 0.062, 1.515, 0.062, brass, 0, Math.PI / 2 );
        for ( const x of [ -0.345, 0.345 ] ) {
            at( x, 1.47, 0.967, Math.PI / 2, () =>
                box( 0, 0, 0, 0.095, 2.936, 0.09, walnut, 0, -0.21 ),
            );
            cylinder( x, 2.843, 0.675, 0.143, 0.103, 0.143, brass, 0, Math.PI / 2 );
            box( x, 0.061, 1.267, 0.119, 0.122, 0.128, brass );
            box( x * 2.08, 2.84, 0.606, 0.06, 0.076, 0.13, brass );
        }
        for ( let i = 0; i < 7; i++ )
            bevel( 0, 0.26 + i * 0.39, 1.222 - i * 0.083, 0.75, 0.07, 0.15, cherry );
    }

    function rack() {
        const width = span( coverAngle, 0.57 );
        const middle = span( coverAngle, 0.28 );
        const face = 0.57 * chord( coverAngle );
        shelfBoard( shape, coverAngle, 3.102, 0.056, brass );
        shelfBoard( shape, coverAngle, 0.39, 0.78, walnut );
        for ( const side of [ -1, 1 ] ) {
            box(
                side * ( middle / 2 - 0.08 ),
                1.927,
                face / 2,
                0.15,
                2.294,
                face - 0.017,
                oak,
                -side * coverAngle,
            );
            bevel( ( side * width ) / 4, 0.4, face + 0.025, width / 2 - 0.09, 0.62, 0.06, oak );
            bevel( ( side * width ) / 4, 0.4, face + 0.065, width / 2 - 0.213, 0.503, 0.022, cherry );
            box( ( side * width ) / 4, 0.51, face + 0.091, 0.31, 0.05, 0.06, brass );
        }
        framePrint( 0, 1.944, 1.588, 2.072, room.exhibits[ 2 ].file, 0.175, true );
    }

    function back( width, content ) {
        at( 0, 0, 0, Math.PI, () => {
            box( 0, 1.567, 0.014, width, 3.126, 0.053, oak );
            for ( const side of [ -1, 1 ] )
                box( ( width / 2 - 0.044 ) * side, 1.56, 0.053, 0.079, 3.111, 0.075, walnut );
            for ( const y of [ 0.117, 0.676, 3.071 ] ) box( 0, y, 0.065, width, 0.083, 0.084, walnut );
            for ( const y of [ 0.177, 0.737, 3.002 ] )
                box( 0, y, 0.06, width - 0.162, 0.024, 0.051, brass );
            bevel( 0, 0.394, 0.052, width - 0.397, 0.318, 0.025, walnut );
            bevel( 0, 0.394, 0.074, width - 0.471, 0.256, 0.02, oak );
            content();
        } );
    }

    function journal( i ) {
        // Bind each issue to the back of one shelf. Its rail sits on that
        // shelf even when another face of the case comes into view.
        const width = i ? 1.386 : 1.317;
        const height = 1.826;
        box( 0, 0.906, 0.162, 1.544, 0.086, 0.271, walnut );
        box( 0, 0.947, 0.29, 1.523, 0.064, 0.043, brass );
        box( 0, 1.862, 0.145, width, height, 0.158, trim );
        box( -width / 2, 1.862, 0.145, 0.068, height + 0.008, 0.176, i ? '#815136' : ink );
        panel( picture( room.east.files[ i ], width / height, true ), 0, 1.862, 0.226, width, height );
    }

    function paneling() {
        for ( let i = -3; i <= 3; i++ ) box( i * 0.201, 1.866, 0.048, 0.029, 2.202, 0.033, walnut );
        medallion( 0, 1.896, 0.104, 0.913 );
    }

    function bay( yaw, draw, angle = shelfAngle ) {
        // The two faces share the structural boards. A click on the joint
        // between rear panels must not open a book on the front of the case.
        at( 0, 0.006, 0, yaw, () =>
            at( 0, 0, -radius * chord( angle ), 0, () => {
                backing( shape, angle, 1.565, 3.13, walnut );
                ceiling( shape, angle, 3.185, 0.11, oak );
                draw();
            } ),
        );
    }
    for ( const [ i, angle ] of [ -2 * shelfAngle, 0, 2 * shelfAngle ].entries() ) {
        bay( Math.PI / 2 + angle, () => {
            display( 0, () => {
                shelf( i );
                if ( i === 1 ) ladder();
            } );
            if ( i === 0 ) back( 1.78, paneling );
            else display( [ 3, i - 1 ], () => back( 1.78, () => journal( i - 1 ) ) );
        } );
    }
    bay( 0.264, () => {
        display( 2, () => shelf( 3 ) );
        back( 1.78, () => {
            paneling();
            display( 'map', () => {
                box( 0, 1.108, 0.108, 1.386, 0.39, 0.081, brass );
                panel( print( 480, 128, doorSign ), 0, 1.108, 0.151, 1.314, 0.35 );
            } );
        } );
    } );
    bay(
        0.264 - shelfAngle - coverAngle,
        () => {
            display( 2, rack );
            display( 4, () =>
                back( 2.496 * chord( coverAngle ), () =>
                    framePrint( 0, 1.872, 2.032, 1.516, room.south.files[ 0 ], 0.092, true ),
                ),
            );
        },
        coverAngle,
    );
    at( 0.23, 0.006, 0.24, 0, () => rug( model, true ) );
    display( 1, () =>
        at( 0.5, 0.038, 0.41, 0, () => {
            writingDesk( model );
            books( -1.141, 1, 0 );
            lamp( 1.12, 1, -0.25 );
            at( 1.18, 1, 0.331, -0.252, () => spectacles( model ), 1.14 );
            glow( 1.092, 1.51, -0.24, 0xffd28b, 0.49, 2.2 );
            openBook( model, room.exhibits[ 1 ].board );
            chair( 0.1, 1.05, 0.18, '#377785' );
            chair( -0.27, -1.1, 3.06, '#377785' );
        } ),
    );
    plant( 2.619, -1.841, 0.72 );
    plant( -1.715, 2.766, 0.7 );
}
