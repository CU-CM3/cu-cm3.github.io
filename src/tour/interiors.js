import { furniture } from './furniture.js';
import { globe, surface } from './sculptures.js';
import { doorDisplay, eastDisplay } from './wall-displays.js';

const plaster = '#eae5d8';
const ink = '#203d60';
const wood = '#b5754c';
const trim = '#fbf9ee';
const accent = {
    home: '#194e80',
    research: '#1b6975',
    people: '#546e88',
    publications: '#284966',
    news: '#985947',
    seminars: '#2e655e',
    contact: '#467e9d',
};

function floorShadow( ctx ) {
    // A translucent footprint grounds each model without an opaque background.
    ctx.fillStyle = '#203f61';
    ctx.shadowColor = 'rgba(16,51,85,0.5)';
    ctx.shadowBlur = 16;
    ctx.fillRect( 44, 44, 168, 168 );
}

function inscription( ctx ) {
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '74px Georgia, serif';
    ctx.fillText( 'Columbia University', 384, 53 );
}

function shell( model, id, west, north, east, south ) {
    const { box, panel, print, cylinder } = model;
    const shade = print( 256, 256, floorShadow, true );
    panel( shade, 0, -0.44, 0, 9.5, 9.5, true );
    box( 0, -0.28, 0, 6.36, 0.32, 6.36, '#7993a8' );
    box( 0, -0.14, 0, 6.42, 0.14, 6.42, trim );
    const boards = [ '#e3c39d', '#dcb991', '#e3bd94', '#ebc8a2' ];
    for ( let row = 0; row < 16; row++ ) {
        for ( let i = 0; i < 4; i++ ) {
            const x = -2.4 + i * 1.6;
            const z = -3 + row * 0.4;
            box( x, -0.05, z, 1.59, 0.1, 0.394, boards[ ( 3 * row + i * row + i ) % 4 ] );
        }
    }
    function wall( color ) {
        box( 0, 1.86, -0.1, 6.18, 3.72, 0.2, color );
        box( 0, 3.73, -0.1, 6.28, 0.095, 0.26, trim );
        box( 0, 0.09, 0.033, 6.18, 0.18, 0.08, trim );
        box( 0, 3.51, 0.04, 6.18, 0.08, 0.1, trim );
        for ( const x of [ -1.6, 1.6 ] ) {
            box( x, 3.52, 0.19, 0.065, 0.06, 0.36, ink );
            cylinder( x, 3.47, 0.34, 0.2, 0.18, 0.2, ink );
            cylinder( x, 3.37, 0.34, 0.18, 0.04, 0.18, '#ffdd8b' );
        }
    }
    west( () => wall( accent[ id ] ) );
    north( () => wall( plaster ) );
    east( () => wall( accent[ id ] ) );
    south( () => wall( plaster ) );
}

