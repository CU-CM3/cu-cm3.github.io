import { traceVisibleEdge, cellCenters, rasterSurface } from './surface-raster.js';
import { defaultCellCount, dot } from './sphere-mesh.js';
import { nearestCell } from './voronoi-mesh.js';

// Consecutive visible arcs meet at a vertex. A gap between them lies on the horizon.
function joinBoundary( ctx, contour, x, y ) {
    if ( !contour.last ) {
        contour.first = [ x, y ];
        ctx.moveTo( x, y );
        return;
    }
    const [ a, b ] = contour.last;
    if ( Math.hypot( x - a, y - b ) < 1e-8 ) return;
    const start = Math.atan2( b, a );
    const end = Math.atan2( y, x );
    ctx.arc( 0, 0, 1, start, end, Math.sin( end - start ) < 0 );
}

function traceBoundary( ctx, axes, edge, contour, reverse ) {
    const mz = dot( axes[ 2 ], edge.m );
    const dz = dot( axes[ 2 ], edge.d );
    let { from, to } = edge;
    // Clip the rotated arc at the visible hemisphere before orthographic projection.
    if ( dz > 0 ) from = Math.max( from, -mz / dz );
    else if ( dz < 0 ) to = Math.min( to, -mz / dz );
    else if ( mz < 0 ) return;
    if ( from >= to ) return;
    if ( reverse ) [ from, to ] = [ to, from ];
    const mx = dot( axes[ 0 ], edge.m );
    const my = dot( axes[ 1 ], edge.m );
    const dx = dot( axes[ 0 ], edge.d );
    const dy = dot( axes[ 1 ], edge.d );
    for ( let step = 0; step <= 6; step++ ) {
        const t = from + ( ( to - from ) * step ) / 6;
        // m and d are orthogonal unit vectors. No temporary 3D point is needed.
        const length = Math.sqrt( 1 + t * t );
        const x = ( mx + t * dx ) / length;
        const y = ( my + t * dy ) / length;
        if ( step === 0 && contour ) joinBoundary( ctx, contour, x, -y );
        else if ( step === 0 ) ctx.moveTo( x, -y );
        else ctx.lineTo( x, -y );
        if ( contour && step === 6 ) contour.last = [ x, -y ];
    }
}

// Only emphasize the outer boundary of a shortest path. Its individual cells
// keep the original colors and step numbers, including during rotation.
function border( { outlines, marked, preview, selection, band }, i, j ) {
    if ( marked.has( i ) !== marked.has( j ) ) return outlines.marked;
    if ( i === preview || j === preview ) return outlines.preview;
    if ( band !== null && ( selection.distances[ i ] === band ) !== ( selection.distances[ j ] === band ) ) {
        return outlines.preview;
    }
    return outlines.grid;
}

function strokeBorders( { ctx, outlines, radius, fontSize }, centers ) {
    ctx.lineCap = 'round';
    // A crease can run through a single cell. Give it a fine highlight
    // instead of the dark stroke used for shared cell boundaries.
    ctx.save();
    if ( centers ) {
        // A cell on a round rim can have its number directly over the fold.
        // Leave a small gap in the highlight behind each label.
        const size = fontSize / radius;
        ctx.beginPath();
        ctx.rect( -1, -1, 2, 2 );
        for ( const point of centers ) {
            if ( point ) ctx.rect( point[ 0 ] - 0.75 * size, -point[ 1 ] - size / 2, 1.5 * size, size );
        }
        ctx.clip( 'evenodd' );
    }
    ctx.strokeStyle = '#ffffff80';
    ctx.lineWidth = 0.85 / radius;
    ctx.stroke( outlines.creases );
    ctx.restore();
    ctx.stroke( outlines.grid );
    ctx.lineWidth = 4 / radius;
    ctx.strokeStyle = '#fff';
    ctx.stroke( outlines.marked );
    ctx.lineWidth = 2 / radius;
    ctx.strokeStyle = '#102f56';
    ctx.stroke( outlines.marked );
    ctx.lineWidth = 3 / radius;
    ctx.stroke( outlines.preview );
    ctx.lineWidth = 1.5 / radius;
    ctx.strokeStyle = '#fff';
    ctx.stroke( outlines.preview );
}

