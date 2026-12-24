import {
    BufferAttribute,
    BufferGeometry,
    Color,
    InstancedMesh,
    Matrix4,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    Quaternion,
    Sphere,
    SphereGeometry,
    Vector3,
} from 'three';
import { cellMoves, globeMesh } from './local-mesh.js';
import { sculpture } from './sculptures.js';
import { focusExhibit } from './view.js';

// Use the same arcs to draw the local Delaunay triangles or a shortest
// path. Even the longest path in this mesh (10 steps) fits in the buffer.
function connections( model, solid, sites, outlines ) {
    const steps = 10;
    const capacity = 2 * Math.max( ...outlines.map( ( outline ) => outline.length ) );
    const count = capacity * ( steps + 1 ) * 2;
    const position = new BufferAttribute( new Float32Array( 3 * count ), 3 );
    const geometry = model.own( new BufferGeometry() );
    geometry.setAttribute( 'position', position );
    geometry.boundingSphere = new Sphere( new Vector3(), 1.01 );
    const indices = [];
    for ( let i = 0; i < capacity; i++ ) {
        const offset = 2 * i * ( steps + 1 );
        for ( let j = 0; j < steps; j++ ) {
            const a = offset + 2 * j;
            indices.push( a, a + 2, a + 1, a + 2, a + 3, a + 1 );
        }
    }
    geometry.setIndex( indices );
    const ink = model.own( new MeshBasicMaterial( { color: '#a51b45' } ) );
    const lines = new Mesh( geometry, ink );
    lines.name = 'Delaunay triangles';
    lines.raycast = () => {}; // A click on a line selects the cell under it.
    solid.add( lines );

    const from = new Vector3();
    const to = new Vector3();
    const side = new Vector3();
    const point = new Vector3();
    let vertex;
    function arc( a, b, width = 0.007 ) {
        from.fromArray( sites[ a ] );
        to.fromArray( sites[ b ] );
        side.crossVectors( from, to ).normalize().multiplyScalar( width );
        // Follow the shorter great-circle arc just above the painted surface.
        for ( let j = 0; j <= steps; j++ ) {
            point
                .lerpVectors( from, to, j / steps )
                .normalize()
                .multiplyScalar( 1.002 );
            position.setXYZ( vertex++, point.x - side.x, point.y - side.y, point.z - side.z );
            position.setXYZ( vertex++, point.x + side.x, point.y + side.y, point.z + side.z );
        }
    }
    let current;
    return ( index, path ) => {
        lines.visible = path ? path.length > 1 : index !== null;
        if ( !lines.visible || current === ( path ?? index ) ) return;
        current = path ?? index;
        vertex = 0;
        if ( path ) {
            for ( let i = 1; i < path.length; i++ ) arc( path[ i - 1 ], path[ i ], 0.015 );
            geometry.setDrawRange( 0, ( path.length - 1 ) * steps * 6 );
        } else {
            // Three cells meet at each corner of the selected cell.
            const ring = outlines[ index ];
            for ( let i = 0; i < ring.length; i++ ) {
                const a = ring[ i ].next;
                arc( index, a );
                arc( a, ring[ ( i + 1 ) % ring.length ].next );
            }
            geometry.setDrawRange( 0, 2 * ring.length * steps * 6 );
        }
        position.needsUpdate = true;
    };
}

