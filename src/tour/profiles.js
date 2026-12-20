import {
    BoxGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    LatheGeometry,
    PlaneGeometry,
    Sphere,
    SphereGeometry,
    TorusGeometry,
    Vector2,
    Vector3,
} from 'three';

// Keep the box's triangle index. Adjacent triangles on a face share the
// same corner normal and texture coordinates, even around a rounded edge.
export function roundedBox( width, height, depth, segments, radius ) {
    const n = 2 * segments + 1;
    const geometry = new BoxGeometry( 1, 1, 1, n, n, n );
    geometry.type = 'RoundedBoxGeometry';
    geometry.parameters = { width, height, depth, segments, radius };
    const { position, normal, uv } = geometry.attributes;
    const hx = width / 2 - radius;
    const hy = height / 2 - radius;
    const hz = depth / 2 - radius;
    const offset = 0.5 / n;
    const faceSize = ( n + 1 ) ** 2;
    // The middle strip is flat. Beyond it, measure the distance along
    // the circular arc so the grain runs across the corner at the same scale.
    function coordinate( t, half ) {
        const angle = Math.atan( ( Math.abs( t - 0.5 ) - offset ) / ( 0.5 - offset ) );
        const arc = radius * ( Math.PI / 4 - angle );
        const fraction = arc / ( 2 * half + ( radius * Math.PI ) / 2 );
        return t < 0.5 ? fraction : 1 - fraction;
    }
    for ( let i = 0; i < position.count; i++ ) {
        const x = position.getX( i );
        const y = position.getY( i );
        const z = position.getZ( i );
        const u = x - Math.sign( x ) * offset;
        const v = y - Math.sign( y ) * offset;
        const w = z - Math.sign( z ) * offset;
        const length = Math.sqrt( u * u + v * v + w * w );
        normal.setXYZ( i, u / length, v / length, w / length );
        position.setXYZ(
            i,
            Math.sign( x ) * hx + ( radius * u ) / length,
            Math.sign( y ) * hy + ( radius * v ) / length,
            Math.sign( z ) * hz + ( radius * w ) / length,
        );
        const axis = Math.floor( i / ( 2 * faceSize ) );
        uv.setXY(
            i,
            coordinate( uv.getX( i ), axis === 0 ? hz : hx ),
            coordinate( uv.getY( i ), axis === 1 ? hz : hy ),
        );
    }
    geometry.boundingSphere = new Sphere( new Vector3(), Math.hypot( hx, hy, hz ) + radius + 1e-7 );
    return geometry;
}

// Revolve a section around the vertical axis. Profiles run from the underside
// to the rim, then back down the inside of the vessel.
function turn( profile, segments = 32 ) {
    return new LatheGeometry(
        profile.map( ( [ r, h ] ) => new Vector2( r, h - 0.5 ) ),
        segments,
    );
}

// Miter both ends along the rays from the center of a room. The same
// profile joins straight walls at 90 degrees and the bays of a curved shelf.
const miters = new Map();
export function miteredBoard( radius, z, depth ) {
    const slope = depth / ( radius - z );
    // The studio caches geometry by factory. Share the factory for opposite
    // walls, while keeping each studio in charge of its own GPU resources.
    if ( miters.has( slope ) ) return miters.get( slope );
    const make = () => {
        const geometry = new BoxGeometry();
        const p = geometry.attributes.position;
        for ( let i = 0; i < p.count; i++ ) p.setX( i, p.getX( i ) * ( 1 - p.getZ( i ) * slope ) );
        geometry.computeVertexNormals();
        return geometry;
    };
    miters.set( slope, make );
    return make;
}

// Bind the top edge and the spine to the same boards. The foil follows
// the curve of the cover, down to the same eight sections across its face.
export function binding() {
    const cover = new BoxGeometry( 1, 1, 1, 8 );
    const p = cover.attributes.position;
    for ( let i = 0; i < p.count; i++ ) {
        if ( p.getZ( i ) > 0 ) p.setZ( i, 0.5 - 0.24 * p.getX( i ) ** 2 );
    }
    cover.computeVertexNormals();
    return cover;
}

export function foil() {
    const strip = new PlaneGeometry( 1, 1, 6 );
    const p = strip.attributes.position;
    for ( let i = 0; i < p.count; i++ ) {
        const x = p.getX( i ) * 0.75;
        p.setXYZ( i, x, p.getY( i ), 0.505 - 0.24 * x * x );
    }
    strip.computeVertexNormals();
    return strip;
}

// Three fabric folds taper toward the rings and flare at the hem. Both
// sides and the hem share the same continuous surface.
export function drape() {
    const cloth = new BoxGeometry( 1, 1, 1, 48, 16 );
    const p = cloth.attributes.position;
    const colors = [];
    for ( let i = 0; i < p.count; i++ ) {
        const x = p.getX( i );
        const y = p.getY( i );
        const fold = Math.cos( 6 * Math.PI * x );
        const stripe = y > -0.475 && y < -0.41 ? 1 : 0;
        const taper = 0.955 - y * 0.21;
        p.setXYZ( i, x * taper, y, p.getZ( i ) * 0.2 + fold * 0.39 * taper );
        colors.push( 1 + stripe * 0.55, 1 + stripe * 0.23, 1 + stripe * 0.12 );
    }
    cloth.setAttribute( 'color', new Float32BufferAttribute( colors, 3 ) );
    cloth.computeVertexNormals();
    return cloth;
}

