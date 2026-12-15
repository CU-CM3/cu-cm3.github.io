import { dot } from './sphere-mesh.js';

// A tube can hide itself. Keep the closest depth and cell at each pixel.
// Reuse the same drawing buffers until the canvas changes size.
const buffers = new WeakMap();
function frameBuffer( ctx, scale ) {
    const size = ctx.canvas.width;
    let frame = buffers.get( ctx );
    if ( frame?.size !== size ) {
        frame = {
            size,
            scale,
            center: ( size - 1 ) / 2,
            image: ctx.createImageData( size, size ),
            depth: new Float32Array( size * size ),
            ids: new Int16Array( size * size ),
            left: new Float32Array( size * 3 ),
            right: new Float32Array( size * 3 ),
            cellAt( x, y ) {
                if ( Math.abs( x ) > 1 || Math.abs( y ) > 1 ) return -1;
                const col = Math.round( this.center + x * scale );
                const row = Math.round( this.center - y * scale );
                return this.ids[ col + row * size ];
            },
        };
        buffers.set( ctx, frame );
    }
    frame.depth.fill( -Infinity );
    frame.image.data.fill( 0 );
    frame.ids.fill( -1 );
    return frame;
}

// Project a convex patch. Its boundary runs down the left and up the right.
// Interpolate position, depth and illumination along both sides.
function rasterize( frame, axes, light, { points, index, normals }, color ) {
    const { size, center, scale, left, right } = frame;
    let top = size,
        bottom = 0;
    let x, y, z, shade;
    for ( let i = -1; i < points.length; i++ ) {
        const p = points.at( i );
        const u = center + scale * dot( axes[ 0 ], p );
        const v = center - scale * dot( axes[ 1 ], p );
        const w = dot( axes[ 2 ], p );
        const value = 0.32 + dot( normals.at( i ), light );
        if ( i >= 0 && v !== y ) {
            const side = y < v ? left : right;
            const start = Math.ceil( Math.min( y, v ) );
            const end = Math.ceil( Math.max( y, v ) );
            top = Math.min( top, start );
            bottom = Math.max( bottom, end );
            for ( let row = start; row < end; row++ ) {
                const t = ( row - y ) / ( v - y );
                side[ 3 * row ] = x + t * ( u - x );
                side[ 3 * row + 1 ] = z + t * ( w - z );
                side[ 3 * row + 2 ] = shade + t * ( value - shade );
            }
        }
        x = u;
        y = v;
        z = w;
        shade = value;
    }
    fillRows( frame, top, bottom, index, color );
}

function fillRows( { size, left, right, depth, ids, image }, top, bottom, index, color ) {
    const pixels = image.data;
    for ( let row = top; row < bottom; row++ ) {
        const k = 3 * row;
        const start = Math.ceil( left[ k ] );
        const end = Math.ceil( right[ k ] );
        const width = right[ k ] - left[ k ];
        for ( let col = start; col < end; col++ ) {
            const i = row * size + col;
            const t = ( col - left[ k ] ) / width;
            const z = left[ k + 1 ] + t * ( right[ k + 1 ] - left[ k + 1 ] );
            if ( depth[ i ] >= z ) continue;
            depth[ i ] = z;
            ids[ i ] = index;
            const light = left[ k + 2 ] + t * ( right[ k + 2 ] - left[ k + 2 ] );
            const brightness = Math.max( 0, Math.min( 1, light ) );
            if ( color ) {
                const shadow = ( 1 - brightness ) * 0.25;
                pixels[ 4 * i ] = color[ 0 ] + ( 9 - color[ 0 ] ) * shadow;
                pixels[ 4 * i + 1 ] = color[ 1 ] + ( 55 - color[ 1 ] ) * shadow;
                pixels[ 4 * i + 2 ] = color[ 2 ] + ( 110 - color[ 2 ] ) * shadow;
            } else {
                pixels[ 4 * i ] = 32 + 211 * brightness;
                pixels[ 4 * i + 1 ] = 85 + 166 * brightness;
                pixels[ 4 * i + 2 ] = 147 + 108 * brightness;
            }
            pixels[ 4 * i + 3 ] = 255;
        }
    }
}

const hoverColor = [ 74, 166, 237 ];
export function rasterSurface( { ctx, axes, scale, selection, active }, faces ) {
    const frame = frameBuffer( ctx, scale );
    const light = axes[ 0 ].map( ( x, i ) => -0.255 * x + 0.355 * axes[ 1 ][ i ] + 0.517 * axes[ 2 ][ i ] );
    for ( const { pieces } of faces ) {
        for ( const piece of pieces ) {
            const color = selection
                ? selection.colors[ selection.distances[ piece.index ] ].rgb
                : active === piece.index
                  ? hoverColor
                  : null;
            rasterize( frame, axes, light, piece, color );
        }
    }
    ctx.putImageData( frame.image, 0, 0 );
    return frame;
}

// The generator can be hidden while most of its cell is still visible.
// Sample the visible part of each cell to center its number on the screen.
export function cellCenters( { ids, size, scale, center }, sites ) {
    const sums = sites.map( () => ( { x: 0, y: 0, count: 0 } ) );
    const stride = Math.max( 1, Math.round( size / 200 ) );
    for ( let row = 0; row < size; row += stride ) {
        for ( let col = 0; col < size; col += stride ) {
            const index = ids[ row * size + col ];
            if ( index < 0 ) continue;
            const sum = sums[ index ];
            sum.x += col - center;
            sum.y += center - row;
            sum.count++;
        }
    }
    return sums.map( ( { x, y, count } ) =>
        count ? [ x / ( scale * count ), y / ( scale * count ) ] : null,
    );
}

// Clip a segment at the near side of the tube. A boundary is visible if at
// least one of the four surrounding pixels lies on or behind it.
export function traceVisibleEdge( path, { scale, center, depth, size }, axes, a, b ) {
    const x = dot( axes[ 0 ], a ),
        y = -dot( axes[ 1 ], a ),
        z = dot( axes[ 2 ], a );
    const dx = dot( axes[ 0 ], b ) - x,
        dy = -dot( axes[ 1 ], b ) - y,
        dz = dot( axes[ 2 ], b ) - z;
    const steps = Math.max( 1, Math.ceil( scale * Math.max( Math.abs( dx ), Math.abs( dy ) ) ) );
    let drawing = false;
    for ( let step = 0; step < steps; step++ ) {
        const t = ( step + 0.5 ) / steps;
        const i =
            Math.floor( center + scale * ( x + t * dx ) ) +
            size * Math.floor( center + scale * ( y + t * dy ) );
        const nearest = Math.min( depth[ i ], depth[ i + 1 ], depth[ i + size ], depth[ i + size + 1 ] );
        const visible = nearest < z + t * dz + 1e-5;
        if ( visible === drawing ) continue;
        const u = x + ( step / steps ) * dx;
        const v = y + ( step / steps ) * dy;
        if ( visible ) path.moveTo( u, v );
        else path.lineTo( u, v );
        drawing = visible;
    }
    if ( drawing ) path.lineTo( x + dx, y + dy );
}
