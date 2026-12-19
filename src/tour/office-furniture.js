import {
    BoxGeometry,
    CatmullRomCurve3,
    Color,
    QuadraticBezierCurve3,
    TubeGeometry,
    Vector3,
} from 'three';
import { linen, metal, wood } from './finishes.js';
import { coffeeCup, keyboard } from './furniture.js';
import { random } from './office-art.js';
import { binding, foil } from './profiles.js';

// Furniture from the office plan uses centimeters. Use the tour’s instanced
// shapes so the objects cast and receive the same shadows as the room.
const iron = '#333f46',
    rubber = '#20292e',
    silver = '#b8c2c5',
    paper = '#fff4da';
const sides = [ -1, 1 ];
const gilt = metal( '#dec086' );
const tone = ( color, k ) => new Color( color ).multiplyScalar( k );
function desk( model, i ) {
    const { w, d, h, color: c } = i;
    const lift = i.type === 'lift',
        top = lift ? 3.1 : 4;
    const leg = lift ? '#e9efed' : '#485558';
    model.tabletop( h );
    model.bevel( 0, h - top / 2, 0, w, top, d, wood( c ) );
    model.bevel( 0, h - top - 0.5, 0, w - 2, 1.3, d - 2, wood( tone( c, 0.81 ) ) );
    const span = w * 0.413;
    if ( lift ) {
        model.bevel( 0, h - 6, 0, w * 0.87, 5, 10, '#bac3c3' );
        model.bevel( 0, h - 10, -d * 0.29, w * 0.55, 7, 11, '#878e91' );
        model.bevel( w * 0.31, h - 5, d / 2 - 1.3, 16, 3.4, 5, iron );
        model.box( w * 0.3, h - 5, d / 2 + 1.26, 4, 1.35, 0.2, '#75d4df' );
        for ( let j = 0; j < 3; j++ )
            model.box( w * 0.31 + 2 + 1.8 * j, h - 5, d / 2 + 1.26, 1, 0.8, 0.2, '#dae7e9' );
        for ( const s of sides ) {
            const x = span * s;
            model.bevel( x, h - 5.8, 0, 8, 4, d * 0.8, leg );
            model.bevel( x, h * 0.27 + 3, 0, 8.8, h * 0.54, 7.5, leg );
            model.bevel( x, h * 0.54 + 3, 0, 9, 1.8, 7.8, '#b6bdbf' );
            model.bevel( x, h * 0.77 - 0.5, 0, 7.3, h * 0.46 - 5, 6.2, '#d1dadd' );
            model.bevel( x, 3.5, 0, 9.5, 4.8, d * 0.89, leg );
            for ( const q of sides ) {
                model.cylinder( x, 1, d * 0.38 * q, 6, 2, 6, iron );
            }
        }
    } else {
        for ( const q of sides ) {
            model.bevel( 0, h - 9, q * ( d / 2 - 7 ), w - 12, 6, 3, leg );
            model.bevel( q * ( w / 2 - 7 ), h - 9, 0, 3, 6, d - 13, leg );
            for ( const s of sides ) {
                const x = s * ( w / 2 - 7 ),
                    z = q * ( d / 2 - 7 );
                model.bevel( x, ( h - 3 ) / 2, z, 4.5, h - 5, 4.5, leg );
                model.bevel( x, 1, z, 4.6, 2, 4.6, rubber );
            }
        }
    }
}