function traceCell( ctx, axes, outline ) {
    const contour = {};
    ctx.beginPath();
    for ( const { edge, reverse } of outline ) traceBoundary( ctx, axes, edge, contour, reverse );
    if ( !contour.first ) return false;
    joinBoundary( ctx, contour, ...contour.first );
    ctx.closePath();
    return true;
}

function drawSphere( view, mesh ) {
    const { ctx, axes, active, selection } = view;
    const { outlines, edges, topology } = mesh;
    ctx.beginPath();
    ctx.arc( 0, 0, 1, 0, 2 * Math.PI );
    ctx.clip();
    const light = ctx.createRadialGradient( -0.47, -0.46, 0, -0.18, -0.2, 1.25 );
    if ( selection ) {
        outlines.forEach( ( outline, i ) => {
            if ( !traceCell( ctx, axes, outline ) ) return;
            ctx.fillStyle = selection.colors[ selection.distances[ i ] ].fill;
            ctx.fill();
        } );
        // Keep enough contrast for white labels over the blue distance bands.
        light.addColorStop( 0, '#ffffff09' );
        light.addColorStop( 0.5, '#ffffff00' );
        light.addColorStop( 1, '#0a39681f' );
    } else {
        light.addColorStop( 0, '#f3fbff' );
        light.addColorStop( 0.45, '#c4e4fb' );
        light.addColorStop( 0.8, '#77b3e2' );
        light.addColorStop( 1, '#3473a8' );
    }
    ctx.fillStyle = light;
    ctx.fillRect( -1, -1, 2, 2 );
    const rim = ctx.createRadialGradient( 0, 0, 0.68, 0, 0, 1 );
    rim.addColorStop( 0, 'rgba(18, 65, 117, 0)' );
    rim.addColorStop( 1, 'rgba(18, 65, 117, 0.2)' );
    ctx.beginPath();
    ctx.arc( 0, 0, 1, 0, 2 * Math.PI );
    ctx.fillStyle = rim;
    ctx.fill();
    ctx.stroke();
    if ( !selection && active !== null && traceCell( ctx, axes, outlines[ active ] ) ) {
        ctx.fillStyle = '#388fdb66';
        ctx.fill();
    }
    edges.forEach( ( edge, k ) => {
        const [ i, j ] = topology[ k ];
        traceBoundary( border( view, i, j ), axes, edge );
    } );
    strokeBorders( view );
    drawCurvedSites( view, mesh );
}

function tracePolygon( ctx, axes, points ) {
    ctx.beginPath();
    for ( const p of points ) ctx.lineTo( dot( axes[ 0 ], p ), -dot( axes[ 1 ], p ) );
    ctx.closePath();
}

function drawSolid( view, { sites, faces, siteFaces } ) {
    const { ctx, axes, selection, active } = view;
    const visible = faces.filter( ( face ) => dot( axes[ 2 ], face.normal ) > 0 );
    const labels = [];
    const shade = ctx.createLinearGradient( -0.6, -0.7, 0.6, 0.7 );
    shade.addColorStop( 0, '#f3fbff' );
    shade.addColorStop( 1, '#8fc6ef' );
    for ( const { normal, corners, pieces, edges, sides } of visible ) {
        const nx = dot( axes[ 0 ], normal );
        const ny = dot( axes[ 1 ], normal );
        const depth = dot( axes[ 2 ], normal );
        const light = Math.max( 0, -0.48 * nx + 0.67 * ny + 0.56 * depth );
        tracePolygon( ctx, axes, corners );
        ctx.fillStyle = shade;
        ctx.fill();
        for ( const { index, points } of pieces ) {
            if ( !selection && index !== active ) continue;
            tracePolygon( ctx, axes, points );
            ctx.fillStyle = selection
                ? selection.colors[ selection.distances[ index ] ].fill
                : '#388fdb66';
            ctx.fill();
            // A cell can straddle a crease. Label the part with the most room.
            if ( selection ) {
                const label = labelPosition( view, points, index );
                if ( label && ( !labels[ index ] || label.room > labels[ index ].room ) ) {
                    labels[ index ] = label;
                }
            }
        }
        tracePolygon( ctx, axes, corners );
        ctx.fillStyle = `rgba(9, 55, 110, ${( 1 - light ) * ( selection ? 0.24 : 0.46 )})`;
        ctx.fill();
        for ( let k = 0; k < corners.length; k++ ) {
            const front = dot( axes[ 2 ], sides[ k ].adjacent ) > 0;
            const path = front ? view.outlines.creases : view.outlines.grid;
            const a = corners[ k ],
                b = corners[ ( k + 1 ) % corners.length ];
            path.moveTo( dot( axes[ 0 ], a ), -dot( axes[ 1 ], a ) );
            path.lineTo( dot( axes[ 0 ], b ), -dot( axes[ 1 ], b ) );
        }
        for ( const { a, b, i, j } of edges ) {
            const path = border( view, i, j );
            path.moveTo( dot( axes[ 0 ], a ), -dot( axes[ 1 ], a ) );
            path.lineTo( dot( axes[ 0 ], b ), -dot( axes[ 1 ], b ) );
        }
    }
    strokeBorders( view );
    sites.forEach( ( site, i ) => {
        if ( labels[ i ] ) return drawLabel( view, i, labels[ i ] );
        const depth = dot( axes[ 2 ], siteFaces[ i ].normal );
        if ( depth > 0 ) drawDot( view, site, depth, i );
    } );
}

