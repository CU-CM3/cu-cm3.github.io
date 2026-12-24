import { CylinderGeometry, Mesh, MeshStandardMaterial, Object3D, TorusGeometry } from 'three';
import { metal } from './finishes.js';
import { roundedBox } from './profiles.js';
import { boardHeight, boardTick, boardWidth, trajectory } from './chalkboard.js';
import { arm, pendulumTrack, stepTime, trackReading } from './pendulum.js';

const brass = metal( '#eeb260' );
const pivot = 2.857;
const panelY = 2.29;
const width = 2.72,
    height = 1.85;

export function chalkboard( { box, panel, blank }, center ) {
    box( center, panelY, 0.055, width + 0.096, height + 0.096, 0.11, brass );
    let samples, comparison;
    const board = blank( boardWidth, boardHeight );
    const ctx = board.map.image.getContext( '2d' );
    const face = panel( board, center, panelY, 0.112, width, height );
    face.userData.pick = ( uv, ray, view ) => {
        if ( view !== 'graphs' ) return [ 2, 'graphs', 'View the graphs' ];
        if ( !samples ) return null;
        const tick = boardTick( uv.x * boardWidth, ( 1 - uv.y ) * boardHeight, samples, comparison );
        if ( tick === undefined ) return null;
        return [ 2, { tick }, 'Go to ' + ( tick * stepTime ).toFixed( 3 ) + ' s' ];
    };
    return ( track, comparing ) => {
        if ( !ctx ) return;
        samples = track;
        comparison = comparing;
        trajectory( ctx, track, comparing );
        board.map.needsUpdate = true;
    };
}

function pickRod( uv, ray, view ) {
    return view === 'rods' ? [ 2, 0, 'View the full setup' ] : [ 2, 'rods', 'View the rods' ];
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
        part.userData.pick = pickRod;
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
            line.userData.pick = marker.userData.pick = pickRod;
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
            return trackReading( track, comparing );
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
