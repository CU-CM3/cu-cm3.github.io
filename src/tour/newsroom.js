import { cloth, metal, stone, wood } from './finishes.js';
import { doorSign } from './furniture.js';
import { headphones } from './stereo.js';
import { gyroidDisplay } from './gyroid-model.js';
import { newsScreen } from './news-screen.js';
import { furnishOffice } from './office-furniture.js';
import office from './office-plan.json' with { type: 'json' };
import { roundedBox } from './profiles.js';
import { layout, newsHinge, officeUnit as cm } from './view.js';

const rim = () => roundedBox( 1, 1, 1, 5, 0.067 );
const ink = '#213b57';
const steel = metal( '#698697' );
const silver = metal( '#c2d1d9' );
const brass = metal( '#ffca7d' );

function stitching( ctx ) {
    ctx.strokeStyle = '#a6c1ca';
    ctx.lineWidth = 2;
    ctx.setLineDash( [ 7, 5 ] );
    ctx.beginPath();
    if ( ctx.roundRect ) ctx.roundRect( 17, 17, 734, 478, 73 );
    else ctx.rect( 44, 44, 680, 424 );
    ctx.stroke();
}

// Keep the date and headline legible on the small screens. The guide
// provides the full title if a future headline needs more than three lines.
function headline( ctx, { date, title }, width = 640 ) {
    ctx.fillStyle = '#2c6586';
    ctx.font = width > 640 ? 'bold 47px Arial, sans-serif' : 'bold 42px Arial, sans-serif';
    ctx.fillText( date, 0, 41, width );
    ctx.fillStyle = '#152f4e';
    ctx.font = width > 640 ? 'bold 61px Georgia, serif' : 'bold 51px Georgia, serif';
    const lines = [ '' ];
    for ( const word of title.split( ' ' ) ) {
        const line = ( lines.at( -1 ) + ' ' + word ).trim();
        if ( ctx.measureText( line ).width <= width ) lines[ lines.length - 1 ] = line;
        else lines.push( word );
    }
    lines.slice( 0, 3 ).forEach( ( line, index ) => {
        const suffix = index === 2 && lines.length > 3 ? '…' : '';
        ctx.fillText( line + suffix, 0, 111 + index * 59, width );
    } );
}

// The glass, window borders and photographs share one display surface.
// A card is a separate picking target, with no raised shadow inside the screen.
function windowFrame( ctx, width, height, item, color ) {
    const bar = 62;
    ctx.fillStyle = '#f9fcff';
    ctx.fillRect( 0, 0, width, height );
    ctx.fillStyle = color;
    ctx.fillRect( 0, 0, width, bar );
    ctx.fillStyle = '#ffffff';
    ctx.fillRect( width * 0.35, bar * 0.465, width * 0.3, bar * 0.07 );
    for ( let i = 0; i < 3; i++ ) {
        ctx.fillStyle = [ '#ffaea1', '#ffda7d', '#9de1bc' ][ i ];
        ctx.beginPath();
        ctx.arc( width * ( 0.053 + i * 0.057 ), bar / 2, width * 0.016, 0, Math.PI * 2 );
        ctx.fill();
    }
    ctx.translate( 32, height - 254 );
    headline( ctx, item, width - 64 );
}

// A small paper flap hangs from the adhesive strip. The rest of the
// monitor back stays bare, including the vents and the cable to the desk.
function sticky( { at, box }, x, y, z, tilt, color ) {
    at(
        x,
        y,
        z,
        0,
        () => {
            box( 0, -0.123, 0, 0.247, 0.246, 0.008, color );
            box( 0, -0.024, 0.005, 0.244, 0.047, 0.004, '#efb45c' );
            for ( const [ n, w ] of [ 0.131, 0.171, 0.101 ].entries() )
                box( -0.091 + w / 2, -0.093 - n * 0.041, 0.005, w, 0.008, 0.003, ink );
        },
        1,
        -0.119,
        tilt,
    );
}

function article( model, item, color, width, height ) {
    const { panel, print, picture } = model;
    const w = width > height ? 960 : 704;
    const h = Math.round( ( w * height ) / width );
    const scale = width / w;
    const face = print( w, h, ( ctx ) => windowFrame( ctx, w, h, item, color ), false, true );
    panel( face, 0, 0, 0, width, height );
    const photoHeight = h - 350;
    const photoWidth = w - 64;
    panel(
        picture( item.file, photoWidth / photoHeight, true, true ),
        0,
        height / 2 - ( 77 + photoHeight / 2 ) * scale,
        0.003,
        photoWidth * scale,
        photoHeight * scale,
    );
}