export function furnishRoom( model, room ) {
    const { box, cylinder, at, wall, panel, print, display, badge } = model;
    const { framePrint, windowPane, door, plant, table, chair, shelf, desk, plinth, books } =
        furniture( model );
    const west = ( draw ) => wall( 'west', () => at( -3, 0, 0, Math.PI / 2, draw ) );
    const north = ( draw ) => wall( 'north', () => at( 0, 0, -3, 0, draw ) );
    const east = ( draw ) => wall( 'east', () => at( 3, 0, 0, -Math.PI / 2, draw ) );
    const south = ( draw ) => wall( 'south', () => at( 0, 0, 3, Math.PI, draw ) );
    const [ a, b, c ] = room.exhibits;
    shell( model, room.id, west, north, east, south );

    function sign( x ) {
        box( x, 2.24, 0.06, 3.25, 2.08, 0.13, ink );
        box( x, 2.24, 0.13, 3.16, 2, 0.055, '#e9bd72' );
        panel( model.insignia(), x, 2.24, 0.16, 3.08, 1.91 );
        panel( print( 768, 100, inscription, true ), x, 0.97, 0.025, 2.65, 0.345 );
    }

    function galleryWall( file ) {
        north( () => {
            display( 2, () => framePrint( -0.97, 2.03, 3.12, 1.92, file ) );
            windowPane( 1.87, 1.55 );
        } );
        at( -0.95, 0, -2.37, 0, () => table( 3.1, 0.48, 0.74 ) );
    }

    // The entrance and the opposite displays come into view as the visitor turns.
    south( () => {
        display( 'map', () => door( 1.15 ) );
        display( 2, () => doorDisplay( model, room, framePrint ) );
    } );
    east( () => {
        if ( room.id !== 'home' ) windowPane( -1.88, 1.39 );
        display( 0, () => eastDisplay( model, room, framePrint ) );
    } );

    switch ( room.id ) {
        case 'home':
            west( () => {
                display( 0, () => sign( 0.1 ) );
                for ( let i = 0; i < 6; i++ )
                    box( -2.88 + i * 0.15, 1.84, 0.03, 0.06, 3.28, 0.07, '#6b9bc1' );
            } );
            at( -2.32, 0, -0.15, Math.PI / 2, () => table( 3.4, 0.5, 0.75 ) );
            galleryWall( c.file );
            plant( -2.38, 2.32, 0.87 );
            plant( 2.45, -2.25, 0.8 );
            display( 1, () => {
                plinth();
                globe( model );
            } );
            break;
        case 'research':
            west( () => {
                display( 0, () => framePrint( 0.52, 2.08, 3.15, 1.98, a.slides ) );
                display( 1, () => framePrint( -2.01, 2.18, 1.38, 1.32, b.file ) );
            } );
            at( -2.52, 0, -0.2, Math.PI / 2, () => {
                table( 3.4, 0.77, 0.75 );
                books( -0.85, 0.85, 0 );
            } );
            north( () => {
                windowPane( -1.4, 2.25 );
                display( 2, () => framePrint( 1.32, 2, 1.76, 2.26, c.file ) );
            } );
            display( 1, plinth );
            surface( model );
            plant( -2.3, 2.42, 0.87 );
            plant( 2.48, -2.31, 0.78 );
            break;
        case 'people':
            west( () => {
                room.portraits.forEach( ( file, i ) =>
                    display( [ 0, i ], () =>
                        framePrint( -1.86 + ( i % 4 ) * 1.24, i < 4 ? 2.64 : 1.42, 0.94, 0.98, file ),
                    ),
                );
            } );
            galleryWall( c.file );
            display( 1, () => {
                cylinder( 0.2, 0.48, 0.25, 0.38, 0.96, 0.38, ink );
                cylinder( 0.2, 0.97, 0.25, 2.68, 0.15, 2.68, '#e6af7e' );
                books( -0.37, 1.05, 0.32 );
            } );
            for ( let i = 0; i < 5; i++ ) {
                at( 0.2, 0, 0.25, Math.PI * ( 0.11 + i * 0.4 ), () => chair( 0, 1.62, 0 ) );
            }
            // Leave a clear line of sight to the lower row of portraits.
            plant( -1.87, 2.48, 0.66 );
            plant( 2.24, -2.24 );
            break;
        case 'publications':
            west( () => display( 0, () => shelf( 0.1, 3 ) ) );
            north( () => {
                windowPane( -1.06, 2.64 );
                display( 2, () => framePrint( 1.55, 1.98, 1.62, 2.14, c.file ) );
            } );
            display( 1, () => desk() );
            plant( 2.41, -2.3, 0.75 );
            break;
        case 'news':
            west( () => {
                display( 0, () => framePrint( -1.12, 2, 1.75, 2.21, a.file ) );
                windowPane( 1.44, 2 );
            } );
            galleryWall( c.file );
            at( 0.45, 0, 0.45, Math.PI / 4, () =>
                display( 1, () => {
                    for ( const x of [ -1, 1 ] ) {
                        box( x, 1.17, 0, 0.13, 2.34, 0.14, wood );
                        box( x, 0.06, 0, 0.22, 0.12, 1.14, ink );
                    }
                    framePrint( 0, 1.76, 2.86, 1.78, b.file, 0.09 );
                    at( 0, 0, 0, Math.PI, () =>
                        framePrint( 0, 1.76, 2.86, 1.78, b.reverse || b.file, 0.09 ),
                    );
                    box( 0, 0.75, 0.15, 3.12, 0.09, 0.36, wood );
                } ),
            );
            plant( -2.32, 2.25 );
            plant( 2.23, -2.16, 0.74 );
            break;
        case 'seminars':
            west( () => {
                display( 0, () => framePrint( -0.68, 2.06, 3.06, 1.95, a.file ) );
                windowPane( 1.99, 1.36 );
            } );
            north( () => {
                display( 2, () => framePrint( 0.85, 2.18, 3.6, 1.95, c.file ) );
                box( 0.85, 3.28, 0.07, 4, 0.12, 0.16, ink );
            } );
            display( 1, () => {
                box( -1.69, 0.7, -1.55, 1.15, 1.4, 0.76, ink );
                box( -1.69, 1.45, -1.55, 1.32, 0.11, 0.88, wood );
                if ( badge ) panel( badge, -1.69, 0.86, -1.16, 0.93, 0.93 );
            } );
            for ( const z of [ 0.26, 1.79 ] ) {
                for ( const x of [ -1.04, 0.36, 1.76 ] ) chair( x, z, 0, '#2b6994' );
            }
            plant( -2.4, 2.28 );
            break;
        case 'contact':
            west( () => display( 0, () => windowPane( 0, 4.09 ) ) );
            at( -2.48, 0, 0, Math.PI / 2, () => table( 4.15, 0.62, 0.76 ) );
            north( () => {
                shelf( -1.22, 2 );
                display( 2, () => framePrint( 1.61, 2.02, 1.7, 2.08, c.file ) );
            } );
            display( 1, () => desk( b.slides ) );
            plant( -2.25, 2.42, 1.03 );
            plant( 2.42, -2.18, 0.75 );
            break;
    }
}
