// A tube around a trefoil curve. Project each ring onto the page, then draw
// the mesh from back to front so the three crossings remain distinct.
export function drawKnot( canvas ) {
    const ctx = canvas.getContext( '2d' );
    if ( !ctx ) return;
    const { sin, cos, PI } = Math;
    const unit = ( v ) => v.map( ( x ) => x / Math.hypot( ...v ) );
    const cross = ( [ a, b, c ], [ x, y, z ] ) => [ b * z - c * y, c * x - a * z, a * y - b * x ];
    function rotate( [ x, y, z ] ) {
        const t = -0.48;
        const v = y * cos( t ) - z * sin( t );
        const w = y * sin( t ) + z * cos( t );
        const a = -0.24;
        return [ x * cos( a ) - v * sin( a ), x * sin( a ) + v * cos( a ), w ];
    }
    function ring( t ) {
        const center = rotate( [ sin( t ) + 2 * sin( 2 * t ), cos( t ) - 2 * cos( 2 * t ), -sin( 3 * t ) ] );
        const tangent = unit(
            rotate( [ cos( t ) + 4 * cos( 2 * t ), -sin( t ) + 4 * sin( 2 * t ), -3 * cos( 3 * t ) ] ),
        );
        const side = unit( cross( tangent, rotate( [ 0, 0, 1 ] ) ) );
        const up = cross( tangent, side );
        return Array.from( { length: 49 }, ( _, j ) => {
            const a = ( j * PI ) / 24;
            const normal = side.map( ( x, i ) => x * cos( a ) + up[ i ] * sin( a ) );
            const [ x, y, z ] = center.map( ( v, i ) => v + 0.69 * normal[ i ] );
            const light = -0.36 * normal[ 0 ] + 0.75 * normal[ 1 ] + 0.56 * normal[ 2 ];
            return { x, y, z, light, visible: normal[ 2 ] };
        } );
    }

    const rings = Array.from( { length: 241 }, ( _, i ) => ring( ( i * PI ) / 120 ) );
    const faces = [];
    for ( let i = 0; i < rings.length - 1; i++ ) {
        for ( let j = 0; j < rings[ i ].length - 1; j++ ) {
            const points = [ rings[ i ][ j ], rings[ i + 1 ][ j ], rings[ i + 1 ][ j + 1 ], rings[ i ][ j + 1 ] ];
            const mean = ( key ) => points.reduce( ( s, p ) => s + p[ key ], 0 ) / 4;
            if ( mean( 'visible' ) > -0.05 )
                faces.push( { points, depth: mean( 'z' ), light: mean( 'light' ) } );
        }
    }
    const xs = rings.flat().map( ( p ) => p.x );
    const ys = rings.flat().map( ( p ) => p.y );
    const midX = ( Math.min( ...xs ) + Math.max( ...xs ) ) / 2;
    const midY = ( Math.min( ...ys ) + Math.max( ...ys ) ) / 2;
    const scale = Math.min(
        490 / ( Math.max( ...xs ) - Math.min( ...xs ) ),
        382 / ( Math.max( ...ys ) - Math.min( ...ys ) ),
    );
    ctx.scale( canvas.width / 560, canvas.height / 440 );
    ctx.translate( 280, 220 );
    ctx.lineJoin = 'round';
    for ( const { points, light, depth } of faces.sort( ( a, b ) => a.depth - b.depth ) ) {
        const value = Math.max( 0, Math.min( 1, ( light + 0.79 ) / 1.79 + depth * 0.055 ) );
        ctx.fillStyle = `hsl(${218 - 17 * value} 82% ${25 + 70 * value}%)`;
        ctx.beginPath();
        for ( const p of points ) ctx.lineTo( ( p.x - midX ) * scale, ( midY - p.y ) * scale );
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 0.64;
        ctx.strokeStyle = 'rgba(9, 66, 148, .66)';
        ctx.stroke();
    }
}
