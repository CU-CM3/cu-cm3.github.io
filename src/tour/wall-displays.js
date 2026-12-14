// Coordinates on each wall run left to right as seen from inside the room.
const ink = '#203d60';
const brass = '#edbd75';
const oak = '#bd8051';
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

function directory( ctx, names ) {
    ctx.fillStyle = '#153557';
    ctx.fillRect( 0, 0, 704, 564 );
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4c780';
    ctx.font = 'bold 66px Georgia, serif';
    ctx.fillText( 'Columbia University', 352, 93, 614 );
    ctx.font = 'bold 45px Georgia, serif';
    names.forEach( ( name, i ) => {
        const top = 140 + i * 135;
        ctx.fillStyle = '#a4bace';
        ctx.fillRect( 40, top, 624, 2 );
        ctx.fillStyle = '#f8fbff';
        ctx.fillText( name, 352, top + 81, 607 );
    } );
}

// Exhibit 1 on the wall opposite the room's original display. A pair such
// as [0, 2] identifies the third print in the first exhibit.
export function eastDisplay( model, room, framePrint ) {
    const { box, panel, print, picture, display, construction, sphere } = model;
    const { files, board } = room.east;
    switch ( room.id ) {
        case 'home': {
            const w = 2.2;
            const h = ( w * 352 ) / 340;
            // Keep the single print between the lights and above the globe.
            const x = 0.1;
            const y = 2.17;
            box( x, y, 0.06, w + 0.15, h + 0.15, 0.12, ink );
            box( x, y, 0.13, w + 0.09, h + 0.09, 0.05, brass );
            box( x, y, 0.16, w + 0.05, h + 0.05, 0.04, '#ffffff' );
            panel( construction(), x, y, 0.183, w, h );
            break;
        }
        case 'research':
            // The saddle in the large plot corresponds to the surface in the room.
            box( 0.86, 0.84, 0.12, 3.77, 0.06, 0.24, brass );
            display( [ 0, 0 ], () => framePrint( 0, 2.04, 1.93, 1.93, files[ 0 ] ) );
            display( [ 0, 1 ], () => framePrint( 1.96, 2.66, 1.45, 1.06, files[ 1 ] ) );
            display( [ 0, 2 ], () => framePrint( 1.96, 1.42, 1.45, 1.06, files[ 2 ] ) );
            break;
        case 'people':
            // A graduation photo for each of the four doctoral students.
            files.forEach( ( file, i ) =>
                display( [ 0, i ], () => {
                    const x = 0.1 + ( i % 2 ) * 1.46;
                    framePrint( x, i < 2 ? 2.67 : 1.42, 1.18, 1.01, file, 0.05, true );
                } ),
            );
            break;
        case 'publications':
            // Two issues stand on a wooden rail, with page edges and bindings.
            box( 0.86, 0.97, 0.25, 3.59, 0.13, 0.5, oak );
            box( 0.86, 1.05, 0.46, 3.59, 0.04, 0.06, brass );
            files.forEach( ( file, i ) =>
                display( [ 0, i ], () => {
                    const x = 0.04 + i * 1.64;
                    const w = i ? 1.47 : 1.37;
                    box( x, 2.04, 0.21, w, 2, 0.21, ivory );
                    box( x - w / 2, 2.04, 0.21, 0.08, 2.02, 0.25, i ? '#815136' : ink );
                    panel( picture( file, w / 2, true ), x, 2.04, 0.32, w, 2 );
                } ),
            );
            break;
        case 'news':
            // An award notice pinned to a cork board.
            box( 0.85, 2.05, 0.08, 3.59, 2.22, 0.15, oak );
            box( 0.85, 2.05, 0.16, 3.41, 2.04, 0.04, '#d4a36c' );
            box( 0.85, 2.05, 0.19, 3.12, 1.74, 0.02, ivory );
            panel( picture( files[ 0 ], 1.91, true ), 0.85, 2.05, 0.204, 2.96, 1.55 );
            for ( const x of [ -0.59, 2.29 ] ) {
                for ( const y of [ 1.26, 2.84 ] ) sphere( x, y, 0.24, 0.1, 0.1, 0.1, '#aa422e' );
            }
            break;
        case 'seminars':
            box( 0.85, 2.12, 0.08, 3.54, 2.04, 0.12, oak );
            panel(
                print( 800, 440, ( ctx ) => chalkboard( ctx, board ) ),
                0.85,
                2.12,
                0.15,
                3.38,
                1.9,
            );
            box( 0.85, 1.06, 0.18, 3.65, 0.08, 0.36, '#e8b47a' );
            box( 1.94, 1.13, 0.25, 0.22, 0.06, 0.06, ivory );
            box( 1.5, 1.15, 0.24, 0.35, 0.1, 0.17, ink );
            break;
        case 'contact':
            framePrint( 0.86, 2.06, 3.04, 2.14, files[ 0 ] );
            break;
    }
}

// Keep the display clear of the entrance and fit each print to its own aspect ratio.
const sizes = {
    research: [ 2.55, 1.28 ],
    people: [ 2.6, 0.93 ],
    publications: [ 2.49, 1.86 ],
    news: [ 1.86, 2.16 ],
    seminars: [ 1.9, 2.17 ],
};

export function doorDisplay( { box, print, panel, display }, room, framePrint ) {
    const x = -1.36;
    const { files, board } = room.south;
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
            display( [ 2, i ], () => framePrint( x - 0.62 + 1.24 * i, 2.04, 1.1, 1.1, file, 0.2, true ) ),
        );
        return;
    }
    if ( room.id === 'contact' ) {
        const plaque = print( 704, 564, ( ctx ) => directory( ctx, board ) );
        box( x, 2.05, 0.06, 2.49, 2.03, 0.12, ink );
        box( x, 2.05, 0.13, 2.41, 1.96, 0.06, brass );
        panel( plaque, x, 2.05, 0.165, 2.32, 1.86 );
        return;
    }
    const [ w, h ] = sizes[ room.id ];
    framePrint( x, 2.05, w, h, files[ 0 ], 0.05, true );
    box( x, 0.79, 0.135, 2.7, 0.08, 0.27, oak );
}
