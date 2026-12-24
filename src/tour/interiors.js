import { sillHeight } from './cutaway.js';
import { duOffice, glassSection } from './du-office.js';
import { furniture } from './furniture.js';
import { carpet, cloth, glaze, light, metal, stone, wood as timber } from './finishes.js';
import { globe } from './globe.js';
import { labFloor, researchLab } from './lab.js';
import { materialSample } from './material-sample.js';
import { newsDesk } from './newsroom.js';
import officePlan from './office-plan.json' with { type: 'json' };
import { plaza } from './plaza.js';
import { drape, miteredBoard, pedestal, pleats } from './profiles.js';
import { readingRoom } from './reading-room.js';
import { rug } from './rugs.js';
import { seminarRoom } from './seminar-room.js';
import { stereo } from './stereo.js';
import { layout, wallHeight } from './view.js';
import { doorDisplay, eastDisplay } from './wall-displays.js';

const plaster = stone( '#eee8dc' );
const ink = '#203d60';
const wood = timber( '#b5754c' );
const brass = metal( '#ffcc81' );
const trim = '#fbf9ee';
const accent = {
    home: stone( '#1c5284' ),
    research: stone( '#194962' ),
    contact: officePlan.room.color,
    seminars: stone( '#2e655e' ),
};

function flooring( { box }, width, depth, finish ) {
    if ( finish === 'carpet' ) {
        box( 0, -0.035, 0, width, 0.07, depth, carpet( '#464647' ) );
        return;
    }
    const oak = finish === 'oak';
    const rows = oak ? 22 : Math.round( depth / 0.4 );
    const count = oak ? 4 : Math.round( width / 2 );
    const boards = (
        oak
            ? [ '#ebbf8e', '#f1c996', '#f7d3a0', '#edc693', '#f3d0a3' ]
            : [ '#dfbd98', '#d9b18b', '#e8c29b', '#ebcba6', '#e4c3a0' ]
    ).map( timber );
    const seam = oak ? 0.005 : 0.012;
    const length = width / count;
    const plank = depth / rows;
    box( 0, -0.07, 0, width, 0.016, depth, '#976748' );
    // On fine oak planks the joint is shallow. Only the warm line of
    // the joint should be visible between the aligned top faces.
    if ( oak ) box( 0, -0.012, 0, width, 0.021, depth, '#be9367' );
    for ( let row = 0; row < rows; row++ ) {
        const start = ( row % 3 ) / 3;
        for ( let i = 0; i <= count; i++ ) {
            const left = Math.max( 0, i - start );
            const right = Math.min( count, i + 1 - start );
            if ( right <= left ) continue;
            const x = ( ( left + right ) * length - width ) / 2;
            const z = ( row - ( rows - 1 ) / 2 ) * plank;
            const tone = boards[ ( row * row + 3 * i + row ) % boards.length ];
            box( x, -0.035, z, ( right - left ) * length - seam, 0.07, plank - seam, tone );
        }
    }
}