function drawCurvedSurface( view, mesh ) {
    const { axes } = view;
    const visible = mesh.faces.filter( ( face ) => dot( face.normal, axes[ 2 ] ) > 0 );
    const frame = rasterSurface( view, visible );
    const centers = view.selection ? cellCenters( frame, mesh.sites ) : null;
    let hasRim = false;
    for ( const { corners, adjacent, edges, normal } of visible ) {
        for ( const { a, b, i, j } of edges ) {
            traceVisibleEdge( border( view, i, j ), frame, axes, a, b );
        }
        for ( let k = 0; k < corners.length; k++ ) {
            const rim = Math.abs( normal[ 2 ] ) === 1 && Math.abs( adjacent[ k ][ 2 ] ) !== 1;
            const silhouette = dot( axes[ 2 ], adjacent[ k ] ) <= 0;
            if ( rim && !silhouette ) hasRim = true;
            if ( silhouette || rim ) {
                traceVisibleEdge(
                    silhouette ? view.outlines.grid : view.outlines.creases,
                    frame,
                    axes,
                    corners[ k ],
                    corners[ ( k + 1 ) % corners.length ],
                );
            }
        }
    }
    strokeBorders( view, hasRim && centers );
    drawCurvedSites( view, mesh, frame, centers );
}

// Check the bounding box of the text against every edge of a projected polygon.
function labelPosition( { axes, selection, fontSize, radius }, polygon, index ) {
    const points = polygon.map( ( point ) => [ dot( axes[ 0 ], point ), -dot( axes[ 1 ], point ) ] );
    const x = points.reduce( ( sum, p ) => sum + p[ 0 ], 0 ) / points.length;
    const y = points.reduce( ( sum, p ) => sum + p[ 1 ], 0 ) / points.length;
    const size = fontSize / radius;
    const halfWidth = ( selection.distances[ index ] >= 10 ? 0.75 : 0.4 ) * size;
    const halfHeight = 0.5 * size;
    let room = Infinity;
    let [ a, b ] = points.at( -1 );
    for ( const [ u, v ] of points ) {
        const dx = u - a;
        const dy = v - b;
        const clearance = Math.abs( dx * ( y - b ) - dy * ( x - a ) );
        if ( clearance < Math.abs( dx ) * halfHeight + Math.abs( dy ) * halfWidth ) return null;
        room = Math.min( room, clearance / Math.hypot( dx, dy ) );
        a = u;
        b = v;
    }
    const badge = room >= size * ( selection.distances[ index ] >= 10 ? 1 : 0.85 );
    return { x, y, room, badge };
}