export function planter() {
    const pot = turn(
        [
            [ 0, 0 ],
            [ 0.34, 0 ],
            [ 0.39, 0.045 ],
            [ 0.456, 0.31 ],
            [ 0.474, 0.86 ],
            [ 0.5, 0.89 ],
            [ 0.5, 0.97 ],
            [ 0.47, 1 ],
            [ 0.417, 1 ],
            [ 0.409, 0.79 ],
        ],
        64,
    );
    const p = pot.attributes.position;
    // Flute the sides, leaving a smooth foot and a glazed rim.
    for ( let i = 0; i < p.count; i++ ) {
        const y = p.getY( i );
        if ( y < -0.47 || y > 0.37 ) continue;
        const angle = Math.atan2( p.getX( i ), p.getZ( i ) );
        const scale = 1 + 0.017 * Math.cos( 16 * angle );
        p.setX( i, p.getX( i ) * scale );
        p.setZ( i, p.getZ( i ) * scale );
    }
    pot.computeVertexNormals();
    return pot;
}

export function cup() {
    return turn( [
        [ 0, 0 ],
        [ 0.34, 0 ],
        [ 0.34, 0.05 ],
        [ 0.42, 0.1 ],
        [ 0.48, 0.24 ],
        [ 0.5, 0.9 ],
        [ 0.495, 0.99 ],
        [ 0.475, 1 ],
        [ 0.442, 0.99 ],
        [ 0.43, 0.76 ],
    ] );
}

export function handle() {
    return new TorusGeometry( 0.397, 0.09, 10, 24 );
}

export function mouseShell() {
    const shell = new SphereGeometry( 0.5, 32, 12, 0, 2 * Math.PI, 0, Math.PI / 2 );
    const p = shell.attributes.position;
    for ( let i = 0; i < p.count; i++ ) p.setY( i, p.getY( i ) * ( 1 + p.getZ( i ) * 0.58 ) );
    shell.computeVertexNormals();
    return shell;
}

export function speakerCone() {
    return turn( [
        [ 0, 0 ],
        [ 0.495, 0 ],
        [ 0.5, 0.85 ],
        [ 0.46, 1 ],
        [ 0.417, 0.94 ],
        [ 0.33, 0.59 ],
        [ 0.16, 0.31 ],
        [ 0, 0.28 ],
    ] );
}

export function pedestal() {
    return turn( [
        [ 0, 0 ],
        [ 0.475, 0 ],
        [ 0.5, 0.16 ],
        [ 0.485, 0.36 ],
        [ 0.45, 0.42 ],
        [ 0.404, 0.44 ],
        [ 0.38, 0.56 ],
        [ 0.23, 0.72 ],
        [ 0.11, 0.81 ],
        [ 0.09, 1 ],
        [ 0, 1 ],
    ] );
}

export function reflector() {
    return turn(
        [
            [ 0.455, 0 ],
            [ 0.5, 0.017 ],
            [ 0.5, 0.078 ],
            [ 0.474, 0.096 ],
            [ 0.308, 0.563 ],
            [ 0.22, 0.65 ],
            [ 0.171, 0.691 ],
            [ 0.171, 0.944 ],
            [ 0.136, 1 ],
            [ 0, 1 ],
            [ 0, 0.642 ],
            [ 0.184, 0.602 ],
            [ 0.259, 0.535 ],
            [ 0.455, 0 ],
        ],
        48,
    );
}

export function pleats() {
    const shade = new CylinderGeometry( 0.34, 0.5, 1, 80, 1, true );
    const position = shade.attributes.position;
    for ( let i = 0; i < position.count; i++ ) {
        const factor = ( i % 81 ) % 2 ? 0.962 : 1;
        position.setX( i, position.getX( i ) * factor );
        position.setZ( i, position.getZ( i ) * factor );
    }
    const folded = shade.toNonIndexed();
    folded.userData.checkSilhouette = true;
    folded.computeVertexNormals();
    return folded;
}

// Upright, folded leaves for the narrow gaps between a desk and a window.
// The pale edge follows the taper of each blade all the way to its tip.
export function swordLeaf() {
    const blade = new SphereGeometry( 0.5, 18, 24 );
    const p = blade.attributes.position;
    const colors = [];
    for ( let i = 0; i < p.count; i++ ) {
        const y = p.getY( i );
        const x = p.getX( i );
        const z = p.getZ( i );
        const edge = Math.abs( z ) / Math.max( 0.001, Math.hypot( x, z ) );
        const rim = Math.max( 0, ( edge - 0.81 ) / 0.19 );
        const tint = 0.94 + 0.43 * y + 0.33 * Math.sin( 43 * y + Math.abs( z ) * 6 );
        colors.push( tint + 4.9 * rim, tint + 1.06 * rim, tint * ( 1 - 0.42 * rim ) );
        p.setX( i, 0.083 * x + 0.33 * Math.abs( z ) + 0.61 * y * y - 0.15 );
        p.setZ( i, z * ( 1 - 1.4 * y * y ) );
    }
    blade.computeVertexNormals();
    blade.setAttribute( 'color', new Float32BufferAttribute( colors, 3 ) );
    return blade;
}

export function leaf() {
    const blade = new SphereGeometry( 0.5, 14, 10 );
    const p = blade.attributes.position;
    const colors = [];
    for ( let i = 0; i < p.count; i++ ) {
        const y = p.getY( i );
        const z = p.getZ( i ) * ( 1 - 2.8 * y * y );
        // The blade arches along its stem and folds up on either side.
        p.setX( i, 0.11 * p.getX( i ) + 0.84 * y * y - 0.21 - 0.46 * Math.abs( z ) );
        p.setZ( i, z );
        const tint = 0.96 + 0.57 * y + 0.25 * Math.exp( -32 * Math.abs( z ) );
        colors.push( tint * ( 1 + 0.53 * y ), tint, 0.86 * tint );
    }
    blade.computeVertexNormals();
    blade.setAttribute( 'color', new Float32BufferAttribute( colors, 3 ) );
    return blade;
}
