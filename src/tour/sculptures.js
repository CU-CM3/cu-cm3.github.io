import {
    BufferGeometry,
    DoubleSide,
    Float32BufferAttribute,
    LineBasicMaterial,
    LineSegments,
    Mesh,
    MeshLambertMaterial,
    PlaneGeometry,
    SphereGeometry,
    Vector3,
} from 'three';
import { sphereMesh } from '../../js/sphere-mesh.js';

function sculpture( { scene, own }, geometry, color, lines, center ) {
    const solid = new Mesh(
        own( geometry ),
        own(
            new MeshLambertMaterial( {
                color,
                side: DoubleSide,
                polygonOffset: true,
                polygonOffsetFactor: 1,
                polygonOffsetUnits: 1,
            } ),
        ),
    );
    const wire = new LineSegments(
        own( new BufferGeometry() ).setAttribute( 'position', new Float32BufferAttribute( lines, 3 ) ),
        own( new LineBasicMaterial( { color: '#113c65' } ) ),
    );
    solid.position.copy( center );
    solid.userData.exhibit = wire.userData.exhibit = 1;
    solid.castShadow = solid.receiveShadow = true;
    solid.add( wire );
    scene.add( solid );
}

export function globe( model ) {
    const center = new Vector3( 0.3, 2, 0.3 );
    const radius = 1.06;
    const { sites, edges } = sphereMesh();
    const lines = [];
    // Sample the same bisector arcs as the home page, including the rear hemisphere.
    for ( const { m, d, from, to } of edges ) {
        const point = new Vector3();
        const direction = new Vector3( ...d );
        for ( let i = 0; i <= 6; i++ ) {
            point.fromArray( m ).addScaledVector( direction, from + ( ( to - from ) * i ) / 6 );
            point.setLength( radius + 0.004 );
            if ( i ) lines.push( ...point );
            if ( i < 6 ) lines.push( ...point );
        }
    }
    for ( const site of sites ) {
        const point = new Vector3( ...site ).multiplyScalar( radius ).add( center );
        model.sphere( ...point, 0.036, 0.036, 0.036, '#173e63' );
    }
    sculpture( model, new SphereGeometry( radius, 64, 48 ), '#65bdfb', lines, center );
}

export function surface( model ) {
    const sheet = new PlaneGeometry( 2.2, 2.2, 32, 32 );
    const vertices = sheet.attributes.position;
    const lines = [];
    function point( x, z ) {
        return [ x, 0.5 * Math.cos( 2.6 * x ) - 0.48 * Math.cos( 2.6 * z ), z ];
    }
    for ( let i = 0; i < vertices.count; i++ ) {
        const x = vertices.getX( i );
        const z = vertices.getY( i );
        vertices.setXYZ( i, ...point( x, z ) );
        if ( i % 33 === 32 || Math.floor( i / 33 ) % 2 ) continue;
        const next = vertices.getX( i + 1 );
        lines.push( ...point( x, z ), ...point( next, z ), ...point( z, x ), ...point( z, next ) );
    }
    sheet.computeVertexNormals();
    sculpture( model, sheet, '#49b7d8', lines, new Vector3( 0.32, 1.96, 0.32 ) );
}
