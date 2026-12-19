import { metal, wood } from './finishes.js';

// Coordinates on each wall run left to right as seen from inside the room.
const ink = '#203d60';
const brass = metal( '#ffcc81' );
const oak = wood( '#bd8051' );
const ivory = '#fff8e9';

function chalkboard( ctx, { speaker, title, date } ) {
    ctx.fillStyle = '#133f3a';
    ctx.fillRect( 0, 0, 800, 440 );
    ctx.fillStyle = '#f3d597';
    ctx.font = 'bold 36px Georgia, serif';
    ctx.fillText( 'CM³   /   Seminar archive', 46, 65 );
    ctx.fillRect( 46, 87, 708, 2 );
    ctx.fillStyle = '#fffdf6';
    ctx.font = 'bold 75px Georgia, serif';
    ctx.fillText( speaker, 42, 181, 706 );
    ctx.font = '44px Georgia, serif';
    let line = '';
    let y = 251;
    for ( const word of title.split( ' ' ) ) {
        if ( ctx.measureText( line + word ).width > 706 ) {
            ctx.fillText( line, 46, y );
            line = '';
            y += 53;
        }
        line += word + ' ';
    }
    ctx.fillText( line, 46, y );
    ctx.fillStyle = '#aadcd4';
    ctx.font = 'bold 36px Georgia, serif';
    ctx.fillText( date, 46, 389 );
}

// Each exhibit keeps its number through a full turn. The second number
// in a pair identifies a particular print within the exhibit.
export function eastDisplay( model, room, framePrint ) {
    const { box, panel, print, display, construction } = model;
    const { files, board } = room.east;
    switch ( room.id ) {
        case 'home':
            // Keep the artwork at the aspect ratio of each frame in the sheet.
            panel( construction(), 0, 2.31, 0.004, 2.2, ( 2.2 * 352 ) / 340 );
            break;
        case 'research':
            // The saddle in the large plot corresponds to the surface in the room.
            box( -1.562, 0.785, 0.12, 4.581, 0.06, 0.24, brass );
            display( [ 3, 0 ], () => framePrint( -2.554, 2.132, 2.42, 2.42, files[ 0 ] ) );
            display( [ 3, 1 ], () => framePrint( -0.311, 2.782, 1.717, 1.126, files[ 1 ] ) );
            display( [ 3, 2 ], () => framePrint( -0.311, 1.482, 1.717, 1.126, files[ 2 ] ) );
            break;
        case 'seminars':
            box( 0.36, 2.22, 0.08, 4.18, 2.36, 0.12, oak );
            panel(
                print( 800, 440, ( ctx ) => chalkboard( ctx, board ) ),
                0.36,
                2.22,
                0.142,
                4.02,
                2.21,
            );
            box( 0.36, 1, 0.18, 4.26, 0.08, 0.36, wood( '#e8b47a' ) );
            box( 1.94, 1.07, 0.25, 0.22, 0.06, 0.06, ivory );
            box( 1.5, 1.09, 0.24, 0.35, 0.1, 0.17, ink );
            break;
    }
}

// The group photograph on the projection screen is from the 1 p.m. seminar.
export function seminarClock( { at, cylinder, box, sphere } ) {
    at( 2.98, 2.28, 0, 0, () => {
        at(
            0,
            0,
            0,
            0,
            () => {
                cylinder( 0, 0.062, 0, 1.214, 0.124, 1.214, ink );
                cylinder( 0, 0.129, 0, 1.15, 0.037, 1.15, brass );
                cylinder( 0, 0.146, 0, 1.073, 0.024, 1.073, ivory );
                cylinder( 0, 0.18, 0, 0.058, 0.063, 0.058, brass );
            },
            1,
            Math.PI / 2,
        );
        for ( let i = 0; i < 60; i++ ) {
            const a = ( Math.PI * i ) / 30;
            const hour = i % 5 === 0;
            const r = hour ? 0.457 : 0.486;
            box(
                Math.sin( a ) * r,
                Math.cos( a ) * r,
                0.162,
                hour ? 0.034 : 0.012,
                hour ? 0.096 : 0.034,
                0.014,
                ink,
                0,
                -a,
            );
        }
        box( 0.076, 0.132, 0.177, 0.052, 0.321, 0.023, ink, 0, -Math.PI / 6 );
        box( 0, 0.188, 0.197, 0.029, 0.441, 0.017, ink );
        sphere( 0, 0, 0.208, 0.125, 0.125, 0.087, brass );
    } );
}

// Keep the display clear of the entrance and fit each print to its own aspect ratio.
const sizes = {
    research: [ 3.28, 1.64 ],
    seminars: [ 1.92, 2.18 ],
};

export function doorDisplay( { box, print, panel, display }, room, framePrint ) {
    const x = room.id === 'seminars' ? -2.98 : room.id === 'research' ? -1.987 : -1.36;
    const { files } = room.south;
    if ( room.id === 'home' ) {
        // Keep the early and late results at the same scale for comparison.
        box( x, 2.04, 0.07, 2.65, 2.06, 0.14, ink );
        const caption = print( 660, 484, ( ctx ) => {
            ctx.fillStyle = '#153557';
            ctx.fillRect( 0, 0, 660, 484 );
            ctx.textAlign = 'center';
            ctx.fillStyle = '#f4c780';
            ctx.font = 'bold 54px Georgia, serif';
            ctx.fillText( 'Material coarsening', 330, 64, 600 );
            ctx.fillStyle = ivory;
            ctx.font = 'bold 40px Georgia, serif';
            ctx.fillText( 'Early stage', 171, 452 );
            ctx.fillText( 'Later stage', 489, 452 );
        } );
        panel( caption, x, 2.04, 0.141, 2.57, 1.96 );
        files.forEach( ( file, i ) =>
            display( [ 4, i ], () =>
                framePrint( x - 0.62 + 1.24 * i, 2.04, 1.1, 1.1, file, 0.19, true ),
            ),
        );
        return;
    }
    const [ w, h ] = sizes[ room.id ];
    const y = room.id === 'seminars' ? 2.19 : 2.248;
    framePrint( x, y, w, h, files[ 0 ], 0.05, true );
    box( x, y - h / 2 - 0.119, 0.135, w + 0.18, 0.08, 0.27, oak );
}