function shell( model, room, { west, north, east, south }, { windowPane, door, framePrint } ) {
    const { box, cylinder, taper, display, shape } = model;
    const { side, end } = layout[ room.id ];
    const width = 2 * side + 0.4;
    const depth = 2 * end + 0.4;
    box( 0, -0.29, 0, width - 0.12, 0.3, depth - 0.12, '#456078' );
    box( 0, -0.257, 0, width - 0.06, 0.045, depth - 0.06, brass );
    box( 0, -0.15, 0, width + 0.02, 0.17, depth + 0.02, trim );
    if ( room.id === 'contact' )
        model.at( 0, 0, 0, -Math.PI / 2, () =>
            flooring( model, 2 * end, 2 * side, officePlan.room.floor ),
        );
    else if ( room.id === 'research' ) labFloor( model, 2 * side, 2 * end );
    else flooring( model, 2 * side, 2 * end );
    // A permanent sill marks the footprint on the open sides of the model.
    // It also closes the joint between the flooring and each section.
    for ( const sign of [ -1, 1 ] ) {
        model.at( sign * side, 0, 0, ( -sign * Math.PI ) / 2, () => sill( end ) );
        model.at( 0, 0, sign * end, sign === 1 ? Math.PI : 0, () => sill( side ) );
    }
    function sill( radius ) {
        shape(
            miteredBoard( radius, -0.1, 0.2 ),
            0,
            sillHeight - 0.07,
            -0.1,
            2 * ( radius + 0.1 ),
            0.14,
            0.2,
            trim,
        );
        shape(
            miteredBoard( radius, -0.1, 0.026 ),
            0,
            0.077,
            -0.1,
            2 * ( radius + 0.1 ),
            0.005,
            0.026,
            brass,
        );
    }
    function wall( color, radius, spots ) {
        model.cap( radius );
        // Seat each molding flush with the plaster so the two finishes
        // never share a face at the exposed miter.
        function course( y, h, d, finish, z = d / 2 ) {
            shape( miteredBoard( radius, z, d ), 0, y, z, 2 * ( radius - z ), h, d, finish );
        }
        // The wall supports its fittings. Leave its core out of the contact
        // grid so it cannot darken the open end of a perpendicular wall.
        const wallCore = () => {
            const panel = miteredBoard( radius, -0.1, 0.2 )();
            panel.userData.wallCore = true;
            return panel;
        };
        const cornice = room.id === 'contact' ? 0 : 0.094;
        const height = wallHeight - cornice - sillHeight;
        shape( wallCore, 0, sillHeight + height / 2, -0.1, 2 * ( radius + 0.1 ), height, 0.2, color );
        if ( !cornice ) {
            course( 0.121, 0.124, 0.02, trim );
            return;
        }
        course( wallHeight - cornice / 2, cornice, 0.29, trim, -0.1 );
        course( 3.658, 0.056, 0.06, brass );
        course( 0.095, 0.19, 0.073, trim );
        course( 0.214, 0.048, 0.0985, trim );
        course( 3.52, 0.07, 0.09, trim );
        // Tuck the lamps above the plots so they clear the top edges
        // even in the steeper view over the lab exhibits.
        const high = room.id !== 'home';
        const pivot = high ? 3.607 : 3.54;
        const lampZ = high ? 0.237 : 0.437;
        for ( const x of spots ) {
            box( x, pivot + 0.055, 0.051, 0.151, 0.131, 0.101, ink );
            box( x, pivot + 0.062, ( lampZ + 0.083 ) / 2, 0.052, 0.046, lampZ - 0.025, ink );
            cylinder( x, pivot + 0.019, lampZ, 0.079, 0.083, 0.079, brass );
            // Tilt the reflector and its beam together toward the exhibit.
            model.at(
                x,
                pivot,
                lampZ,
                0,
                () => {
                    cylinder( 0, -0.014, 0, 0.126, 0.084, 0.126, ink );
                    taper( 0, -0.09, 0, 0.218, 0.113, 0.218, ink );
                    cylinder( 0, -0.149, 0, 0.222, 0.02, 0.222, brass );
                    cylinder( 0, -0.163, 0, 0.186, 0.015, 0.186, light( '#ffe49b' ) );
                    model.spotlight( 0, -0.173, 0 );
                },
                1,
                high ? 0.198 : 0.343,
            );
        }
    }
    if ( room.id === 'contact' ) {
        // The office has a full-height glass partition instead of a plaster core.
        const color = accent.contact;
        west( () => wall( color, end ) );
        north( () => model.cap( side, glassSection ) );
        east( () => wall( color, end ) );
        south( () => wall( color, side ) );
        return;
    }
    // Each beam lands on a framed exhibit, clear of the curtain rod,
    // transom and projector. The drafting lamp is the sixth spot in the
    // lab, so the three rooms with track lighting share one program.
    const [ left, back, right, front ] = {
        home: [ [ -0.94, 1.14 ], [ -1.74, 0 ], [], [ -1.98, -0.74 ] ],
        research: [ [], [ 2.73, 4.643 ], [ -2.554, -0.311 ], [ -1.987 ] ],
        seminars: [ [ -1.59, 0.73 ], [], [ -0.9, 1.62 ], [ -2.98, 2.98 ] ],
    }[ room.id ];
    west( () => wall( accent[ room.id ], end, left ) );
    north( () => wall( plaster, side, back ) );
    east( () => {
        wall( room.id === 'home' ? '#ffffff' : accent[ room.id ], end, right );
        if ( room.id === 'seminars' ) {
            windowPane( -3.55, 2.23 );
            windowPane( 3.97, 1.82 );
        }
        if ( room.id === 'research' ) windowPane( 2.672, 2.654 );
        else display( 3, () => eastDisplay( model, room ) );
    } );
    south( () => {
        wall( plaster, side, front );
        display( 'map', () => door( room.id === 'seminars' ? 0 : 1.15 ) );
        display( 4, () => doorDisplay( model, room, framePrint ) );
        if ( room.id === 'research' ) windowPane( 4.114, 2.47 );
    } );
}