// Keep the photo monitor when the next story has just one picture.
// In that case it shows the whole picture below the date.
function contactSheet( model, item, index, width, height ) {
    const { display, panel, print, picture } = model;
    const files = item.photos?.length > 1 ? item.photos.slice( 1, 5 ) : [ item.file ];
    const header = print(
        640,
        124,
        ( ctx ) => {
            ctx.fillStyle = '#19466b';
            ctx.fillRect( 0, 0, 640, 124 );
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 58px Georgia, serif';
            ctx.fillText( item.date, 41, 84, 426 );
            ctx.fillStyle = '#ffbf63';
            ctx.fillRect( 513, 49, 82, 9 );
            ctx.fillRect( 513, 74, 82, 9 );
        },
        false,
        true,
    );
    const head = ( width * 124 ) / 640;
    panel( header, 0, ( height - head ) / 2, 0, width, head );
    const columns = files.length > 2 ? 2 : 1;
    const rows = Math.ceil( files.length / columns );
    const w = width / columns,
        h = ( height - head ) / rows;
    files.forEach( ( file, i ) =>
        display( [ index, i + 1 ], () =>
            panel(
                picture( file, w / h, files.length === 1, true ),
                -width / 2 + ( ( i % columns ) + 0.5 ) * w,
                height / 2 - head - ( Math.floor( i / columns ) + 0.5 ) * h,
                0.003,
                w - 0.029,
                h - 0.029,
            ),
        ),
    );
}

// Use the standing desk and the long return at the office entrance.
// Preserve their shared corner, one-centimeter gap and two work heights.
function editingDesks( model, room, pieces ) {
    const { at, shape, display, print, panel, tabletop } = model;
    const { monitor, keyboard, mug, books } = pieces;
    const item = ( id ) => office.items.find( ( entry ) => entry.id === id );
    const standing = item( 'lift-1' );
    const long = item( 'desk-1' );
    let project;
    at(
        0,
        0,
        0,
        -Math.PI / 2,
        () => {
            furnishOffice( model, standing );
            furnishOffice( model, long );
            at( 0, 0.022 / cm, 0, 0, () => furnishOffice( model, item( 'swivel-1' ) ) );
        },
        cm,
    );

    function screen( index, x, angle, w, h, color, note ) {
        const size = 0.66;
        const width = w / size,
            height = h / size;
        const item = room.exhibits[ index ];
        // The header and bezel of the photo grid belong to this monitor too.
        const sheet = !color;
        at(
            x,
            0,
            -0.178,
            angle,
            () =>
                display( sheet ? [ index, 1 ] : index, () => {
                    monitor(
                        width,
                        height,
                        () => {
                            if ( index === 0 )
                                project = newsScreen(
                                    model,
                                    width,
                                    height,
                                    room.archive ?? item.board,
                                );
                            else if ( sheet ) contactSheet( model, item, index, width, height );
                            else article( model, item, color, width, height );
                        },
                        0.381,
                    );
                    if ( note )
                        at( 0, height / 2 + 0.38, 0, Math.PI, () =>
                            sticky( model, width * 0.37, height * 0.282, 0.102, -0.091, note ),
                        );
                } ),
            size,
        );
    }
    function controls( x ) {
        shape( rim, x + 0.097, 0.008, 0.27, 1.329, 0.016, 0.398, cloth( '#2c4a5e' ) );
        panel( print( 768, 512, stitching, true ), x + 0.097, 0.017, 0.27, 1.31, 0.39, true );
        tabletop( 0.016 );
        at( x, 0.018, 0.27, 0, () => keyboard( 0, 0 ), 0.664 );
    }

    at( -standing.z * cm, standing.h * cm, standing.x * cm, Math.PI / 2, () => {
        screen( 0, -0.586, 0.087, 0.986, 1.244, '#35699f', '#ffe489' );
        screen( 1, 0.587, -0.087, 0.985, 1.042, null );
        controls( -0.12 );
        at( -0.992, 0, 0.273, 0, () => mug( 0, 0, 0 ), 0.69 );
    } );
    at( -long.z * cm, long.h * cm, long.x * cm, 0, () => {
        screen( 1, -0.674, 0.109, 1.579, 1.285, '#247d85', '#ffd5a0' );
        screen( 2, 0.933, -0.092, 1.163, 1.281, '#b76045' );
        controls( -0.426 );
        at( 0.883, 0, 0.244, -0.121, () => headphones( model ), 0.296 );
        at( 1.366, 0, 0.24, 0, () => books( 0, 0, 0 ), 0.633 );
    } );
    return project;
}