// Continuous bent tube from the rear seat rail to the front rail.
function armTube( s ) {
    const point = ( x, y, z ) => new Vector3( x * s, y, z );
    const path = [ point( 20, 39, -16 ) ];
    const bend = ( via, end ) => {
        const arc = new QuadraticBezierCurve3( path.at( -1 ), via, end );
        path.push( ...arc.getPoints( 6 ).slice( 1 ) );
    };
    bend( point( 25.2, 39, -16 ), point( 25.2, 44, -16 ) );
    path.push( point( 25.2, 58.5, -16 ) );
    bend( point( 25.2, 63.5, -16 ), point( 25.2, 63.5, -11 ) );
    path.push( point( 25.2, 63.5, 11 ) );
    bend( point( 25.2, 63.5, 16 ), point( 25.2, 58.5, 16 ) );
    path.push( point( 25.2, 44, 16 ) );
    bend( point( 25.2, 39, 16 ), point( 20, 39, 16 ) );
    return new TubeGeometry( new CatmullRomCurve3( path ), 46, 1.4, 12 );
}

// Wrap both layers of the backrest around the same gentle curve.
function padding( w, h, d ) {
    const g = new BoxGeometry( w, h, d, 32, 20, 8 );
    const { position, normal, uv } = g.attributes;
    const r = d / 2 - 0.04;
    const half = new Vector3( w / 2 - r, h / 2 - r, d / 2 - r );
    const low = half.clone().negate();
    const p = new Vector3(),
        center = new Vector3(),
        n = new Vector3();
    for ( let k = 0; k < position.count; k++ ) {
        // This custom mesh stores centimeters in its vertices. Match the
        // scale of the weave on the seat, including on the narrow sides.
        const u = normal.getX( k ) ? d : w;
        const v = normal.getY( k ) ? d : h;
        uv.setXY( k, uv.getX( k ) * u, uv.getY( k ) * v );
        p.fromBufferAttribute( position, k );
        const welt = Math.abs( p.z ) < 0.01 ? 0.17 : 0;
        center.copy( p ).clamp( low, half );
        n.subVectors( p, center ).normalize();
        p.copy( center ).addScaledVector( n, r + welt );
        p.z += ( p.x * p.x ) / 206;
        n.x -= ( p.x * n.z ) / 103;
        n.normalize();
        position.setXYZ( k, p.x, p.y, p.z );
        normal.setXYZ( k, n.x, n.y, n.z );
    }
    g.type = 'ChairGeometry';
    return g;
}

// Reuse these shapes for both chairs.
const arms = { '-1': () => armTube( -1 ), 1: () => armTube( 1 ) };
const backrest = () => padding( 48.3, 32.4, 3.8 );
const cushion = () => padding( 48.7, 31.8, 6.9 );

// The four feet, arms and upholstered back fit the 56 × 56 × 86 cm visitor chair.
function sideChair( model, c ) {
    const frame = metal( '#364348' );
    const foot = 23.5;
    for ( const s of sides ) {
        for ( const q of sides ) {
            model.stem( [ s * foot, 1, q * foot ], [ s * 20, 39, q * 16 ], 3.3, frame );
            model.cylinder( s * foot, 1.1, q * foot, 3.4, 2.2, 3.4, rubber );
        }
        model.stem( [ -20, 39, s * 16 ], [ 20, 39, s * 16 ], 3.1, frame );
        model.stem( [ s * 20, 39, -16 ], [ s * 20, 39, 16 ], 3.2, frame );
        model.stem( [ s * 18, 39, -16 ], [ s * 18, 72, -24.1 ], 3.3, frame );
        model.at( s * 18, 66.2, -23.2, 0, () => model.bevel( 0, 0, 0, 4.9, 13, 3.4, frame ), 1, -0.15 );
        model.sphere( s * 18, 68.5, -25.25, 1.56, 1.56, 0.68, silver );

        model.shape( arms[ s ], 0, 0, 0, 1, 1, 1, frame );
        model.bevel( s * 25.2, 63.6, 0, 5.2, 2.1, 34, rubber );
        model.bevel( s * 25.2, 65.1, 0, 5.6, 3.4, 35.5, '#394449' );
    }
    model.softBox( 0, 40.9, 3.4, 47.5, 4.4, 46, linen( tone( c, 0.56 ) ) );
    model.softBox( 0, 44.1, 4, 48.5, 7.8, 48, linen( c ) );
    model.softBox( 0, 44.1, 4, 48.88, 0.72, 48.38, linen( tone( c, 0.71 ) ) );
    model.at(
        0,
        69.62,
        -23.955,
        0,
        () => model.shape( backrest, 0, 0, 0, 1, 1, 1, linen( tone( c, 0.65 ) ) ),
        1,
        -0.15,
    );
    model.at(
        0,
        69.62,
        -21.675,
        0,
        () => model.shape( cushion, 0, 0, 0, 1, 1, 1, linen( c ) ),
        1,
        -0.15,
    );
}

