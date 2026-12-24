import { arm, lengthCm, stepTime } from './pendulum.js';

export const boardWidth = 1024;
export const boardHeight = Math.round( ( boardWidth * 1.85 ) / 2.72 );
const grid = 71;
const x0 = 710;
const y0 = 193 - 3 * grid;
const px = ( grid / 10 ) * ( lengthCm / arm );
const graphLeft = 40;
const graphWidth = 290;

// Read the same samples that produced the curves. At a crossing, prefer
// the most recent pass. The trace can extend behind the slider's left end.
export function boardTick( x, y, track, comparing ) {
    const { start, first, end } = track;
    if (
        x >= graphLeft - 12 &&
        x <= graphLeft + graphWidth + 12 &&
        y >= 211 &&
        y <= 608 &&
        ( comparing || y <= 386 || y >= 433 )
    ) {
        const time = start + ( ( x - graphLeft ) / graphWidth ) * ( end - start );
        return Math.max( start, first, Math.min( end, Math.round( time ) ) );
    }
    if ( x < x0 - 4.5 * grid || y < y0 + 2.5 * grid ) return;
    let tick;
    let best = 35 ** 2;
    const distance = ( point ) => ( x0 + point.x * px - x ) ** 2 + ( y0 - point.y * px - y ) ** 2;
    for ( let i = end; i >= Math.max( start, first ); i-- ) {
        const point = track.at( i );
        const d = comparing ? Math.min( distance( point ), distance( point.other ) ) : distance( point );
        if ( d < best ) {
            best = d;
            tick = i;
        }
    }
    return tick;
}

const goldPath = '#ffcc6d';
const tealPath = '#77f6e0';
const degrees = ( angle ) => Math.round( ( angle * 180 ) / Math.PI );

// These plots share the same three-second interval as the path on the
// right. With two releases, plot the distance between the lower weights.
function readings( ctx, track, comparing ) {
    const { start, tick, end } = track;
    const x = ( i ) => graphLeft + ( ( i - start ) / ( end - start ) ) * graphWidth;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    function graph( name, value, y, height, measure, color ) {
        const py = ( i ) => y + height * ( 1 - measure( track.at( i ) ) );
        ctx.fillStyle = '#d1eee7';
        ctx.font = 'italic 42px Georgia,serif';
        ctx.fillText( name, 40, y - 20 );
        ctx.textAlign = 'right';
        ctx.fillStyle = color;
        ctx.font = 'bold 42px Georgia,serif';
        ctx.fillText( value, 330, y - 20 );
        ctx.textAlign = 'left';
        ctx.beginPath();
        ctx.rect( graphLeft, y, graphWidth, height );
        ctx.moveTo( 40, y + height / 2 );
        ctx.lineTo( 330, y + height / 2 );
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = '#c0e7df55';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo( x( tick ), y );
        ctx.lineTo( x( tick ), y + height );
        ctx.strokeStyle = '#eafff6aa';
        ctx.stroke();
        function curve( from, to, ink ) {
            ctx.beginPath();
            for ( let i = from; i < to; i += 6 ) ctx.lineTo( x( i ), py( i ) );
            ctx.lineTo( x( to ), py( to ) );
            ctx.lineWidth = 6;
            ctx.strokeStyle = ink;
            ctx.stroke();
        }
        curve( tick, end, '#75c0bf' );
        curve( start, tick, color );
        ctx.beginPath();
        ctx.arc( x( tick ), py( tick ), 11, 0, 2 * Math.PI );
        ctx.fill();
    }
    if ( comparing ) {
        graph( 'Gap', track.at().gap.toFixed( 1 ) + ' cm', 227, 365, ( p ) => p.gap / 80, tealPath );
        ctx.fillStyle = '#b7dad2';
        ctx.font = '26px Georgia,serif';
        for ( const n of [ 0, 40, 80 ] ) ctx.fillText( String( n ), 339, 601 - ( n * 365 ) / 80 );
    } else {
        const angle = ( i ) => degrees( track.at().state[ i ] ) + '°';
        graph( 'θ₁', angle( 0 ), 227, 143, ( p ) => 0.5 + p.state[ 0 ] / Math.PI, goldPath );
        graph( 'θ₂', angle( 1 ), 449, 143, ( p ) => 0.5 + p.state[ 1 ] / Math.PI, goldPath );
    }
    ctx.fillStyle = '#b7dad2';
    ctx.font = '32px Georgia,serif';
    ctx.textAlign = 'center';
    const seconds = ( i ) => ( i * stepTime ).toFixed( 2 );
    ctx.fillText( seconds( start ) + ' – ' + seconds( end ) + ' s', 185, 640, 292 );
    ctx.restore();
}

