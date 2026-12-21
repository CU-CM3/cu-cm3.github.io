import { CylinderGeometry, Mesh, MeshStandardMaterial, Object3D, TorusGeometry } from 'three';
import { metal } from './finishes.js';
import { roundedBox } from './profiles.js';
import { arm, lengthCm, pendulumTrack, stepTime } from './pendulum.js';

const brass = metal( '#eeb260' );
const pivot = 2.857;
const panelY = 2.29;
const width = 2.72,
    height = 1.85;

const goldPath = '#ffcc6d';
const tealPath = '#77f6e0';
const degrees = ( angle ) => Math.round( ( angle * 180 ) / Math.PI );

// These plots share the same three-second interval as the path on the
// right. With two releases, plot the distance between the lower weights.
function readings( ctx, track, comparing ) {
    const { start, tick, end } = track;
    const x = ( i ) => 40 + ( ( i - start ) / ( end - start ) ) * 290;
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
        ctx.rect( 40, y, 290, height );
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

function trajectory( ctx, track, comparing ) {
    const { width: w, height: h } = ctx.canvas;
    // Plot in centimeters to the right of the stand so the post cannot
    // cover the trace in the exhibit view. Each square is 10 cm across.
    const grid = 71;
    const x0 = 710;
    const top = 193;
    const y0 = top - 3 * grid;
    const px = ( grid / 10 ) * ( lengthCm / arm );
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

export function chalkboard( { box, panel, print }, center ) {
    box( center, panelY, 0.055, width + 0.096, height + 0.096, 0.11, brass );
    let redraw;
    const board = print( 1024, Math.round( ( 1024 * height ) / width ), ( ctx, texture ) => {
        redraw = ( track, comparing ) => {
            trajectory( ctx, track, comparing );
            texture.needsUpdate = true;
        };
    } );
    panel( board, center, panelY, 0.112, width, height );
    return redraw;
}

export function doublePendulum( model, center, z, bench, redraw ) {
    const { scene, own, shade, bevel, cylinder, stem, updateShadows } = model;
    const post = metal( '#425569' );
    bevel( center, bench + 0.052, z - 0.225, 0.965, 0.104, 0.509, post );
    bevel( center, bench + 0.115, z - 0.225, 0.785, 0.03, 0.424, brass );
    const support = pivot - bench - 0.13;
    cylinder( center, bench + 0.13 + support / 2, z - 0.29, 0.078, support, 0.078, post );
    stem( [ center, pivot, z - 0.34 ], [ center, pivot, z ], 0.109, brass );
    const block = own( roundedBox( 0.081, arm, 0.043, 2, 0.019 ) );
    const hub = own( new CylinderGeometry( 1, 1, 1, 40 ).rotateX( Math.PI / 2 ) );
    function finish( color, metalness ) {
        const surface = own( new MeshStandardMaterial( { color, metalness, roughness: 0.31 } ) );
        surface.onBeforeCompile = shade;
        return surface;
    }
    const gold = finish( '#ffbf5c', 0.62 );
    const silver = finish( '#ecf4ff', 0.49 );
    const enamel = finish( '#e7512f', 0.2 );
    function fit( parent, shape, material, y, z = 0, radius = 1, depth = 1 ) {
        const part = new Mesh( shape, material );
        part.scale.set( radius, radius, depth );
        part.position.set( 0, y, z );
        part.userData.exhibit = 2;
        part.castShadow = part.receiveShadow = true;
        parent.add( part );
    }
    function link( y, z, tint ) {
        const anchor = new Object3D();
        anchor.position.set( 0, y, z );
        fit( anchor, block, tint, -arm / 2 );
        fit( anchor, hub, gold, 0, 0, 0.094, 0.069 );
        fit( anchor, hub, silver, 0, 0.042, 0.044, 0.021 );
        fit( anchor, hub, enamel, -arm, 0, 0.112, 0.125 );
        fit( anchor, hub, gold, -arm, 0.066, 0.085, 0.012 );
        fit( anchor, hub, silver, -arm, 0.076, 0.04, 0.015 );
        return anchor;
    }
    const offset = 0.104;
    function assemble( makeLink ) {
        const top = makeLink( pivot, z, gold );
        top.position.x = center;
        const lower = makeLink( -arm, offset, silver );
        top.add( lower );
        scene.add( top );
        return {
            top,
            turn( [ a, b ] ) {
                top.rotation.z = a;
                lower.rotation.z = b - a;
            },
        };
    }
    // The comparison uses the same pivots. Open rings keep the real
    // weights visible when the two positions nearly coincide.
    function overlay() {
        const ink = finish( '#12bfb2', 0.27 );
        ink.emissive.set( '#004d48' );
        const ring = own( new TorusGeometry( 0.122, 0.019, 8, 40 ) );
        return assemble( ( y, z ) => {
            const anchor = new Object3D();
            anchor.position.set( 0, y, z );
            const depth = y < 0 ? offset : 0;
            const rod = own( new CylinderGeometry( 0.018, 0.018, Math.hypot( arm, depth ) - 0.21, 12 ) );
            const line = new Mesh( rod, ink );
            const marker = new Mesh( ring, ink );
            line.rotation.x = -Math.atan2( depth, arm );
            line.position.set( 0, -arm / 2, -depth / 2 );
            marker.position.y = -arm;
            line.userData.exhibit = marker.userData.exhibit = 2;
            anchor.add( line, marker );
            return anchor;
        } );
    }
    const original = assemble( link );
    const track = pendulumTrack();
    let comparison;
    let comparing = false;
    function pose( moved = true ) {
        const { state, other } = track.at();
        if ( moved ) {
            original.turn( state );
            updateShadows();
        }
        if ( comparing ) {
            comparison ??= overlay();
            comparison.turn( other.state );
        }
        if ( comparison ) comparison.top.visible = comparing;
        redraw?.( track, comparing );
    }
    pose();
    function seek( tick ) {
        const previous = track.tick;
        track.seek( tick );
        if ( track.tick !== previous ) pose();
    }
    return {
        reading() {
            const { tick, first } = track;
            const { state, gap } = track.at();
            const angles = [ degrees( state[ 0 ] ), degrees( state[ 1 ] ) ];
            return { tick, first, comparing, gap, angles, checkpoint: track.checkpoint() };
        },
        restore( reading ) {
            track.restore( reading );
            comparing = reading.comparing;
            pose();
        },
        compare( value ) {
            if ( comparing === value ) return;
            comparing = value;
            pose( false );
        },
        seek,
        advance: ( steps ) => seek( track.tick + steps ),
        reset( keepComparison = false ) {
            if ( !track.tick && ( keepComparison || !comparing ) ) return;
            if ( !keepComparison ) comparing = false;
            track.reset();
            pose();
        },
    };
}