// Near a silhouette the projected label can cross an edge or a nearer part
// of the surface. Keep the dot if its cell cannot contain the whole number.
function drawCurvedSites( view, mesh, frame, centers ) {
    const { sites, siteFaces } = mesh;
    const { axes, selection, fontSize, radius, marked } = view;
    const size = fontSize / radius;
    const cellAt = frame ? ( x, y ) => frame.cellAt( x, y ) : ( x, y ) => nearestCell( mesh, axes, x, y );
    sites.forEach( ( site, i ) => {
        const depth = dot( axes[ 2 ], siteFaces ? siteFaces[ i ].normal : site );
        if ( depth <= 0 && !centers?.[ i ] ) return;
        const u = dot( axes[ 0 ], site );
        const v = dot( axes[ 1 ], site );
        const [ x, y ] = centers?.[ i ] ?? [ u, v ];
        const fits = ( dx, dy ) =>
            cellAt( x - dx, y - dy ) === i &&
            cellAt( x + dx, y - dy ) === i &&
            cellAt( x - dx, y + dy ) === i &&
            cellAt( x + dx, y + dy ) === i;
        if ( selection && ( !frame || cellAt( x, y ) === i ) ) {
            const twoDigits = selection.distances[ i ] >= 10;
            if ( fits( ( twoDigits ? 0.75 : 0.4 ) * size, 0.5 * size ) ) {
                const pad = ( twoDigits ? 1 : 0.85 ) * size;
                const badge = marked.size > 1 && marked.has( i ) && fits( pad, pad );
                drawLabel( view, i, { x, y: -y, badge } );
                return;
            }
        }
        if ( depth > 0 && ( !frame || cellAt( u, v ) === i ) ) drawDot( view, site, depth, i );
    } );
}

function drawLabel( view, i, { x, y, badge } ) {
    const { ctx, radius, fontSize, selection, marked } = view;
    const distance = selection.distances[ i ];
    if ( distance === view.band ) view.bandInView = true;
    ctx.save();
    ctx.translate( x, y );
    ctx.scale( 1 / radius, 1 / radius );
    ctx.fillStyle = selection.colors[ distance ].ink;
    if ( marked.size > 1 && marked.has( i ) && badge ) {
        ctx.beginPath();
        ctx.arc( 0, 0, fontSize * ( distance >= 10 ? 0.84 : 0.72 ), 0, 2 * Math.PI );
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.fillStyle = ctx.strokeStyle = '#102f56';
        ctx.lineWidth = 1.25;
        ctx.stroke();
    }
    ctx.fillText( distance, 0, 0 );
    ctx.restore();
}

function drawDot( view, site, depth, i ) {
    const { ctx, axes, active, selection, dotSize } = view;
    if ( selection && selection.distances[ i ] === view.band ) view.bandInView = true;
    const x = dot( axes[ 0 ], site );
    const y = -dot( axes[ 1 ], site );
    ctx.fillStyle = selection ? selection.colors[ selection.distances[ i ] ].ink : '#164c7c';
    const size = dotSize * ( i === active ? 1.9 : 1 );
    ctx.beginPath();
    ctx.ellipse( x, y, size * depth, size, Math.atan2( y, x ), 0, 2 * Math.PI );
    ctx.fill();
}

export function draw( ctx, mesh, axes, displaySize, { selection, preview, path, band = null } ) {
    const radius = 0.49 * displaySize;
    const { width, height } = ctx.canvas;
    const scale = 0.49 * Math.min( width, height );
    const densityScale = ( defaultCellCount / mesh.sites.length ) ** 0.22;
    const fontSize = Math.min( 18, Math.max( 10, radius * 0.065 * densityScale ) );
    const active = selection?.index ?? preview;
    const outlines = {
        grid: new Path2D(),
        creases: new Path2D(),
        marked: new Path2D(),
        preview: new Path2D(),
    };
    const marked = new Set( path ?? [ active ] );
    ctx.save();
    ctx.clearRect( 0, 0, width, height );
    ctx.translate( width / 2, height / 2 );
    ctx.scale( scale, scale );
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max( 1 / 176, 0.85 / radius );
    ctx.strokeStyle = selection ? '#153865aa' : '#306b9f';
    ctx.font = `600 ${fontSize}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const view = {
        ctx,
        axes,
        radius,
        scale,
        fontSize,
        dotSize: Math.max( 1.1 / radius, densityScale / 88 ),
        active,
        selection,
        outlines,
        marked,
        band,
        bandInView: false,
        preview: preview === active || preview === path?.at( -1 ) ? null : preview,
    };
    const render = mesh.curved ? drawCurvedSurface : mesh.faces ? drawSolid : drawSphere;
    render( view, mesh );
    ctx.restore();
    return view.bandInView;
}
