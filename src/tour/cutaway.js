import { DoubleSide, Mesh, MeshStandardMaterial, Plane, PlaneGeometry, Vector3 } from 'three';
import { wallHeight } from './view.js';

export const sillHeight = 0.075;
const rise = ( wallHeight - sillHeight ) / 2;
const midpoint = sillHeight + rise;
const limit = 0.265;
// Travel one wall height plus the depth of the projecting trim. At either
// limit the section falls outside even the widest cornice.
const travel = ( 2 * rise + 0.5 ) / limit;

// A section through a room slopes down toward the visitor. At an end-on
// view the two side walls have the same profile. A wall is completely clear
// of the section once the camera turns about 15 degrees past its edge.
export function cutaway( own, { shade, shadeWall } ) {
    const sides = new Map();
    const covers = new WeakMap();
    let plaster;
    const vertex = new Vector3();

    // A photograph can appear in different locations. The material belongs
    // to one side, while the texture and the lighting program remain shared.
    function mount( side, original, solid = false ) {
        if ( !side || original.clippingPlanes ) return original;
        if ( !sides.has( side ) )
            sides.set( side, { planes: [ new Plane() ], copies: new WeakMap(), solids: [] } );
        const { planes, copies, solids } = sides.get( side );
        if ( !copies.has( original ) ) {
            const material = own( original.clone() );
            material.clippingPlanes = planes;
            material.onBeforeCompile = ( shader, renderer ) => {
                original.onBeforeCompile( shader, renderer );
                shadeWall( shader, side );
            };
            // The inside face closes the section through a solid fitting.
            if ( solid ) {
                material.side = DoubleSide;
                // Near an edge-on view the wall depth varies sharply across
                // one pixel. Keep the cut surfaces behind the cap at the seam.
                material.polygonOffsetFactor = 0.8;
                material.polygonOffsetUnits = 1;
                solids.push( material );
            }
            copies.set( original, material );
        }
        return copies.get( original );
    }

    // Close the exposed edge with the same miter as the wall below it.
    // Only this section plane moves. All surfaces, photographs and door
    // fittings stay at their original coordinates, even during a drag.
    function cap( group, radius, matrix, { offset = -0.085, depth = 0.27, color } = {} ) {
        if ( !plaster ) {
            plaster = own(
                new MeshStandardMaterial( {
                    color: '#eae0ce',
                    roughness: 0.83,
                    clippingPlanes: [
                        new Plane( new Vector3( 0, 1, 0 ), -sillHeight ),
                        new Plane( new Vector3( 0, -1, 0 ), wallHeight ),
                    ],
                } ),
            );
        }
        const geometry = own( new PlaneGeometry() );
        const p = geometry.attributes.position;
        for ( let i = 0; i < p.count; i++ ) {
            const z = offset - p.getY( i ) * depth;
            vertex.set( 2 * p.getX( i ) * ( radius - z ), 0, z ).applyMatrix4( matrix );
            p.setXYZ( i, vertex.x, 0, vertex.z );
        }
        geometry.computeVertexNormals();
        const surface = color ? own( plaster.clone() ) : plaster;
        if ( color ) surface.color.set( color );
        surface.onBeforeCompile = shade;
        const edge = new Mesh( geometry, surface );
        edge.name = 'Section';
        edge.receiveShadow = true;
        edge.matrixAutoUpdate = false;
        group.add( edge );
        covers.set( group, { edge, slope: rise / ( radius + 0.1 ) } );
    }

    function cut( edge, plane, partial ) {
        edge.visible = partial;
        if ( !partial ) return;
        // Tilt the strip to the cut plane without stretching its footprint.
        const n = plane.normal;
        edge.matrix.elements[ 1 ] = -n.x / n.y;
        edge.matrix.elements[ 9 ] = -n.z / n.y;
        edge.matrix.elements[ 13 ] = -plane.constant / n.y;
        edge.matrixWorldNeedsUpdate = true;
        // A cornice can still meet the clipping plane after the cut has
        // cleared the plaster. Stop biasing the wall once no seam remains.
        const corners = edge.geometry.attributes.position;
        let low = Infinity;
        let high = -Infinity;
        for ( let i = 0; i < corners.count; i++ ) {
            const { y } = vertex.fromBufferAttribute( corners, i ).applyMatrix4( edge.matrix );
            low = Math.min( low, y );
            high = Math.max( high, y );
        }
        edge.visible = low < wallHeight && high > sillHeight;
    }

    function update( walls, yaw ) {
        const x = Math.sin( yaw );
        const z = Math.cos( yaw );
        const facing = { west: x, north: z, east: -x, south: -z };
        for ( const [ side, group ] of walls ) {
            group.visible = facing[ side ] > -limit;
            if ( !group.visible ) continue;
            const { edge, slope } = covers.get( group );
            const { planes, solids } = sides.get( side );
            const plane = planes[ 0 ];
            plane.normal.set( -slope * x, -1, -slope * z );
            plane.constant = midpoint + travel * facing[ side ];
            plane.normalize();
            cut( edge, plane, facing[ side ] < limit );
            for ( const surface of solids ) surface.polygonOffset = edge.visible;
        }
    }

    return { mount, cap, update };
}

// Three.js raycasting tests the original surface, including the part that
// the section has removed from the view.
export function insideSection( { object, point } ) {
    const planes = object.material.clippingPlanes;
    return !planes || planes.every( ( plane ) => plane.distanceToPoint( point ) >= 0 );
}
