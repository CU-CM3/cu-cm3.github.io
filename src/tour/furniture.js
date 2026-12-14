// Coordinates are in room units. Each wall is six units wide and faces local +Z.
const ink = '#1c3956';
const frame = '#3d5363';
const oak = '#c88e59';
const maple = '#edc898';
const brass = '#e5b66a';
const white = '#fcf8ec';
const edges = [ -1, 1 ];

function skyline( ctx ) {
    const sky = ctx.createLinearGradient( 0, 0, 0, 512 );
    sky.addColorStop( 0, '#88c4f3' );
    sky.addColorStop( 0.6, '#f7fcff' );
    ctx.fillStyle = sky;
    ctx.fillRect( 0, 0, 512, 512 );
    // A stylized skyline behind the window mullions.
    for ( let row = 0; row < 3; row++ ) {
        for ( let j = 0; j < 14; j++ ) {
            const x = ( j - 1 ) * 44 + row * 15;
            const y = 240 + 65 * row + 54 * Math.cos( j * 34 + row * 3 );
            ctx.fillStyle = [ '#bdd7e8', '#96b9d3', '#709bb8' ][ row ];
            ctx.fillRect( x, y, 41, 320 );
            ctx.fillRect( x + 8, y - 10, 26, 15 );
            if ( j % 4 === 0 ) ctx.fillRect( x + 16, y - 32, 4, 25 );
            ctx.fillStyle = '#dcedf6';
            for ( let k = 0; k < 4; k++ ) {
                for ( let l = 0; l < 12; l++ ) ctx.fillRect( x + 5 + k * 9, y + 10 + l * 15, 4, 8 );
            }
        }
    }
}

function doorSign( ctx ) {
    ctx.fillStyle = ink;
    ctx.fillRect( 0, 0, 480, 128 );
    ctx.fillStyle = brass;
    for ( const x of [ 32, 68 ] ) {
        for ( const y of [ 32, 68 ] ) ctx.fillRect( x, y, 28, 28 );
    }
    ctx.font = 'bold 70px Georgia, serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = white;
    ctx.fillText( 'All rooms', 126, 69, 329 );
}

