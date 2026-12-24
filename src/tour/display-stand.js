import { BoxGeometry, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';

// A movable display has its own transforms and pointer targets. The studio
// still owns its resources and lights it in the same way as the room.
export function standParts( { own, shade }, exhibit, fallback ) {
    const box = own( new BoxGeometry() );
    const face = own( new PlaneGeometry() );
    function finish( color, roughness = 0.58 ) {
        const material = own( new MeshStandardMaterial( { color, roughness } ) );
        material.onBeforeCompile = shade;
        return material;
    }
    function piece( parent, geometry, material, x, y, z, w, h, d, pick = fallback ) {
        const part = new Mesh( geometry, material );
        part.scale.set( w, h, d );
        part.position.set( x, y, z );
        part.receiveShadow = true;
        part.userData = { exhibit, pick };
        parent.add( part );
        return part;
    }
    return { box, face, finish, piece };
}