export function swivelChair( model, c ) {
    for ( let n = 0; n < 5; n++ ) {
        const a = ( n * 2 * Math.PI ) / 5 + 0.28,
            x = Math.sin( a ),
            z = Math.cos( a );
        model.stem( [ 0, 14, 0 ], [ x * 28, 8, z * 28 ], 3.8, iron );
        model.cylinder( x * 28, 7.1, z * 28, 4.8, 4, 4.8, iron );
        for ( const s of sides ) {
            const p = [ x * 28 + z * s * 1.1, 3.6, z * 28 - x * s * 1.1 ];
            model.stem(
                [ p[ 0 ] - z * 0.9, p[ 1 ], p[ 2 ] + x * 0.9 ],
                [ p[ 0 ] + z * 0.9, p[ 1 ], p[ 2 ] - x * 0.9 ],
                7.2,
                rubber,
            );
        }
    }
    model.cylinder( 0, 19, 0, 8.8, 22, 8.8, iron );
    model.cylinder( 0, 31, 0, 7.2, 15, 7.2, metal( silver ) );
    model.bevel( 0, 37, 0, 28, 7, 28, iron );
    model.bevel( 0, 41, 1, 49, 6, 47, '#263338' );
    model.softBox( 0, 46, 1, 53, 9.5, 49, linen( c ) );
    model.at(
        0,
        77.5,
        -23,
        0,
        () => model.softBox( 0, 0, 0, 51, 56, 7, linen( tone( c, 0.8 ) ) ),
        1,
        -0.115,
    );
    model.at( 0, 78, -20.7, 0, () => model.softBox( 0, 0, 0, 48, 54.5, 8.5, linen( c ) ), 1, -0.115 );
    model.at( 0, 62, -28, 0, () => model.bevel( 0, 0, 0, 7, 43, 5, iron ), 1, -0.16 );
    for ( const s of sides ) {
        model.stem( [ 0, 66, -30 ], [ s * 21, 77, -28 ], 4, iron );
        model.stem( [ s * 20, 41, 0 ], [ s * 28, 48, -1 ], 4, iron );
        model.bevel( s * 28, 55, 0, 4, 19, 8, iron );
        model.bevel( s * 28, 65, 0, 7, 4.7, 31, '#2b373d' );
    }
    model.stem( [ 10, 38, 1 ], [ 24, 35, 2 ], 2.7, iron );
    model.bevel( 25, 35, 2, 6, 2, 7, iron );
}