export function trajectory( ctx, track, comparing ) {
    const { width: w, height: h } = ctx.canvas;
    // Plot in centimeters to the right of the stand so the post cannot
    // cover the trace in the exhibit view. Each square is 10 cm across.
    ctx.fillStyle = '#113f43';
    ctx.fillRect( 0, 0, w, h );
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ffffff1c';
    ctx.beginPath();
    for ( let x = x0 - 9 * grid; x < w; x += grid ) {
        ctx.moveTo( x, 0 );
        ctx.lineTo( x, h );
    }
    for ( let y = y0 + grid; y < h; y += grid ) {
        ctx.moveTo( 0, y );
        ctx.lineTo( w, y );
    }
    ctx.stroke();
    ctx.fillStyle = '#b7dad2';
    ctx.font = 'italic 43px Georgia,serif';
    ctx.fillText( 'x = ℓ (sin θ₁ + sin θ₂)', 36, 62 );
    ctx.fillText( 'y = −ℓ (cos θ₁ + cos θ₂)', 36, 116 );
    ctx.fillStyle = '#ffcf7b';
    ctx.font = 'bold 40px Georgia,serif';
    ctx.fillText( 'ℓ = ' + lengthCm + ' cm', 764, 62 );
    ctx.font = '39px Georgia,serif';
    ctx.fillText( 't = ' + ( track.tick * stepTime ).toFixed( 3 ) + ' s', 764, 116, 230 );
    readings( ctx, track, comparing );
    ctx.save();
    ctx.translate( x0, y0 );
    ctx.beginPath();
    ctx.strokeStyle = '#c0e7df55';
    ctx.lineWidth = 2.4;
    ctx.rect( -4 * grid, 3 * grid, 8 * grid, 6.5 * grid );
    ctx.moveTo( 0, 3 * grid );
    ctx.lineTo( 0, 9.5 * grid );
    ctx.stroke();
    ctx.fillStyle = '#b7dad2';
    ctx.textAlign = 'center';
    ctx.font = '28px Georgia,serif';
    for ( const x of [ -2, 0, 2 ] ) ctx.fillText( String( x * 10 ), x * grid, 3 * grid - 13 );
    ctx.fillText( 'cm', 3.55 * grid, 3 * grid - 13 );
    ctx.textAlign = 'right';
    for ( const y of [ 3, 5, 7, 9 ] ) ctx.fillText( '−' + y * 10, -4 * grid - 12, y * grid + 10 );
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    function path( start, end, color, thickness, other = false ) {
        if ( start === end ) return;
        const point = ( i ) => ( other ? track.at( i ).other : track.at( i ) );
        ctx.beginPath();
        for ( let n = start; n < end; n += 3 ) {
            const { x, y } = point( n );
            ctx.lineTo( x * px, -y * px );
        }
        const { x, y } = point( end );
        ctx.lineTo( x * px, -y * px );
        ctx.lineWidth = thickness;
        ctx.strokeStyle = color;
        ctx.stroke();
    }
    path( track.tick, track.end, comparing ? '#ffcc6d99' : '#72dfd7', 5 );
    path( track.start, track.tick, goldPath, 7 );
    const { x, y, other } = track.at();
    if ( comparing ) {
        ctx.save();
        ctx.setLineDash( [ 15, 14 ] );
        path( track.tick, track.end, '#77f6e099', 5, true );
        path( track.start, track.tick, tealPath, 7, true );
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo( x * px, -y * px );
        ctx.lineTo( other.x * px, -other.y * px );
        ctx.strokeStyle = '#eafff6b0';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc( other.x * px, -other.y * px, 21, 0, 2 * Math.PI );
        ctx.fillStyle = '#113f43';
        ctx.fill();
        ctx.strokeStyle = tealPath;
        ctx.lineWidth = 7;
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc( x * px, -y * px, 14, 0, 2 * Math.PI );
    ctx.fillStyle = '#ffb538';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fffae7';
    ctx.stroke();
    ctx.restore();
}
