import { CircleGeometry } from 'three';
import { cloth } from './finishes.js';

// Weave the ground, border and motifs on a single surface. The carpet
// has a bound edge, but the stitches do not cast separate shadows.
const ocher = '#ebc285';
const linen = '#f8e4bd';
const ink = '#284e70';

function diamond( ctx, x, y, r, color ) {
    ctx.save();
    ctx.translate( x, y );
    ctx.rotate( Math.PI / 4 );
    ctx.fillStyle = color;
    ctx.fillRect( -r, -r, 2 * r, 2 * r );
    ctx.restore();
}

function squareBorder( ctx, w, h ) {
    for ( const inset of [ 10, 17, 50, 56 ] ) {
        ctx.strokeStyle = inset < 30 ? ocher : linen;
        ctx.lineWidth = inset === 17 ? 4 : 2;
        ctx.strokeRect( inset, inset, w - 2 * inset, h - 2 * inset );
    }
    for ( const side of [ -1, 1 ] ) {
        const x = w / 2 + side * ( w / 2 - 34 );
        const y = h / 2 + side * ( h / 2 - 34 );
        for ( let i = 0; i <= 20; i++ ) {
            const t = i / 20;
            diamond( ctx, 34 + t * ( w - 68 ), y, i % 2 ? 4 : 7, i % 2 ? ocher : linen );
        }
        for ( let i = 1; i < 16; i++ )
            diamond( ctx, x, 34 + ( i * ( h - 68 ) ) / 16, i % 2 ? 4 : 7, i % 2 ? ocher : linen );
    }
}

function roundBorder( ctx, w ) {
    ctx.translate( w / 2, w / 2 );
    for ( const [ r, line, color ] of [
        [ 375, 4, ocher ],
        [ 367, 2, linen ],
        [ 319, 3, linen ],
        [ 310, 6, ocher ],
        [ 238, 2, '#c98263' ],
    ] ) {
        ctx.beginPath();
        ctx.arc( 0, 0, r, 0, 2 * Math.PI );
        ctx.strokeStyle = color;
        ctx.lineWidth = line;
        ctx.stroke();
    }
    for ( let i = 0; i < 48; i++ ) {
        if ( i % 2 ) {
            diamond( ctx, 0, 343, 11, linen );
            diamond( ctx, 0, 343, 6, ink );
        } else {
            diamond( ctx, 0, 343, 6, ocher );
            for ( const x of [ -12, 12 ] ) diamond( ctx, x, 343, 3, linen );
        }
        ctx.rotate( Math.PI / 24 );
    }
}

function weave( ctx, color, border ) {
    const { width, height } = ctx.canvas;
    ctx.fillStyle = color;
    ctx.fillRect( 0, 0, width, height );
    ctx.save();
    border( ctx, width, height );
    ctx.restore();
    for ( const light of [ false, true ] ) {
        ctx.fillStyle = light ? '#ffe6c714' : '#2419381c';
        for ( let i = 0; i < width; i += 3 ) ctx.fillRect( i + Number( light ), 0, 1, height );
        for ( let i = 0; i < height; i += 4 ) ctx.fillRect( 0, i + Number( light ), width, 1 );
    }
}

export function rug( { box, cylinder, panel, print, own }, round = false ) {
    const color = round ? '#984d47' : '#284e7c';
    const width = round ? 4.74 : 4.36;
    const depth = round ? width : 3.281;
    const thickness = round ? 0.032 : 0.028;
    const surface = round ? own( new CircleGeometry( 0.5, 64 ) ) : undefined;
    const material = print( 768, round ? 768 : 576, ( ctx ) =>
        weave( ctx, color, round ? roundBorder : squareBorder ),
    );
    const base = round ? cylinder : box;
    base( 0, ( thickness - 0.002 ) / 2, 0, width, thickness - 0.002, depth, cloth( color ) );
    panel( material, 0, thickness, 0, width, depth, true, surface );
}