function livingRoom(
    model,
    room,
    { west, north, south },
    { framePrint, windowPane, plant, books, mug },
) {
    const {
        at,
        box,
        bevel,
        softBox,
        shape,
        sphere,
        cylinder,
        taper,
        ring,
        display,
        panel,
        print,
        glow,
    } = model;
    west( () => {
        display( 0, () => {
            box( 0.1, 2.24, 0.06, 3.25, 2.08, 0.13, ink );
            box( 0.1, 2.24, 0.13, 3.16, 2, 0.055, brass );
            panel( model.insignia(), 0.1, 2.24, 0.16, 3.08, 1.91 );
            const sign = print(
                768,
                100,
                ( ctx ) => {
                    ctx.fillStyle = 'white';
                    ctx.textAlign = 'center';
                    ctx.font = '74px Georgia, serif';
                    ctx.fillText( 'Columbia University', 384, 74 );
                },
                true,
            );
            panel( sign, 0.1, 0.97, 0.004, 2.65, 0.345 );
        } );
    } );
    // The cabinet stands on the floor, including when the wall is cut away.
    at( -layout.home.side + 0.05, 0, 0, Math.PI / 2, () => {
        display( 0, () => {
            box( 0.1, 0.064, 0.44, 3.303, 0.128, 0.564, timber( '#694832' ) );
            box( 0.1, 0.37, 0.44, 3.49, 0.49, 0.75, timber( '#895536' ) );
            for ( const x of [ -1.05, 0.1, 1.25 ] ) {
                bevel( x, 0.37, 0.83, 1.1, 0.43, 0.04, wood );
                bevel( x, 0.37, 0.85, 0.97, 0.33, 0.02, timber( '#bf8053' ) );
                bevel( x, 0.45, 0.9, 0.38, 0.035, 0.04, brass );
                for ( const dx of [ -0.15, 0.15 ] ) box( x + dx, 0.45, 0.87, 0.032, 0.03, 0.05, brass );
            }
            bevel( 0.1, 0.65, 0.44, 3.61, 0.09, 0.86, timber( '#e6ab73' ) );
            model.tabletop( 0.695 );
            at( 0.1, 0.695, 0.44, 0, () => stereo( model ) );
        } );
    } );
    north( () => {
        display( 2, () => framePrint( -0.87, 2.42, 2.88, 1.6, room.exhibits[ 2 ].file ) );
        windowPane( 1.87, 1.55, 0.248 );
        cylinder( 1.87, 3.365, 0.421, 0.04, 2.19, 0.04, brass, 0, Math.PI / 2 );
        for ( const x of [ 0.968, 2.772 ] ) {
            shape( drape, x, 1.93, 0.421, 0.397, 2.773, 0.158, cloth( '#88bacf' ) );
            box( x, 3.365, 0.212, 0.037, 0.041, 0.42, brass );
            for ( let i = -1; i <= 1; i++ ) {
                const u = x + i * 0.111;
                at(
                    u,
                    3.356,
                    0.421,
                    Math.PI / 2,
                    () => ring( 0, 0, 0, 0.151, 0.16, 0.159, brass ),
                    1,
                    Math.PI / 2,
                );
            }
        }
    } );
    function pillow( side, color, edge ) {
        at(
            side * 1.087,
            1.047,
            0.015,
            -side * 0.46,
            () => {
                softBox( 0, 0, 0, 0.71, 0.69, 0.295, cloth( color ) );
                softBox( 0, 0, 0, 0.728, 0.706, 0.055, cloth( edge ) );
                box( 0, 0, 0.151, 0.24, 0.24, 0.011, cloth( edge ), 0, Math.PI / 4 );
                box( 0, 0, 0.158, 0.17, 0.17, 0.008, cloth( color ), 0, Math.PI / 4 );
                sphere( 0, 0, 0.165, 0.055, 0.055, 0.025, cloth( edge ) );
            },
            1,
            -0.18,
            side * 0.21,
        );
    }
    function sofa( seats ) {
        const width = seats * 1.04;
        const fabric = cloth( '#21637a' );
        const piping = cloth( '#68acb8' );
        for ( const side of [ -1, 1 ] ) {
            const x = ( side * width ) / 2;
            for ( const z of [ -0.48, 0.48 ] ) {
                taper( x, 0.128, z, 0.153, 0.206, 0.153, wood, 0, Math.PI );
                cylinder( x, 0.026, z, 0.116, 0.052, 0.116, brass );
            }
            softBox( x + side * 0.14, 0.6, 0, 0.32, 0.75, 1.38, fabric );
            softBox( x + side * 0.14, 0.923, 0, 0.33, 0.15, 1.37, cloth( '#317992' ) );
        }
        bevel( 0, 0.217, 0, width + 0.48, 0.083, 1.32, wood );
        softBox( 0, 0.35, 0, width + 0.44, 0.35, 1.3, fabric );
        softBox( 0, 0.69, -0.586, width + 0.36, 0.83, 0.26, fabric );
        for ( let i = 0; i < seats; i++ ) {
            const x = ( i - ( seats - 1 ) / 2 ) * 1.04;
            softBox( x, 0.6, 0.14, 1.03, 0.28, 1.04, cloth( '#4099ac' ) );
            softBox( x, 0.628, 0.14, 1.036, 0.021, 1.053, piping );
            at(
                x,
                1.029,
                -0.47,
                0,
                () => {
                    softBox( 0, 0, 0, 1.035, 0.91, 0.43, cloth( '#37899c' ) );
                    softBox( 0, 0, 0, 1.044, 0.92, 0.029, piping );
                    for ( const dx of [ -0.214, 0.214 ] )
                        sphere( dx, 0.09, 0.209, 0.063, 0.063, 0.035, fabric );
                },
                1,
                -0.145,
            );
        }
        if ( seats > 1 ) {
            pillow( -1, '#fff1ce', '#bf743b' );
            pillow( 1, '#eeaa40', '#ffe0a0' );
        }
    }
    at( 0, 0, 0.529, 0, () => rug( model ) );
    at( -0.133, 0, -1.709, 0, () => sofa( 3 ) );
    at( 1.92, 0, 1.02, -1.89, () => sofa( 1 ) );
    // The Voronoi globe sits on a low coffee table.
    const mesh = display( 1, () => {
        for ( const x of [ -0.82, 0.48 ] ) {
            for ( const z of [ -0.01, 0.73 ] ) {
                taper( x, 0.3, z, 0.114, 0.56, 0.114, wood, 0, Math.PI );
                cylinder( x, 0.064, z, 0.085, 0.074, 0.085, brass );
            }
        }
        cylinder( -0.17, 0.505, 0.36, 2.39, 0.094, 1.47, wood );
        cylinder( -0.17, 0.55, 0.36, 2.605, 0.039, 1.615, brass );
        cylinder( -0.17, 0.614, 0.36, 2.62, 0.092, 1.63, timber( '#e3ac74' ) );
        cylinder( 0.19, 0.7, 0.33, 0.82, 0.08, 0.82, ink );
        cylinder( 0.19, 0.765, 0.33, 0.68, 0.05, 0.68, brass );
        return globe( model, 0.19, 1.36, 0.33, 0.58 );
    } );
    model.tabletop( 0.66 );
    at( -0.87, 0.66, 0.42, 0, () => books( 0, 0, 0 ), 0.7 );
    mug( -0.64, 0.66, 0.87 );
    at( 2.275, 0, -2.045, 0, () => {
        shape( pedestal, 0, 0.105, 0, 0.65, 0.21, 0.65, glaze( ink ) );
        ring( 0, 0.087, 0, 0.624, 0.5, 0.624, brass );
        cylinder( 0, 1.35, 0, 0.06, 2.48, 0.06, brass );
        shape( pleats, 0, 2.24, 0, 1.02, 0.64, 1.02, light( '#ffda90' ) );
        cylinder( 0, 2.55, 0, 0.67, 0.019, 0.67, light( '#ffeab1' ) );
        ring( 0, 2.554, 0, 0.726, 0.37, 0.726, brass );
        ring( 0, 1.926, 0, 1.057, 0.34, 1.057, brass );
        sphere( 0, 2.585, 0, 0.105, 0.108, 0.105, brass );
        glow( 0, 1.82, 0, 0xffce82, 1.38, 3.24 );
    } );
    at( -2.44, 0, 2.323, 0.29, () => plant( 0, 0, 0.9 ), 0.603 );
    return { ...mesh, showSample: materialSample( model, south ) };
}

