import { DoubleSide, PlaneGeometry } from 'three';
import { sillHeight } from './cutaway.js';
import { metal, wood } from './finishes.js';
import { clearGlass, frostedGlass, outdoors, whiteboard } from './office-art.js';
import { furnishOffice } from './office-furniture.js';
import plan from './office-plan.json' with { type: 'json' };
import { miteredBoard } from './profiles.js';
import { telephone } from './reception.js';
import { officeUnit as cm } from './view.js';

const steel = metal( '#91a5a8' );
const ink = '#203e60';
const brass = metal( '#efc67d' );
const edges = [ -1, 1 ];
const wallNames = { S: 'west', W: 'north', N: 'east', E: 'south' };
const glassZ = -5.5;
export const glassSection = { offset: glassZ * cm, depth: 2.5 * cm, color: '#89afb7' };

// Use one texture across the fixed panels and the door. The slim clear
// strip at the foot of the partition follows the same seam on both sides.
function partition( { box, bevel, cylinder, display, own, panel, blank, shape, stem }, door ) {
    const { d: width, h: height, clearBand } = plan.room;
    const center = -door.z;
    const left = center - door.w / 2,
        right = center + door.w / 2;
    const channel = 1.8;
    const base = sillHeight / cm + channel;
    const top = height - channel;
    const edge = '#485f62';
    // Frosting reads and changes every pixel. Keep that work across visits.
    const glass = blank( 1024, 768, { transparent: true } );
    const ctx = glass.map.image.getContext( '2d' );
    if ( ctx ) {
        frostedGlass( ctx, 1024, 768 );
        const strip = ( ( clearBand + base ) * 768 ) / height;
        ctx.clearRect( 0, 768 - strip, 1024, strip );
        ctx.translate( 0, 768 - strip );
        clearGlass( ctx, 1024, strip );
    }
    // Both sides of the partition remain visible during a cutaway.
    glass.side = DoubleSide;
    glass.forceSinglePass = true;
    glass.opacity = 0.93;
    glass.color.set( '#d6eeef' );
    glass.roughness = 0.48;
    function pane( a, b, low, high ) {
        const sheet = own( new PlaneGeometry() );
        const uv = sheet.attributes.uv;
        for ( let i = 0; i < uv.count; i++ ) {
            const u = 0.5 + ( a + ( b - a ) * uv.getX( i ) ) / width;
            const v = ( low + ( high - low ) * uv.getY( i ) ) / height;
            uv.setXY( i, u, v );
        }
        panel( glass, ( a + b ) / 2, ( low + high ) / 2, glassZ, b - a, high - low, false, sheet );
    }
    pane( -width / 2, left, base, top );
    pane( right, width / 2, base, top );
    pane( left, right, door.h, top );
    // Seat the frame on the sill. Miter the rails against the two side
    // walls so no second face shows through the metal when seen from above.
    for ( const sign of edges ) {
        box( sign * ( width / 2 + 0.2 ), ( top + base ) / 2, glassZ, 4, top - base, 6.4, steel );
    }
    const rail = miteredBoard( width / 2, glassZ, 7.5 );
    for ( const y of [ base - channel / 2, top + channel / 2 ] ) {
        shape( rail, 0, y, glassZ, width - 2 * glassZ, channel, 7.5, steel );
    }
    display( 'map', () => {
        pane( left, right, base, door.h );
        // The hinge, gasket and handle remain part of the door during a turn.
        const jamb = door.h - 2.5 - base;
        for ( const x of [ left + 1.25, right - 1.25 ] ) {
            box( x, base + jamb / 2, glassZ, 3.56, jamb, 5.3, edge );
            bevel( x, base + jamb / 2, glassZ, 2.5, jamb, 6, steel );
        }
        bevel( center, door.h - 1.25, glassZ, door.w, 2.5, 6, steel );
        box( center, door.h - 2.5, glassZ, door.w - 6, 1.44, 5.3, edge );
        for ( const y of [ 0.13 * door.h, 0.87 * door.h ] ) {
            bevel( left + 5.7, y, glassZ + 1.7, 6.5, 9.3, 1.6, edge );
            bevel( left + 5.7, y, glassZ + 2.32, 6.2, 9, 2.6, steel );
            cylinder( left + 2.7, y, glassZ + 3, 2.1, 10, 2.1, steel );
        }
        const x = right - 12,
            y = Math.min( 106, door.h / 2 );
        for ( const side of edges ) {
            const mount = y + side * 22;
            stem( [ x, mount, glassZ ], [ x, mount, glassZ + 1.4 ], 5.35, steel );
            stem( [ x, mount, glassZ + 1.4 ], [ x, mount, glassZ + 6.6 ], 2.36, steel );
        }
        cylinder( x, y, glassZ + 6.6, 3.1, 58, 3.1, metal( '#62767b' ) );
    } );
}

