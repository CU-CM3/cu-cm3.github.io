import { CylinderGeometry, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { metal } from './finishes.js';

const arm = 0.635;
const lengthCm = 46;
const gravity = 9.81 / ( lengthCm / 100 );
const brass = metal( '#eeb260' );
export const release = [ -1.09, 0.91, 0, 0 ];
export const stepTime = 1 / 240;

// Both angles are absolute, measured from the downward vertical.
// Solve the coupled equations for two equal point masses on light rods.
function rates( [ a, b, u, v ] ) {
    const c = Math.cos( a - b );
    const s = Math.sin( a - b );
    const first = -2 * gravity * Math.sin( a ) - s * v * v;
    const second = -gravity * Math.sin( b ) + s * u * u;
    const det = 2 - c * c;
    return [ u, v, ( first - c * second ) / det, ( 2 * second - c * first ) / det ];
}

// Integrate at a fixed rate. The display may skip frames, but the motion
// and the curve drawn on the board always use the same time steps.
export function advance( state, steps ) {
    const shift = ( rate, dt ) => state.map( ( value, i ) => value + dt * rate[ i ] );
    for ( let n = 0; n < steps; n++ ) {
        const a = rates( state );
        const b = rates( shift( a, stepTime / 2 ) );
        const c = rates( shift( b, stepTime / 2 ) );
        const d = rates( shift( c, stepTime ) );
        state = state.map(
            ( value, i ) => value + ( stepTime * ( a[ i ] + 2 * b[ i ] + 2 * c[ i ] + d[ i ] ) ) / 6,
        );
    }
    return state;
}

const pivot = 2.857;
const panelY = 2.29;
const width = 2.72,
    height = 1.85;

// The preview and the moving weight use the same samples. Once the
// weight reaches the end of the preview, keep only the last three seconds.
export function pendulumTrack() {
    const span = 3 / stepTime;
    function sample( state ) {
        const [ a, b ] = state;
        return {
            state,
            x: arm * ( Math.sin( a ) + Math.sin( b ) ),
            y: -arm * ( Math.cos( a ) + Math.cos( b ) ),
        };
    }
    const next = ( previous ) => sample( advance( previous.state, 1 ) );
    const preview = [ sample( release ) ];
    while ( preview.length <= span ) preview.push( next( preview.at( -1 ) ) );
    let samples = preview.slice();
    let tick = 0;
    const at = ( i = tick ) => samples[ i % samples.length ];
    return {
        at,
        get tick() {
            return tick;
        },
        get start() {
            return Math.max( 0, tick - span );
        },
        get end() {
            return Math.max( tick, span );
        },
        advance( steps ) {
            const end = tick + steps;
            if ( tick < span ) tick = Math.min( span, end );
            while ( tick < end ) {
                const point = next( at() );
                tick++;
                samples[ tick % samples.length ] = point;
            }
        },
        reset() {
            tick = 0;
            samples = preview.slice();
        },
    };
}

function trajectory( ctx, track ) {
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
    function path( start, end, color, thickness ) {
        if ( start === end ) return;
        ctx.beginPath();
        for ( let n = start; n < end; n += 3 ) {
            const { x, y } = track.at( n );
            ctx.lineTo( x * px, -y * px );
        }
        const { x, y } = track.at( end );
        ctx.lineTo( x * px, -y * px );
        ctx.lineWidth = thickness;
        ctx.strokeStyle = color;
        ctx.stroke();
    }
    path( track.tick, track.end, '#72dfd7', 5 );
    path( track.start, track.tick, '#ffcc6d', 7 );
    const { x, y } = track.at();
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
        redraw = ( track ) => {
            trajectory( ctx, track );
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
    const block = own( new RoundedBoxGeometry( 0.081, arm, 0.043, 2, 0.019 ) );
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
    const top = link( pivot, z, gold );
    top.position.x = center;
    const lower = link( -arm, 0.104, silver );
    top.add( lower );
    scene.add( top );
    const track = pendulumTrack();
    function pose() {
        const { state } = track.at();
        top.rotation.z = state[ 0 ];
        lower.rotation.z = state[ 1 ] - state[ 0 ];
        redraw?.( track );
        // A new pose changes the shadow. A camera move leaves it alone.
        updateShadows();
    }
    pose();
    return {
        advance( steps ) {
            track.advance( steps );
            pose();
        },
        reset() {
            if ( !track.tick ) return;
            track.reset();
            pose();
        },
    };
}
