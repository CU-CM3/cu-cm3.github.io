import { metal, stone } from './finishes.js';

const bronze = metal( '#465c70' );
const brass = metal( '#f5bd74' );
const ivory = '#fff9ed';
const limestone = stone( '#f7ebd6' );

// Separate the far skyline from the nearby roofs. Both layers stay behind
// the sash and move relative to one another when the visitor turns.
function city( ctx ) {
    const sky = ctx.createLinearGradient( 0, 0, 0, 704 );
    sky.addColorStop( 0, '#88c2ed' );
    sky.addColorStop( 0.55, '#ecf7fd' );
    sky.addColorStop( 1, '#afd5e3' );
    ctx.fillStyle = sky;
    ctx.fillRect( 0, 0, 512, 704 );
    ctx.fillStyle = '#ffffff89';
    for ( const [ x, y ] of [
        [ 103, 243 ],
        [ 424, 154 ],
        [ 328, 315 ],
    ] ) {
        for ( const [ dx, r ] of [
            [ -53, 29 ],
            [ -6, 52 ],
            [ 51, 32 ],
        ] ) {
            ctx.beginPath();
            ctx.ellipse( x + dx, y, r, r * 0.69, 0, Math.PI, 2 * Math.PI );
            ctx.fill();
        }
    }
    for ( let row = 0; row < 2; row++ ) {
        for ( let i = 0; i < 15; i++ ) {
            const x = ( i - 1 ) * 41 + row * 19;
            const w = 26 + ( ( i * 11 ) % 13 );
            const y = 365 + 63 * row + Math.round( 75 * Math.sin( 11 * i + row * 8 ) );
            ctx.fillStyle = row ? '#95b9cf' : '#c1d9e8';
            ctx.fillRect( x, y, w, 344 );
            ctx.fillRect( x + 3, y - 13, w - 6, 14 );
            if ( i % 4 === 2 ) {
                ctx.fillRect( x + 7, y - 29, w - 14, 20 );
                ctx.fillRect( x + 14, y - 81, 3, 56 );
            }
            ctx.fillStyle = '#41688a31';
            ctx.fillRect( x + w - 7, y, 7, 318 );
            ctx.fillStyle = '#ebf6fc98';
            for ( let k = 0; k < 3; k++ )
                for ( let j = 0; j < 13; j++ ) ctx.fillRect( x + 4 + k * 7, y + 8 + j * 13, 3, 7 );
        }
    }
    ctx.fillStyle = '#ffffff24';
    for ( const [ x, w ] of [
        [ 99, 58 ],
        [ 176, 14 ],
        [ 472, 32 ],
    ] ) {
        ctx.beginPath();
        ctx.moveTo( x, 0 );
        ctx.lineTo( x + w, 0 );
        ctx.lineTo( x + w - 209, 704 );
        ctx.lineTo( x - 209, 704 );
        ctx.fill();
    }
}

function tower( ctx ) {
    ctx.fillStyle = '#63798a';
    ctx.fillRect( 309, 389, 5, 67 );
    ctx.fillRect( 344, 389, 5, 67 );
    ctx.fillStyle = '#a08372';
    ctx.fillRect( 302, 359, 54, 60 );
    ctx.fillStyle = '#735f52';
    ctx.fillRect( 343, 359, 13, 60 );
    ctx.fillStyle = '#5e7485';
    ctx.beginPath();
    ctx.moveTo( 295, 359 );
    ctx.lineTo( 329, 329 );
    ctx.lineTo( 363, 359 );
    ctx.fill();
    for ( const y of [ 369, 396, 414 ] ) ctx.fillRect( 301, y, 56, 3 );
    roofs( ctx );
}

function courtyard( ctx ) {
    ctx.translate( 512, -135 );
    ctx.scale( -1, 1.32 );
    roofs( ctx );
}