// Paper and magnets sit on the enamel faces. Each photo keeps its own
// picking target, even on the hinged side of the board.
function paper( model, item, index, x, y, w, h, tilt, photo = 0, caption = true ) {
    const { at, box, cylinder, panel, picture, print, display } = model;
    const files = item.files ?? item.photos;
    // The camera uses the requested slot to identify the panel. If the
    // story has fewer photos, this print and the guide both show the first.
    const file = files?.[ photo ] ?? files?.[ 0 ] ?? item.file;
    display( [ index, photo ], () =>
        at(
            x,
            y,
            0.007,
            0,
            () => {
                const width = w - 0.105;
                const label = caption ? ( 244 * width ) / 640 : 0;
                const height = h - 0.146 - label;
                box( 0, 0, 0, w, h, 0.014, '#fff6df' );
                panel(
                    picture( file, width / height, true ),
                    0,
                    label / 2 - 0.016,
                    0.009,
                    width,
                    height,
                );
                if ( caption ) {
                    panel(
                        print( 640, 244, ( ctx ) => headline( ctx, item ), true ),
                        0,
                        ( label - h ) / 2 + 0.04,
                        0.01,
                        width,
                        label,
                    );
                }
                for ( const side of [ -1, 1 ] )
                    at(
                        side * w * 0.358,
                        h / 2 - 0.037,
                        0.025,
                        0,
                        () => {
                            cylinder( 0, 0, 0, 0.085, 0.036, 0.085, steel );
                            cylinder(
                                0,
                                0.025,
                                0,
                                0.086,
                                0.024,
                                0.086,
                                side > 0 ? '#ce6343' : '#276398',
                            );
                        },
                        1,
                        Math.PI / 2,
                    );
            },
            1,
            0,
            tilt,
        ),
    );
}

function whiteboard( model, room ) {
    const { at, box, bevel, cylinder, panel, print } = model;
    const pivot = newsHinge.y;
    const height = 2.175;
    const bottom = pivot - height / 2;
    const top = pivot + height / 2;
    function post( x ) {
        bevel( x, ( top + 0.24 ) / 2, 0, 0.105, top - 0.24, 0.114, silver );
        bevel( x, top, 0, 0.112, 0.045, 0.122, steel );
        bevel( x, 0.231, 0, 0.112, 0.086, 0.844, steel );
        for ( const z of [ -0.335, 0.335 ] ) {
            cylinder( x, 0.17, z, 0.055, 0.074, 0.055, silver );
            cylinder( x, 0.079, z, 0.158, 0.082, 0.158, ink, 0, Math.PI / 2 );
            cylinder( x, 0.079, z, 0.089, 0.091, 0.089, silver, 0, Math.PI / 2 );
        }
    }
    function leaf( span, front, back ) {
        const w = Math.abs( span ) - 0.112;
        post( span );
        at( span / 2, pivot, 0, 0, () => {
            box( 0, 0, 0, w, height, 0.072, '#fafdff' );
            for ( const side of [ -1, 1 ] ) {
                bevel( 0, ( side * height ) / 2, 0, w + 0.014, 0.061, 0.102, silver );
                at( 0, 0, side * 0.036, side === 1 ? 0 : Math.PI, side === 1 ? front : back );
            }
        } );
        bevel( span / 2, bottom - 0.052, 0, 0.82 * w, 0.054, 0.305, steel );
        for ( const side of [ -1, 1 ] ) {
            const x = span / 2 + side * 0.183;
            cylinder( x, bottom + 0.004, 0.087, 0.058, 0.307, 0.058, '#faf4ea', 0, Math.PI / 2 );
            cylinder(
                x + 0.149,
                bottom + 0.004,
                0.087,
                0.061,
                0.084,
                0.061,
                side === 1 ? '#bd5445' : '#1c59a5',
                0,
                Math.PI / 2,
            );
        }
    }
    const [ , second, third ] = room.exhibits;
    // The two leaves meet at one post. Their four faces stay in place
    // throughout a turn, including when the editor's desk is in front.
    at( newsHinge.x, 0, newsHinge.z, 0, () => {
        at( 0, 0, 0, newsHinge.yaw, () => {
            post( 0 );
            leaf(
                newsHinge.span,
                () => {
                    const title = print(
                        640,
                        117,
                        ( ctx ) => {
                            ctx.fillStyle = '#165286';
                            ctx.font = 'italic bold 84px Georgia, serif';
                            ctx.fillText( 'CM³ News', 38, 81 );
                            ctx.strokeStyle = '#30877f';
                            ctx.lineWidth = 6;
                            ctx.beginPath();
                            ctx.moveTo( 22, 107 );
                            ctx.quadraticCurveTo( 289, 84, 611, 99 );
                            ctx.stroke();
                        },
                        true,
                    );
                    panel( title, -0.097, 0.814, 0.003, 1.846, 0.337 );
                    paper( model, second, 1, -0.065, -0.162, 1.746, 1.302, -0.033, 5, false );
                    sticky( model, 0.924, 0.471, 0.004, 0.138, '#ffe391' );
                },
                () => {
                    paper( model, room.south, 4, -0.454, 0, 1.132, 1.815, 0.015 );
                    paper( model, room.south, 4, 0.581, 0.423, 0.844, 0.614, -0.039, 1, false );
                    paper( model, room.south, 4, 0.579, -0.332, 0.839, 0.613, 0.041, 2, false );
                },
            );
        } );
        at( 0, 0, 0, 1.787, () =>
            leaf(
                -1.726,
                () => paper( model, third, 2, 0, 0.012, 1.352, 1.641, -0.046, 1 ),
                () => paper( model, room.east, 3, 0, 0.012, 1.392, 1.397, 0.044 ),
            ),
        );
    } );
}