export function furniture( { box, at, cylinder, ring, sphere, print, panel, picture } ) {
    function framePrint( x, y, w, h, file, z = 0.05, contain ) {
        box( x, y, z, w + 0.12, h + 0.12, 0.1, frame );
        box( x, y, z + 0.05, w + 0.04, h + 0.04, 0.03, white );
        panel( picture( file, w / h, contain ), x, y, z + 0.067, w * 0.93, h * 0.93 );
    }

    function windowPane( x, width ) {
        const y = 2.05;
        const height = 2.4;
        box( x, y, 0.05, width + 0.16, height + 0.16, 0.1, white );
        panel( print( 512, 512, skyline ), x, y, 0.11, width, height );
        for ( const edge of edges ) {
            box( x + ( edge * width ) / 2, y, 0.14, 0.06, height, 0.09, frame );
            box( x, y + ( edge * height ) / 2, 0.14, width + 0.06, 0.06, 0.09, frame );
        }
        for ( let i = 1; i < Math.ceil( width ); i++ ) {
            box( x + width * ( i / Math.ceil( width ) - 0.5 ), y, 0.13, 0.045, height, 0.05, frame );
        }
        box( x, y + 0.52, 0.13, width, 0.05, 0.05, frame );
        box( x, 0.75, 0.16, width + 0.34, 0.12, 0.32, white );
    }

    function door( x ) {
        const walnut = '#855036';
        const cherry = '#b97446';
        // Casing, recessed door leaf and transom.
        box( x, 1.52, 0.085, 1.74, 3.04, 0.09, walnut );
        box( x, 1.28, 0.14, 1.47, 2.52, 0.06, cherry );
        box( x, 2.8, 0.14, 1.5, 0.37, 0.06, '#a4d7f1' );
        for ( const edge of edges ) {
            box( x + edge * 0.83, 1.54, 0.15, 0.14, 3.08, 0.18, white );
            box( x + edge * 0.26, 2.8, 0.19, 0.045, 0.38, 0.07, walnut );
        }
        box( x, 3.08, 0.15, 1.94, 0.14, 0.24, white );
        box( x, 3.17, 0.15, 2.03, 0.05, 0.28, oak );
        box( x, 2.58, 0.18, 1.53, 0.09, 0.11, walnut );
        box( x, 0.025, 0.2, 1.6, 0.05, 0.4, oak );
        for ( const [ y, height ] of [
            [ 1.82, 1.14 ],
            [ 0.65, 0.76 ],
        ] ) {
            box( x, y, 0.18, 1.15, height, 0.04, walnut );
            box( x, y, 0.21, 1.06, height - 0.09, 0.045, '#a76540' );
        }
        // Keep the plaque above the sculptures at the first quarter turn.
        box( x, 2.14, 0.245, 1.23, 0.37, 0.05, brass );
        panel( print( 480, 128, doorSign ), x, 2.14, 0.275, 1.15, 0.31 );
        box( x, 0.15, 0.18, 1.36, 0.15, 0.03, brass );
        box( x - 0.62, 1.16, 0.2, 0.115, 0.22, 0.09, ink );
        sphere( x - 0.62, 1.19, 0.29, 0.1, 0.1, 0.15, brass );
        box( x - 0.52, 1.19, 0.35, 0.26, 0.06, 0.065, brass );
    }

    function plant( x, z, size = 1 ) {
        at( x, 0, z, 0, () => {
            // The open rim surrounds the soil. Keep the soil above the pot's
            // top face and below the lip for every plant height.
            cylinder( 0, 0.295 * size, 0, 0.63, 0.59 * size, 0.63, white );
            ring( 0, 0.59 * size, 0, 0.66, size, 0.66, maple );
            cylinder( 0, 0.585 * size, 0, 0.59, 0.04 * size, 0.59, '#543f33' );
            const base = 0.56 * size;
            for ( let i = 0; i < 14; i++ ) {
                at( 0, 0, 0, i * 2.4, () => {
                    const spread = 0.11 + 0.022 * i;
                    const height = ( 1.65 - 0.055 * i ) * size;
                    const green = [ '#357867', '#6a9e63', '#205e56', '#91ae65' ][ i % 4 ];
                    // End each stem inside its leaf, including on the shorter plants.
                    const root = 0.2 * spread;
                    const rise = height - base;
                    const run = spread - root;
                    cylinder(
                        ( spread + root ) / 2,
                        ( height + base ) / 2,
                        0,
                        0.025,
                        Math.hypot( run, rise ),
                        0.025,
                        '#376457',
                        0,
                        -Math.atan2( run, rise ),
                    );
                    sphere( spread, height, 0, 0.15, 0.88 * size, 0.31, green, 0, -0.35 - 0.07 * i );
                } );
            }
        } );
    }

    function legs( width, height, depth ) {
        for ( const x of edges ) {
            for ( const z of edges ) {
                box(
                    x * ( width / 2 - 0.1 ),
                    height / 2,
                    z * ( depth / 2 - 0.1 ),
                    0.085,
                    height,
                    0.085,
                    frame,
                );
            }
        }
    }
    function table( width, height, depth ) {
        legs( width, height, depth );
        box( 0, height, 0, width, 0.11, depth, oak );
        box( 0, height + 0.06, 0, width, 0.04, depth, maple );
    }
    function chair( x, z, yaw, color = '#397eae' ) {
        at( x, 0, z, yaw, () => {
            legs( 0.73, 0.46, 0.73 );
            box( 0, 0.47, 0, 0.77, 0.14, 0.75, color );
            box( 0, 0.79, 0.32, 0.77, 0.63, 0.13, color );
            box( 0, 0.59, 0.397, 0.64, 0.05, 0.03, frame );
        } );
    }
    function books( x, y, z ) {
        for ( let i = 0; i < 3; i++ ) {
            at( x, y + i * 0.1, z, 0.16 * ( i - 1 ), () => {
                box( 0, 0.05, 0, 0.5, 0.1, 0.65, [ ink, '#af544b', '#458897' ][ i ] );
                box( 0.02, 0.05, 0.01, 0.47, 0.055, 0.64, white );
            } );
        }
    }
    function shelf( x, bays ) {
        const w = 1.44 * bays;
        box( x, 1.55, 0.065, w, 3.1, 0.13, '#75503d' );
        for ( let col = 0; col <= bays; col++ ) {
            box( x - w / 2 + col * 1.44, 1.55, 0.27, 0.08, 3.1, 0.54, oak );
        }
        for ( let row = 0; row <= 5; row++ ) {
            const y = 0.16 + row * 0.59;
            box( x, y, 0.28, w + 0.13, 0.08, 0.58, maple );
            if ( row === 5 ) break;
            for ( let col = 0; col < bays; col++ ) {
                const start = x - w / 2 + col * 1.44 + 0.14;
                const colors = [ '#164474', '#b75b43', '#e0bd73', '#52928a', '#ede4d4', '#547aa3' ];
                for ( let i = 0; i < 8; i++ ) {
                    const index = i + 7 * row + 11 * col;
                    const h = 0.39 + 0.08 * Math.cos( index * 11 );
                    const u = start + i * 0.165;
                    box( u, y + 0.04 + h / 2, 0.32, 0.15, h, 0.36, colors[ index % colors.length ] );
                    box( u, y + 0.1, 0.502, 0.12, 0.03, 0.01, brass );
                }
            }
        }
    }
    function desk( computer ) {
        at( 0.4, 0, 0.55, computer ? 0.08 : -0.18, () => {
            table( 3.2, 0.92, 1.25 );
            books( -1.05, 1, 0 );
            cylinder( 1.09, 1.035, -0.25, 0.36, 0.07, 0.36, ink );
            cylinder( 1.09, 1.37, -0.25, 0.045, 0.68, 0.045, brass );
            sphere( 1.09, 1.72, -0.25, 0.65, 0.35, 0.45, '#23695d' );
            cylinder( 1.09, 1.65, -0.25, 0.59, 0.1, 0.4, brass );
            if ( computer ) {
                box( 0, 1.025, -0.27, 0.54, 0.05, 0.32, frame );
                box( 0, 1.21, -0.31, 0.13, 0.36, 0.09, frame );
                box( 0, 1.7, -0.27, 1.5, 0.96, 0.1, ink );
                box( 0, 1.7, -0.33, 0.42, 0.33, 0.055, frame );
                panel( picture( computer, 1.6 ), 0, 1.7, -0.215, 1.41, 0.88 );
                box( 0, 1.04, 0.26, 0.85, 0.065, 0.3, white );
            } else {
                box( 0, 1.025, 0.07, 1.16, 0.05, 0.83, ink );
                for ( const side of edges ) {
                    box( side * 0.272, 1.105, 0.07, 0.54, 0.09, 0.78, white, 0, side * 0.15 );
                }
            }
            chair( 0.1, 0.95, 0.18, '#377785' );
        } );
    }
    function plinth() {
        cylinder( 0.3, 0.035, 0.3, 3.35, 0.07, 3.35, ink );
        cylinder( 0.3, 0.075, 0.3, 3, 0.025, 3, brass );
        cylinder( 0.3, 0.095, 0.3, 2.94, 0.025, 2.94, '#346190' );
        cylinder( 0.3, 0.45, 0.3, 1.55, 0.7, 1.55, white );
        cylinder( 0.3, 0.8, 0.3, 1.78, 0.09, 1.78, brass );
        cylinder( 0.3, 0.89, 0.3, 1.84, 0.12, 1.84, ink );
    }
    return { framePrint, windowPane, door, plant, table, chair, shelf, desk, plinth, books };
}