function roofs( ctx ) {
    for ( const [ x, y, color ] of [
        [ -31, 486, '#b58368' ],
        [ 126, 534, '#d5b092' ],
        [ 239, 446, '#ac7c6c' ],
        [ 406, 496, '#bf9f82' ],
    ] ) {
        ctx.fillStyle = color;
        ctx.fillRect( x, y, 174, 280 );
        ctx.fillRect( x + 8, y - 27, 37, 28 );
        ctx.fillStyle = '#28446455';
        ctx.fillRect( x + 126, y, 48, 269 );
        ctx.fillRect( x, y, 174, 14 );
        ctx.fillStyle = '#f3e5ce';
        ctx.fillRect( x - 3, y - 7, 180, 8 );
        for ( let i = 0; i < 6; i++ ) {
            for ( let j = 0; j < 5; j++ ) {
                const left = x + 12 + i * 26;
                const top = y + 24 + j * 43;
                ctx.fillStyle = i < 4 ? '#6b8695' : '#506476';
                ctx.fillRect( left, top, 16, 28 );
                ctx.fillStyle = '#dfe8de';
                ctx.fillRect( left - 2, top + 27, 20, 4 );
                ctx.fillRect( left, top + 10, 16, 2 );
            }
        }
    }
    for ( let i = 0; i < 29; i++ ) {
        const x = ( i % 10 ) * 59 - 11;
        const y = 615 + 58 * Math.floor( i / 10 ) - 74 * Math.cos( i * 1.18 );
        for ( let j = 0; j < 17; j++ ) {
            ctx.fillStyle = [ '#669481', '#73a177', '#93ba76', '#aec883' ][ Math.floor( j / 5 ) ];
            ctx.beginPath();
            ctx.arc( x + 36 * Math.cos( j * 7 ), y - j * 2 + 16 * Math.sin( j * 4 ), 25, 0, 2 * Math.PI );
            ctx.fill();
        }
    }
    ctx.fillStyle = '#a1cbe529';
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillRect( 0, 0, 512, 704 );
}

export function windowFrame(
    { at, box, bevel, sphere, stem, panel, print, sunlight },
    x,
    width,
    slope,
) {
    const y = 2.05;
    const height = 2.4;
    const columns = Math.ceil( width );
    if ( slope !== undefined ) sunlight( x, y, 0.14, width, height, slope, columns );
    box( x, y, 0.01, width + 0.171, height + 0.184, 0.02, ivory );
    panel( print( 512, 704, city, false, true ), x, y, 0.023, width, height );
    const foreground = print( 512, 704, slope === undefined ? courtyard : tower, false, true );
    foreground.alphaTest = 0.46;
    panel( foreground, x, y, 0.082, width, height );
    for ( const side of [ -1, 1 ] ) {
        const jamb = x + ( side * width ) / 2;
        const rail = y + ( side * height ) / 2;
        bevel( jamb + side * 0.057, y, 0.096, 0.06, height + 0.121, 0.171, ivory );
        box( jamb, y, 0.103, 0.062, height - 0.061, 0.17, bronze );
        box( x, rail, 0.103, width + 0.062, 0.061, 0.171, bronze );
        box( jamb + side * 0.038, y, 0.187, 0.019, height + 0.079, 0.022, brass );
    }
    for ( let i = 1; i < columns; i++ )
        box( x + width * ( i / columns - 0.5 ), y, 0.137, 0.045, height - 0.06, 0.067, bronze );
    box( x, y + 0.52, 0.143, width - 0.06, 0.05, 0.081, bronze );
    bevel( x, 0.76, 0.159, width + 0.34, 0.12, 0.32, limestone );
    bevel( x, 0.666, 0.088, width + 0.165, 0.068, 0.178, ivory );
    bevel( x, 2.57, 0.193, 0.202, 0.071, 0.045, brass );
    sphere( x, 2.57, 0.225, 0.056, 0.062, 0.063, bronze );
    stem( [ x, 2.57, 0.239 ], [ x + 0.096, 2.608, 0.239 ], 0.027, brass );
    if ( columns !== 3 ) return;
    // The cords pass through each tilted slat and terminate at the bottom rail.
    for ( let i = 0; i < 4; i++ ) {
        at(
            x,
            3.251 - i * 0.067,
            0.277,
            0,
            () => bevel( 0, 0, 0, width + 0.097, 0.028, 0.157, ivory ),
            1,
            0.22,
        );
    }
    for ( const dx of [ -0.947, 0.947 ] )
        stem( [ x + dx, 3.304, 0.283 ], [ x + dx, 3.045, 0.283 ], 0.012, '#897d69' );
    bevel( x, 3.308, 0.177, width + 0.145, 0.08, 0.362, ivory );
    stem( [ x - 1.03, 3.291, 0.317 ], [ x - 1.03, 2.43, 0.317 ], 0.013, ivory );
    sphere( x - 1.03, 2.418, 0.317, 0.064, 0.097, 0.064, brass );
}