// The low print cart leaves a clear view across the desks and the board.
function printCart( model, { books } ) {
    const { at, bevel, box, cylinder, display, panel, print } = model;
    const oak = wood( '#c68d59' );
    for ( const x of [ -0.82, 0.82 ] ) {
        for ( const z of [ -0.356, 0.356 ] ) {
            cylinder( x, 0.077, z, 0.154, 0.083, 0.154, ink, 0, Math.PI / 2 );
            cylinder( x, 0.077, z, 0.076, 0.091, 0.076, silver, 0, Math.PI / 2 );
            cylinder( x, 0.158, z, 0.054, 0.096, 0.054, steel );
        }
    }
    bevel( 0, 0.224, 0, 1.884, 0.07, 0.89, oak );
    for ( const side of [ -1, 1 ] ) box( side * 0.883, 0.522, 0, 0.092, 0.53, 0.881, oak );
    box( 0, 0.522, 0, 1.674, 0.53, 0.721, ink );
    bevel( 0, 0.843, 0, 1.933, 0.112, 0.936, wood( '#e1ac74' ) );
    model.tabletop( 0.899 );
    display( 'map', () => {
        bevel( 0, 0.524, 0.398, 1.598, 0.451, 0.076, brass );
        panel( print( 480, 128, doorSign ), 0, 0.524, 0.439, 1.558, 0.415 );
    } );
    at( -0.293, 0.899, -0.047, 0, () => {
        bevel( 0, 0.168, 0, 1.065, 0.336, 0.631, ink );
        bevel( 0, 0.338, 0, 1.085, 0.127, 0.648, '#e3e9e7' );
        bevel( 0, 0.419, 0, 1.055, 0.068, 0.632, '#f2f5f1' );
        bevel( 0, 0.474, 0.011, 0.867, 0.042, 0.442, steel );
        box( 0, 0.491, 0.014, 0.783, 0.018, 0.375, '#435465' );
        box( 0, 0.163, 0.318, 0.83, 0.122, 0.012, '#101d25' );
        bevel( 0, 0.09, 0.394, 0.808, 0.023, 0.194, steel );
        box( 0, 0.107, 0.398, 0.614, 0.011, 0.178, '#ffffff' );
        bevel( -0.288, 0.346, 0.329, 0.284, 0.089, 0.018, ink );
        box( -0.318, 0.347, 0.34, 0.178, 0.053, 0.007, '#76c6d5' );
        for ( const x of [ 0.314, 0.394 ] ) box( x, 0.341, 0.328, 0.039, 0.04, 0.016, steel );
    } );
    at( 0.599, 0.899, -0.01, -0.116, () => books( 0, 0, 0 ), 0.863 );
}

export function newsDesk( model, room, sides, pieces ) {
    const { at, shape, glow, panel, print } = model;
    const { side, end } = layout.news;
    shape( rim, 0, -0.317, 0, 7.306, 0.241, 6.202, ink );
    shape( rim, 0, -0.213, 0, 7.37, 0.051, 6.253, brass );
    shape( rim, 0, -0.104, 0, side * 2, 0.208, end * 2, stone( '#c7d8d9' ) );
    shape( rim, -1.046, 0.011, 1.113, 2.176, 0.022, 2.188, cloth( '#375f70' ) );
    panel( print( 768, 512, stitching, true ), -1.046, 0.023, 1.113, 2.082, 2.076, true );
    glow( -0.237, 3.233, -3.214, 0xe4f3ff, 5.21, 5.128 );
    glow( -1.242, 2.131, -0.253, 0xc8e7ff, 1.13, 3.245 );
    const project = at( -0.607, 0, 0.196, 0, () => editingDesks( model, room, pieces ) );
    whiteboard( model, room );
    at( 3.081, 0, 1.136, 0.214, () => pieces.plant( 0, 0, 1, true ), 0.867 );
    at( 1.114, 0, 2.232, 0.159, () => printCart( model, pieces ) );
    return { project, showSample: gyroidDisplay( model ) };
}