const places = {
    home: livingRoom,
    research: researchLab,
    people: plaza,
    publications: readingRoom,
    news: newsDesk,
    seminars: seminarRoom,
    contact: duOffice,
};

export function furnishRoom( model, room ) {
    const { at, wall, ground } = model;
    const pieces = furniture( model );
    const { side, end, footprint } = layout[ room.id ];
    const inside = Boolean( accent[ room.id ] );
    // Only plaster walls and their fittings form a cutaway. A freestanding
    // building, desk or bookcase must keep both faces in the same place.
    const mount = ( name, draw ) => ( inside ? wall( name, draw ) : draw() );
    const sides = {
        west: ( draw ) => mount( 'west', () => at( -side, 0, 0, Math.PI / 2, draw ) ),
        north: ( draw ) => mount( 'north', () => at( 0, 0, -end, 0, draw ) ),
        east: ( draw ) => mount( 'east', () => at( side, 0, 0, -Math.PI / 2, draw ) ),
        south: ( draw ) => mount( 'south', () => at( 0, 0, end, Math.PI, draw ) ),
    };
    ground( ...( footprint || [ side * 2 + 0.28, end * 2 + 0.28, -0.441 ] ) );
    if ( inside ) shell( model, room, sides, pieces );
    return places[ room.id ]( model, room, sides, pieces );
}