function shelves( model, i ) {
    const { w, d, h, color: c } = i;
    model.box( 0, h / 2, -d / 2 + 1, w - 2, h - 2, 1.8, wood( tone( c, 0.65 ) ) );
    for ( const k of sides ) model.bevel( ( w / 2 - 1.3 ) * k, h / 2, 0, 2.6, h, d, wood( c ) );
    model.box( 0, 2.5, 1, w - 4, 5, d - 4, wood( tone( c, 0.76 ) ) );
    const count = i.tiers ?? 5;
    const shelfHeights = Array.from( { length: count }, ( _, k ) => 7 + ( ( h - 10 ) * k ) / count ).concat(
        h,
    );
    for ( const [ j, y ] of shelfHeights.entries() ) {
        const t = j === 0 || j === shelfHeights.length - 1 ? 2.9 : 2.35;
        model.bevel( 0, y - t / 2, 0, w, t, d + 0.3, wood( c ) );
        if ( j === 0 ) continue;
        model.box( 0, y - t - 2, -d / 2 + 2, w - 6, 4, 0.6, tone( c, 0.4 ) );
    }
}
const spines = [
    '#c55838',
    '#ebd9ac',
    '#345973',
    '#307669',
    '#d6a648',
    '#315355',
    '#9faf83',
    '#e6d5b6',
    '#8a5147',
    '#d88750',
    '#526b7e',
    '#85998c',
    '#425451',
    '#d3c8b6',
    '#486968',
];
function books( model, i ) {
    const seed = Array.from( i.id + i.color ).reduce( ( s, c ) => ( s * 17 + c.charCodeAt( 0 ) ) >>> 0, 302 );
    const rand = random( seed );
    let x = -19.5;
    for ( let j = 0; j < 10 && x < 18; j++ ) {
        let width = 3.2 + rand() * 2.9;
        if ( x + width > 16 || j === 9 ) width = 19.5 - x;
        const h = j === 1 ? 27 : 19.5 + rand() * 7;
        const z = rand() * 1.5 - 0.75;
        const c = j % 3 === 0 ? i.color : spines[ Math.floor( rand() * spines.length ) ];
        const xx = x + width / 2;
        const w = width - 0.15;
        model.shape( binding, xx, h / 2, z, w, h, 18.5, linen( c ) );
        model.box( xx, h - 0.14, z - 0.54, w - 0.53, 0.42, 16.8, paper );
        const band = ( y, size, color ) => model.shape( foil, xx, y, z, w, size, 18.5, color );
        const tag = rand() > 0.32 ? paper : gilt;
        band( h * 0.8, 0.58, tag );
        if ( j % 3 === 1 ) band( h * 0.73, 0.32, tag );
        if ( j % 2 === 0 ) band( 4, 2.3, '#e3d8bf' );
        else {
            band( 2, 0.36, gilt );
            band( h - 1.56, 0.36, gilt );
        }
        x += width;
    }
}

function volume( model, c, x, y, z, w, d, h, r = 0, notebook = false ) {
    model.at( x, y, z, r, () => {
        const cover = linen( c );
        model.bevel( 0, h / 2, 0, w - 0.65, h - 0.51, d - 0.72, paper );
        for ( const s of sides ) {
            model.bevel( 0, h / 2 + s * ( h / 2 - 0.15 ), 0, w, 0.3, d, cover );
            model.bevel( -w / 2 + 0.33, h / 2, s * d * 0.37, 1.08, h - 0.18, 0.57, gilt );
        }
        model.softBox( -w / 2 + 0.38, h / 2, 0, 0.97, h - 0.09, d - 0.05, cover );
        if ( notebook ) {
            model.bevel( w * 0.36, h / 2 + 0.04, 0, 0.85, h + 0.08, d + 0.22, linen( '#273948' ) );
            model.box( 0, h + 0.012, -3.2, 4.24, 0.063, 4.24, gilt, Math.PI / 4 );
            model.box( 0, h + 0.062, -3.2, 3.1, 0.063, 3.1, cover, Math.PI / 4 );
        } else {
            model.box( 0, h + 0.02, -d * 0.13, w * 0.53, 0.08, d * 0.085, tone( c, 1.45 ) );
        }
    } );
}

function monitorLead() {
    // Leave enough slack below the socket for the screen to tilt. The
    // other end goes through the hollow support, clear of the worktop.
    const path = new CatmullRomCurve3( [
        new Vector3( 9, 18.9, -4.5 ),
        new Vector3( 9, 15.2, -4.8 ),
        new Vector3( 8, 11.2, -6.6 ),
        new Vector3( 5, 10.3, -6.8 ),
        new Vector3( 2.6, 10.3, -6.8 ),
    ] );
    return new TubeGeometry( path, 20, 0.31, 8 );
}