function officeWindow( model, item ) {
    const { at, box, bevel, print, panel, sphere, stem, sunlight } = model;
    const { z: x, y, w, h, color: c, blinds } = item;
    const bar = h * 0.21;
    const blind = blinds ? h / 2 - 29 : h / 2;
    sunlight( x * cm, ( y + h / 2 ) * cm, 6 * cm, w * cm, h * cm, 0.32, 3, bar * cm, blind * cm );
    at(
        x * cm,
        y * cm,
        6 * cm,
        0,
        () => {
            box( 0, h / 2, -4.2, w, h, 1.4, '#99a5a4' );
            panel(
                print( 1024, 700, ( ctx ) => outdoors( ctx, 1024, 700 ), false, true ),
                0,
                h / 2,
                -2.94,
                w - 4,
                h - 4,
            );
            for ( const side of edges ) {
                bevel( ( w / 2 - 2 ) * side, h / 2, 0, 4, h, 12, c );
                bevel( 0, h / 2 + side * ( h / 2 - 2 ), 0, w - 8, 4, 12, c );
                bevel( ( w * side ) / 6, h / 2, 0, 3.15, h - 8, 8.76, c );
            }
            bevel( 0, h / 2 + bar, 0, w - 8, 3.23, 9.12, c );
            bevel( 0, 0, 1, w + 7, 4.7, 18, c );
            if ( !blinds ) return;
            bevel( 0, h - 3, 4.32, w + 3, 6, 6, c );
            for ( let i = 0; i < 6; i++ )
                at( 0, h - 8.3 - i * 3.9, 6, 0, () => bevel( 0, 0, 0, w, 0.95, 6, c ), 1, -0.55 );
            for ( const side of edges )
                stem( [ side * w * 0.39, h - 1, 8 ], [ side * w * 0.39, h - 29, 8 ], 1.02, '#afa9a0' );
            stem( [ w * 0.45, h - 4, 7 ], [ w * 0.45, h / 2, 7 ], 0.78, '#aa9b84' );
            sphere( w * 0.45, h / 2, 7, 2.4, 4.4, 2.4, '#ccc0a7' );
        },
        cm,
    );
}

function board( { box, bevel, panel, print, stem }, { w, h, d, color, writing } ) {
    bevel( 0, h / 2, -0.1, w, h, d * 0.63, color );
    panel(
        print( 1536, 830, ( ctx ) => whiteboard( ctx, 1536, 830, writing ) ),
        0,
        h / 2,
        d * 0.33,
        w - 2.9,
        h - 2.9,
    );
    for ( const sign of edges ) {
        for ( const side of edges )
            box( sign * ( w / 2 - 1.4 ), h / 2 + side * ( h / 2 - 1.4 ), 2.04, 3, 2.8, 1, ink );
        const x = sign * ( w / 2 - 9 );
        stem( [ x, h - 9, 2 ], [ x, h - 9, 4 ], 3.72, sign > 0 ? '#cb684a' : '#3c7e79' );
    }
    bevel( 0, 1.4, 2, w * 0.58, 1.4, 5.3, steel );
    for ( let i = -1; i <= 1; i++ )
        stem(
            [ i * 13 - 5, 2.93, 3 ],
            [ i * 13 + 5, 2.93, 3 ],
            1.72,
            [ '#d47855', '#325f83', ink ][ i + 1 ],
        );
}

