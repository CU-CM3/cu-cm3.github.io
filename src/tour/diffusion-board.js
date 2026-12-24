import {
    BoxGeometry,
    Color,
    InstancedMesh,
    Matrix4,
    Mesh,
    MeshStandardMaterial,
    PlaneGeometry,
} from 'three';
import { diffusionProfile, endSite, sites, siteShare } from './diffusion.js';
import { roundedBox } from './profiles.js';
import { clamp } from './view.js';

const spacing = 0.22;
const height = 0.574;
const bases = [ 0.207, -0.765 ];
const sea = new Color( '#45d7cf' );
const honey = new Color( '#ffb046' );
const chalk = new Color( '#fff7d7' );

// The scales on the two racks are fixed relative to each other. Only
// the thin strips above them need new lettering when a reading changes.
function drawPlate( ctx ) {
    ctx.translate( 640, 352 );
    ctx.scale( 320, 320 );
    ctx.fillStyle = '#173b43';
    ctx.fillRect( -2, -1.1, 4, 2.2 );
    ctx.textAlign = 'center';
    ctx.font = 'bold 0.135px sans-serif';
    for ( const site of sites ) {
        const x = site * spacing;
        for ( const base of bases ) {
            const top = -base - height;
            const shade = ctx.createLinearGradient( x - 0.09, top, x + 0.09, top );
            shade.addColorStop( 0, '#0c242f' );
            shade.addColorStop( 0.44, '#123039' );
            shade.addColorStop( 1, '#0a202b' );
            ctx.fillStyle = shade;
            ctx.fillRect( x - 0.09, top, 0.18, height );
            ctx.fillStyle = '#345158';
            for ( let i = 1; i < 4; i++ )
                ctx.fillRect( x - 0.055, top + ( i * height ) / 4, 0.11, 0.006 );
        }
        ctx.fillStyle = site ? '#b5dbd9' : '#fcdda2';
        if ( site % 2 === 0 ) ctx.fillText( String( site ).replace( '-', '−' ), x, 1.026 );
        else ctx.fillRect( x - 0.007, 0.91, 0.014, 0.058 );
    }
}

function header( material, reach, share, site, step, first ) {
    const { map } = material;
    const ctx = map.image.getContext( '2d' );
    if ( !ctx ) return;
    ctx.fillStyle = '#173b43';
    ctx.fillRect( 0, 0, 1152, 64 );
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = first ? '#73e8e5' : '#ffcd77';
    ctx.fillText( 'Reach ' + reach, 0, 49 );
    ctx.font = '46px sans-serif';
    ctx.fillStyle = '#e0ecea';
    ctx.textAlign = 'center';
    ctx.fillText( first ? 'Step ' + step : 'Site ' + site, 576, 48 );
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fffcde';
    ctx.font = 'bold 50px sans-serif';
    ctx.fillText( share, 1150, 50 );
    map.needsUpdate = true;
}

function mount( { own, panel, print, blank, shade } ) {
    // The panel is just in front of the historic seminar announcement.
    // Attach every fitting to it so the wall cuts away as a single unit.
    const face = panel(
        print( 1280, 704, drawPlate ),
        0.36,
        2.22,
        0.15,
        1,
        1,
        false,
        own( new PlaneGeometry( 4.02, 2.211 ) ),
    );
    const { clippingPlanes } = face.material;
    const target = {
        exhibit: 3,
        pick( uv, ray, item, point ) {
            const x = face.worldToLocal( point.clone() ).x;
            const site = clamp( Math.round( x / spacing ), -endSite, endSite );
            return [ 3, { site }, 'Site ' + site ];
        },
    };
    face.userData = target;

    function material( color ) {
        const finish = own( new MeshStandardMaterial( { color, roughness: 0.42, clippingPlanes } ) );
        finish.onBeforeCompile = shade;
        return finish;
    }
    function fit( geometry, finish, x, y, z ) {
        const part = new Mesh( geometry, finish );
        part.userData = target;
        part.position.set( x, y, z );
        part.receiveShadow = true;
        face.add( part );
        return part;
    }

    const brass = material( '#f4bd69' );
    const edge = material( '#10263d' );
    const rail = own( new BoxGeometry( 3.86, 0.042, 0.179 ) );
    const strip = own( new PlaneGeometry( 3.73, 0.206 ) );
    const foot = own( roundedBox( 0.195, 0.075, 0.046, 2, 0.012 ) );
    const headers = [];
    const sliders = [];
    for ( const y of bases ) {
        const ink = blank( 1152, 64 );
        ink.clippingPlanes = clippingPlanes;
        fit( strip, ink, 0, y + 0.716, 0.004 );
        headers.push( ink );
        fit( rail, edge, 0, y - 0.021, 0.09 );
        fit( rail, brass, 0, y - 0.022, 0.102 ).scale.y = 0.38;
        sliders.push( fit( foot, brass, 0, y - 0.022, 0.206 ) );
    }
    const posts = own(
        new InstancedMesh( own( roundedBox( 1, 1, 1, 1, 0.064 ) ), material( 0xffffff ), 2 * sites.length ),
    );
    posts.userData = target;
    posts.receiveShadow = true;
    face.add( posts );
    const matrix = new Matrix4();
    let last;
    return ( state ) => {
        face.visible = !!state;
        if ( !state || last === state ) return;
        last = state;
        const { step, reach, site } = state;
        const { near, far, peak } = diffusionProfile( state );
        let position = 0;
        for ( const [ index, row ] of [ near, far ].entries() ) {
            sliders[ index ].position.x = site * spacing;
            header( headers[ index ], index ? reach : 1, siteShare( row, site ), site, step, !index );
            for ( const [ i, value ] of row.entries() ) {
                if ( !value ) continue;
                const rise = ( value * height ) / peak;
                matrix.makeScale( 0.167, rise, 0.139 );
                matrix.setPosition( sites[ i ] * spacing, bases[ index ] + rise / 2, 0.081 );
                posts.setMatrixAt( position, matrix );
                posts.setColorAt( position, sites[ i ] === site ? chalk : index ? honey : sea );
                position++;
            }
        }
        posts.count = position;
        posts.instanceMatrix.needsUpdate = true;
        posts.instanceColor.needsUpdate = true;
        posts.computeBoundingSphere();
    };
}

export function diffusionBoard( model, east ) {
    let update;
    return ( state ) => {
        if ( state && !update )
            east( () => {
                update = mount( model );
            } );
        update?.( state );
    };
}