function monitor( model, c, screen ) {
    const edge = metal( tone( c, 1.75 ) );
    model.bevel( 0, 1, 0, 23, 2, 19, tone( c, 1.2 ) );
    model.bevel( 0, 2.4, -6.45, 7.9, 1, 5.4, edge );
    model.bevel( 0, 15, -6.45, 5.7, 25, 4, c );
    model.bevel( 0, 29, -4, 30, 19, 5, tone( c, 0.82 ) );
    model.cylinder( 0, 27, -7, 4.45, 8.2, 4.45, edge, 0, Math.PI / 2 );
    model.cylinder( 0, 27, -7, 2.61, 8.4, 2.61, rubber, 0, Math.PI / 2 );
    model.bevel( 9, 19, -4.5, 2.6, 2.6, 1.7, rubber );
    model.shape( monitorLead, 0, 0, 0, 1, 1, 1, rubber );
    model.bevel( 0, 30, 0, 61, 36, 3.8, c );
    for ( let i = -12; i <= 12; i++ ) model.box( i * 1.8, 43.1, -1.93, 1.07, 0.56, 0.14, '#16242d' );
    model.bevel( 0, 30.5, 1.9, 59.9, 33.9, 0.35, '#101b20' );
    model.panel( screen, 0, 30.5, 2.16, 58.6, 32.5 );
    model.box( 0, 12.92, 1.94, 7, 0.2, 0.12, edge );
    model.box( 26, 12.94, 1.94, 1.12, 0.4, 0.1, '#81dfb4' );
}

// The small objects use the editor's reference sizes. Keep the dimensions
// from the plan, including the larger display on the standing desk.
const sizes = {
    monitor: [ 61, 48, 22 ],
    books: [ 39, 27, 21 ],
    book: [ 19, 3, 26 ],
    stack: [ 30, 12, 23 ],
};

export function furnishOffice( model, item, screen ) {
    const { at, cylinder, taper } = model;
    const { color: c, w, d, h, type } = item;
    const base = sizes[ type ];
    const scale = base ? [ w / base[ 0 ], h / base[ 1 ], d / base[ 2 ] ] : 1;
    function draw() {
        switch ( type ) {
            case 'desk':
            case 'lift':
                return desk( model, item );
            case 'chair':
                return sideChair( model, c );
            case 'swivel':
                return swivelChair( model, c );
            case 'shelf':
                return shelves( model, item );
            case 'books':
                return books( model, item );
            case 'book':
                return volume( model, c, 0, 0, 0, 19, 26, 3, 0, true );
            case 'stack':
                volume( model, '#405969', 0, 0, 0, 29, 21, 4.4 );
                volume( model, '#cf9d5b', 0.8, 4.4, -1, 26, 20, 3.4, 0.09 );
                volume( model, c, -1, 7.8, 0.2, 25, 19, 4.2, -0.08 );
                break;
            case 'monitor':
                return monitor( model, c, screen );
            case 'keys':
                model.bevel( 0, 0.22, 0, w, 0.44, d, linen( '#56706e' ) );
                return at( -6, 0.44, 0, 0, () => keyboard( model, 0, 0, c ), [
                    37 / 1.26,
                    16.6,
                    13 / 0.496,
                ] );
            case 'round':
                model.tabletop( h );
                cylinder( 0, h - 2, 0, w, 4, d, wood( c ) );
                cylinder( 0, ( h - 1 ) / 2, 0, 8, h - 5, 8, metal( iron ) );
                taper( 0, 2, 0, w * 0.54, 4, d * 0.54, metal( iron ) );
                break;
            case 'cup':
                // The plan measures the width across the handle as well.
                return at( 0, 0, 0, 0, () => coffeeCup( model, -0.0555, 0, 0, c ), [
                    w / 0.409,
                    h / 0.3,
                    d / 0.298,
                ] );
        }
    }
    at( item.x, item.y, item.z, ( item.r * Math.PI ) / 180, draw, scale );
}