function plaque( ctx, title, lines ) {
    ctx.fillStyle = '#173856';
    ctx.fillRect( 0, 0, 800, 440 );
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffdb91';
    ctx.font = 'bold 78px Georgia, serif';
    ctx.fillText( title, 400, 99, 726 );
    ctx.fillRect( 50, 134, 700, 4 );
    ctx.fillStyle = '#fffdf2';
    ctx.font = 'bold 51px Arial, sans-serif';
    lines.forEach( ( name, i ) => ctx.fillText( name, 400, 216 + i * 87, 710 ) );
}

// Fit the landscape photograph into the portrait frame from the plan.
// Keep the entire image and print its credit on the mat below it.
function institutePhoto( { box, panel, picture, print }, { w, h, d, color }, { files, board } ) {
    const mat = print( 720, 948, ( ctx ) => {
        const [ campus, building, institute, credit ] = board;
        ctx.fillStyle = '#fffaec';
        ctx.fillRect( 0, 0, 720, 948 );
        ctx.textAlign = 'center';
        ctx.fillStyle = ink;
        ctx.font = 'bold 41px Arial,sans-serif';
        ctx.fillText( campus.toUpperCase(), 360, 89, 622 );
        ctx.font = 'bold 84px Georgia,serif';
        ctx.fillText( building, 360, 186, 642 );
        ctx.font = 'bold 55px Georgia,serif';
        ctx.fillText( institute, 360, 797, 636 );
        ctx.font = '36px Arial,sans-serif';
        ctx.fillText( credit, 360, 897, 625 );
        ctx.fillStyle = '#b38238';
        ctx.fillRect( 284, 836, 152, 5 );
        ctx.fillStyle = '#3d5061';
        ctx.fillRect( 31, 240, 658, 468 );
    } );
    const width = w - 5;
    const ratio = 384 / 271;
    box( 0, h / 2, -0.15, w, h, d - 0.3, wood( color ) );
    box( 0, h / 2, d / 2 - 0.24, w - 4, h - 4, 0.2, brass );
    panel( mat, 0, h / 2, d / 2 - 0.08, width, h - 5 );
    panel( picture( files[ 0 ], ratio, true ), 0, h / 2, d / 2, 0.9 * width, ( 0.9 * width ) / ratio );
}

function cardFace( ctx, [ name, email, phone ] ) {
    ctx.fillStyle = '#fffae9';
    ctx.fillRect( 0, 0, 800, 456 );
    ctx.fillStyle = '#173856';
    ctx.fillRect( 0, 0, 800, 170 );
    ctx.fillStyle = '#e6b862';
    ctx.fillRect( 0, 170, 800, 9 );
    ctx.fillStyle = '#fff9dc';
    ctx.textAlign = 'center';
    ctx.font = 'bold 123px Georgia, serif';
    ctx.fillText( name, 400, 122, 690 );
    ctx.fillStyle = '#103050';
    ctx.font = 'bold 71px Arial, sans-serif';
    ctx.fillText( email, 400, 285, 743 );
    ctx.fillText( phone, 400, 392, 701 );
}

function cardStand( { at, bevel, panel, print, stem }, lines ) {
    const walnut = wood( '#985936' );
    const tilt = 0.63;
    const height = 0.028 + 0.135 * Math.sin( tilt ) + 0.01 * Math.cos( tilt );
    bevel( 0, 0.015, 0, 0.456, 0.03, 0.25, walnut );
    for ( const x of [ -0.151, 0.151 ] )
        stem( [ x, 0.023, -0.081 ], [ x, height + 0.047, -0.081 ], 0.022, brass );
    at(
        0,
        height,
        0,
        0,
        () => {
            bevel( 0, 0, 0, 0.46, 0.02, 0.27, walnut );
            bevel( 0, 0.012, 0, 0.452, 0.006, 0.264, brass );
            panel(
                print( 800, 456, ( ctx ) => cardFace( ctx, lines ) ),
                0,
                0.016,
                0,
                0.434,
                0.247,
                true,
            );
        },
        1,
        tilt,
    );
}