export function globe( model, x, y, z, radius ) {
    const center = new Vector3( x, y, z );
    const { sites, edges, outlines, neighbors } = globeMesh();
    // Both cells along an edge sample it four times. Three rings and a
    // center vertex fill each cell. Allocate the final GPU arrays once.
    const rimCount = 2 * edges.length * 4;
    const count = 3 * rimCount + sites.length;
    const vertices = new BufferAttribute( new Float32Array( 3 * count ), 3 );
    const colors = new BufferAttribute( new Float32Array( 3 * count ), 3 );
    const uv = new BufferAttribute( new Float32Array( 2 * count ), 2 );
    const faces = new Uint16Array( 5 * 3 * rimCount );
    const starts = [];
    const point = new Vector3();
    const rim = new Vector3();
    const direction = new Vector3();
    const blue = new Color( '#52acef' );
    const sky = new Color( '#7bcffb' );
    const tint = new Color();
    let first = 0;
    let faceStart = 0;
    for ( const [ i, outline ] of outlines.entries() ) {
        const site = new Vector3().fromArray( sites[ i ] );
        tint.lerpColors( blue, sky, 0.48 + 0.19 * site.y + 0.25 * Math.sin( i * 4.2 ) );
        const n = 4 * outline.length;
        const middle = first + 3 * n;
        starts.push( first );
        let j = 0;
        // Follow the same great-circle arcs as the home page, in opposite
        // directions on the two sides of each shared edge.
        for ( const {
            edge: { m, d, from, to },
            reverse,
        } of outline ) {
            direction.fromArray( d );
            for ( let k = 0; k < 4; k++, j++ ) {
                const t = reverse ? 1 - k / 4 : k / 4;
                rim.fromArray( m )
                    .addScaledVector( direction, from + ( to - from ) * t )
                    .normalize();
                for ( let ring = 0; ring < 3; ring++ ) {
                    const a = first + ring * n + j;
                    const b = first + ring * n + ( ( j + 1 ) % n );
                    point
                        .copy( rim )
                        .lerp( site, ring / 3 )
                        .normalize();
                    vertices.setXYZ( a, point.x, point.y, point.z );
                    colors.setXYZ( a, tint.r, tint.g, tint.b );
                    uv.setXY( a, 0.269 * ring, 0.5 );
                    // Two triangles per strip, then one into the center.
                    if ( ring < 2 )
                        faces.set( [ a, b, a + n, b, b + n, a + n ], faceStart + 6 * ( ring * n + j ) );
                    else faces.set( [ a, b, middle ], faceStart + 12 * n + 3 * j );
                }
            }
        }
        vertices.setXYZ( middle, site.x, site.y, site.z );
        colors.setXYZ( middle, tint.r, tint.g, tint.b );
        uv.setXY( middle, 0.807, 0.5 );
        first = middle + 1;
        faceStart += 15 * n;
    }
    // On a unit sphere the position is also the normal. Scale the whole
    // object so the dots, picking rays and contact shadows agree.
    const shell = new BufferGeometry();
    shell.userData.radius = 1;
    shell.boundingSphere = new Sphere( new Vector3(), 1 + 1e-7 );
    shell.setAttribute( 'position', vertices );
    shell.setAttribute( 'normal', vertices );
    shell.setAttribute( 'color', colors );
    shell.setAttribute( 'uv', uv );
    shell.setIndex( new BufferAttribute( faces, 1 ) );
    const { solid } = sculpture( model, shell, center, radius );
    // The dots turn with the globe. Keep the base and the table in the room's
    // stationary batches. One instance corresponds to one generator.
    const ink = model.own( new MeshStandardMaterial( { color: '#173e63', roughness: 0.69 } ) );
    ink.onBeforeCompile = model.shade;
    const dotRadius = 0.018;
    const selectedSize = 2.6;
    const bead = model.own( new SphereGeometry( dotRadius, 12, 8 ) );
    const dots = model.own( new InstancedMesh( bead, ink, sites.length ) );
    dots.userData.exhibit = 1;
    dots.castShadow = dots.receiveShadow = true;
    dots.boundingSphere = new Sphere( new Vector3(), 1 + dotRadius * selectedSize + 1e-7 );
    solid.add( dots );

    const matrix = new Matrix4();
    const gold = new Color( '#ffb324' );
    const ivory = new Color( '#fff9de' );
    const original = colors.array.slice();
    function highlight( index, path ) {
        colors.array.set( original );
        for ( const [ i, site ] of sites.entries() ) {
            const marked = path ? path.includes( i ) : neighbors[ index ]?.has( i );
            const color = i === index ? gold : marked ? ivory : null;
            if ( color ) {
                const end = starts[ i + 1 ] ?? colors.count;
                for ( let j = starts[ i ]; j < end; j++ ) colors.setXYZ( j, color.r, color.g, color.b );
            }
            const size = i === index ? selectedSize : color ? 1.7 : 1;
            matrix.makeScale( size, size, size ).setPosition( point.fromArray( site ) );
            dots.setMatrixAt( i, matrix );
        }
        colors.needsUpdate = true;
        dots.instanceMatrix.needsUpdate = true;
    }

    const { pitch, yaw } = focusExhibit( 'home', 1, 0 );
    const eye = new Vector3().setFromSphericalCoords( 1, Math.PI / 2 - pitch, yaw );
    const start = new Quaternion();
    const end = new Quaternion();
    const right = new Vector3( Math.cos( yaw ), 0, -Math.sin( yaw ) );
    const up = new Vector3().crossVectors( eye, right );
    // Use the dots as they will appear when the turn finishes.
    function directions( index ) {
        const ring = Array.from( neighbors[ index ].keys(), ( id ) => {
            point.fromArray( sites[ id ] ).applyQuaternion( end );
            return { id, x: point.dot( right ), y: point.dot( up ) };
        } );
        return { index, rotation: end.toArray(), ...cellMoves( ring ) };
    }
    let selected;
    let lastPath;
    let moves;
    let links;
    let lastProgress = 1;
    function showCell( index, progress, connected = false, rotation, path ) {
        if ( ( connected || path?.length > 1 ) && index !== null )
            links ??= connections( model, solid, sites, outlines );
        links?.( connected ? index : null, path );
        if ( index !== selected || path !== lastPath ) {
            highlight( index, path );
            lastPath = path;
            if ( index === selected ) model.updateShadows();
        }
        if ( index !== selected ) {
            selected = index;
            start.copy( solid.quaternion );
            if ( index === null ) {
                end.identity();
                moves = null;
            } else {
                // The same dot can face the visitor at different angles.
                // Restore the surrounding dots as well when a visit resumes.
                if ( rotation ) end.fromArray( rotation );
                else {
                    const direction = point.fromArray( sites[ index ] ).applyQuaternion( start );
                    end.setFromUnitVectors( direction, eye ).multiply( start );
                }
                moves = directions( index );
            }
            lastProgress = 0;
        }
        if ( lastProgress === 1 ) return moves;
        // A camera command can restart the flight while the globe is moving.
        // Continue from the visible orientation so the cell never jumps back.
        if ( progress < lastProgress ) start.copy( solid.quaternion );
        solid.quaternion.slerpQuaternions( start, end, progress );
        lastProgress = progress;
        // The raised dots change position and size. Refresh their shadows
        // with the colors, even for a single frame under reduced motion.
        model.updateShadows();
        return moves;
    }
    const reset = () => showCell( null, 1 );
    reset();
    return {
        reset,
        showCell,
        cellAt( hit ) {
            if ( hit.object === dots ) return hit.instanceId;
            // Each triangle belongs to one cell, even at a shared rim.
            if ( hit.object === solid ) return starts.findLastIndex( ( first ) => first <= hit.face.a );
        },
    };
}