function officeDisplays( model, room, { west, north } ) {
    const { at, bevel, box, panel, print, picture, display } = model;
    const [ address, contact, leader ] = room.exhibits;
    const [ name, , phone ] = contact.board;
    west( () =>
        display( 0, () => {
            bevel( -0.91, 2.87, 0.045, 1.72, 0.976, 0.09, brass );
            panel(
                print( 800, 440, ( ctx ) => plaque( ctx, 'Columbia University', address.board ) ),
                -0.91,
                2.87,
                0.093,
                1.65,
                0.913,
            );
        } ),
    );
    north( () =>
        display( 2, () => {
            // A small faculty plaque is fixed next to the glass door.
            const x = 0.07;
            for ( const dx of edges )
                for ( const dy of edges ) {
                    const u = x + dx * 0.471,
                        v = 2.09 + dy * 0.643;
                    model.stem( [ u, v, -0.079 ], [ u, v, 0.012 ], 0.037, steel );
                }
            box( x, 2.09, -0.044, 1.04, 1.39, 0.064, wood( '#885737' ) );
            box( x, 2.09, -0.007, 0.98, 1.33, 0.016, '#fffdf0' );
            panel( picture( leader.file, 0.88 ), x, 2.205, 0.004, 0.88, 1 );
            panel(
                print( 512, 107, ( ctx ) => {
                    ctx.fillStyle = '#153759';
                    ctx.fillRect( 0, 0, 512, 107 );
                    ctx.fillStyle = 'white';
                    ctx.font = 'bold 80px Georgia, serif';
                    ctx.textAlign = 'center';
                    ctx.fillText( name, 256, 80, 465 );
                } ),
                x,
                1.55,
                0.004,
                0.9,
                0.19,
            );
        } ),
    );
    const desk = plan.items.find( ( item ) => item.id === 'desk-1' );
    // Place both items relative to the end of the visitor desk.
    display( 1, () =>
        at(
            -desk.z * cm,
            ( desk.y + desk.h ) * cm,
            desk.x * cm,
            ( ( desk.r - 270 ) * Math.PI ) / 180,
            () => {
                const end = ( desk.w / 2 - 50 ) * cm;
                at( end - 0.16, 0, 0.04, -0.11, () => telephone( model, phone ), 0.48 );
                at( end + 0.33, 0, -0.035, 0.12, () => cardStand( model, contact.board ) );
            },
        ),
    );
}

export function duOffice( model, room, sides ) {
    const { at, display, picture, print } = model;
    const { exhibits, east, south } = room;
    // Only the partitions and their fittings go into the cutaway. Both
    // bookcases and everything on each desk remain in the original plan.
    at(
        0,
        0,
        0,
        -Math.PI / 2,
        () => {
            for ( const item of plan.items ) {
                if ( item.wall ) continue;
                if ( item.type !== 'monitor' ) furnishOffice( model, item );
                // The slide monitor stands directly below the address plaque.
                else if ( item.id === 'monitor-1' )
                    display( 0, () =>
                        furnishOffice( model, item, picture( exhibits[ 0 ].slides, 58.6 / 32.5 ) ),
                    );
                else
                    display( 4, () =>
                        furnishOffice(
                            model,
                            item,
                            print(
                                800,
                                440,
                                ( ctx ) => plaque( ctx, 'Columbia University', south.board ),
                                false,
                                true,
                            ),
                        ),
                    );
            }
        },
        cm,
    );
    for ( const item of plan.items.filter( ( item ) => item.wall ) ) {
        sides[ wallNames[ item.wall ] ]( () => {
            if ( item.type === 'window' ) return officeWindow( model, item );
            if ( item.type === 'door' ) return at( 0, 0, 0, 0, () => partition( model, item ), cm );
            at(
                item.x * cm,
                item.y * cm,
                ( item.d * cm ) / 2,
                0,
                () => {
                    if ( item.type === 'board' ) return board( model, item );
                    display( 3, () => institutePhoto( model, item, east ) );
                },
                cm,
            );
        } );
    }
    model.glow( -1.572, 2.675, 0.282, 0xffe0ba, 1.135, 4.45 );
    officeDisplays( model, room, sides );
}
