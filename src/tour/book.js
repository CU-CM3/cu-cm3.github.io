import { BoxGeometry, Float32BufferAttribute, PlaneGeometry } from 'three';
import { cloth } from './finishes.js';

const ink = '#203d60';
const trim = '#fbf9ee';
const width = 1.176;
const thickness = 0.145;
const base = 1.085;
const segments = 32;
const rows = 6;
const turnTime = 500;

// The paper rises out of the binding, then drapes over the fore edge.
// Both the printed sheet and the cut edges use the same profile.
function pageHeight( x ) {
    const t = 2 * Math.abs( x );
    return 1 - 0.37 * Math.exp( -14 * t ) - 0.21 * t * t;
}

function pages() {
    // The bindings, page edges and printed sheet meet along one curve.
    // Tint the cut edge of one solid block to show the individual signatures.
    const block = new BoxGeometry( 1, 1, 1, 2 * segments, 12 );
    const p = block.attributes.position;
    const colors = [];
    for ( let i = 0; i < p.count; i++ ) {
        const t = p.getY( i ) + 0.5;
        const seam = Math.round( 12 * t ) % 4 === 0 && t < 1;
        const tint = seam ? 0.72 : 1;
        colors.push( tint, tint ** 1.31, tint ** 1.76 );
        p.setY( i, t * pageHeight( p.getX( i ) ) - 0.5 );
    }
    block.setAttribute( 'color', new Float32BufferAttribute( colors, 3 ) );
    block.computeVertexNormals();
    return block;
}

// The ribbon slips between the signatures, folds over the cover and
// crosses the edge of the writing pad before it rests on the oak.
function bookmark() {
    const path = [
        [ 0.424, 1.14 ],
        [ 0.48, 1.14 ],
        [ 0.498, 1.134 ],
        [ 0.513, 1.106 ],
        [ 0.52, 1.073 ],
        [ 0.535, 1.049 ],
        [ 0.579, 1.032 ],
        [ 0.602, 1.013 ],
        [ 0.634, 1.006 ],
        [ 0.683, 1.006 ],
    ];
    // Bend a single strip. Offset each pair of faces along the local normal
    // so the thickness stays constant at the folds. Notch the loose end.
    const last = path.length - 1;
    const ribbon = new BoxGeometry( 1, 1, 1, 2, 1, last );
    ribbon.type = 'RibbonGeometry';
    const p = ribbon.attributes.position;
    for ( let i = 0; i < p.count; i++ ) {
        const j = Math.round( ( p.getZ( i ) + 0.5 ) * last );
        const [ z, y ] = path[ j ];
        const [ a, b ] = path[ Math.max( 0, j - 1 ) ];
        const [ c, d ] = path[ Math.min( last, j + 1 ) ];
        const t = ( p.getY( i ) * 0.012 ) / Math.hypot( c - a, d - b );
        const notch = j === last && p.getX( i ) === 0 ? 0.024 : 0;
        p.setXYZ( i, p.getX( i ) * 0.056, y + ( c - a ) * t, z - ( d - b ) * t - notch );
    }
    ribbon.computeVertexNormals();
    return ribbon;
}

function paragraph( ctx, text, size, weight, names = false ) {
    const font = weight + ' ' + size + 'px Georgia, serif';
    ctx.font = font;
    if ( names )
        text = text
            .split( ', ' )
            .map( ( name ) =>
                ctx.measureText( name ).width < 404 ? name.replaceAll( ' ', '\u00a0' ) : name,
            )
            .join( ', ' );
    const lines = [];
    let line = '';
    for ( const word of text.split( ' ' ) ) {
        // A long model name can span several lines. Break at an existing
        // hyphen or dash, keeping each symbol in the printed title.
        const parts = ctx.measureText( word ).width > 420 ? word.match( /[^–-]*[–-]|[^–-]+/g ) : [ word ];
        for ( const [ i, part ] of parts.entries() ) {
            const next = ( line && !i ? line + ' ' : line ) + part;
            if ( line && ctx.measureText( next ).width > 420 ) {
                lines.push( line );
                line = part;
            } else line = next;
        }
    }
    lines.push( line );
    // Move a whole word down before reducing the title size. A dash
    // at the end of a line marks a word that continues on the next one.
    if ( weight === 'bold' && !names ) {
        for ( let i = 1; i < lines.length; i++ ) {
            const before = lines[ i - 1 ];
            const split = before.lastIndexOf( ' ' );
            if ( lines[ i ].length >= 4 || split < 4 || /[–-]$/.test( before ) ) continue;
            const joined = before.slice( split + 1 ) + ' ' + lines[ i ];
            if ( ctx.measureText( joined ).width > 420 ) continue;
            lines[ i - 1 ] = before.slice( 0, split );
            lines[ i ] = joined;
        }
    }
    const step = size * 1.2;
    return {
        height: lines.length * step,
        fits: lines.every( ( text ) => ctx.measureText( text ).width <= 420 ),
        shortLine: lines.length > 1 && lines.some( ( text ) => text.length < 4 ),
        draw( y ) {
            ctx.font = font;
            ctx.fillStyle = ink;
            lines.forEach( ( text, i ) => ctx.fillText( text, 252, y + ( i + 0.5 ) * step, 420 ) );
        },
    };
}

function imprint( ctx, side, { title, authors, source, folio, year, saved } ) {
    // The margins, running head and folio stay in place as the text changes.
    const left = side < 0;
    const paper = ctx.createLinearGradient( left ? 504 : 0, 0, left ? 0 : 504, 0 );
    paper.addColorStop( 0, '#d8c8af' );
    paper.addColorStop( 0.12, '#fffaf0' );
    paper.addColorStop( 1, '#fffdf6' );
    ctx.fillStyle = paper;
    ctx.fillRect( 0, 0, 504, 704 );
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText( left ? 'CM³' : String( year ), 252, 81 );
    ctx.fillStyle = '#ae7844';
    ctx.fillRect( 144, 131, 216, 5 );
    ctx.fillRect( 74, 624, 122, 3 );
    ctx.fillRect( 308, 624, 122, 3 );
    if ( left ) {
        ctx.save();
        ctx.translate( 252, 626 );
        ctx.rotate( Math.PI / 4 );
        ctx.fillRect( -8, -8, 16, 16 );
        ctx.restore();
    } else {
        ctx.font = 'bold 34px Georgia, serif';
        ctx.fillText( String( folio ), 252, 627 );
        if ( saved ) {
            // Match the bookmark on the reading-list button.
            ctx.fillStyle = '#af3030';
            ctx.beginPath();
            ctx.moveTo( 376, 0 );
            ctx.lineTo( 448, 0 );
            ctx.lineTo( 448, 114 );
            ctx.lineTo( 412, 90 );
            ctx.lineTo( 376, 114 );
            ctx.fill();
        }
    }
    // Fit the whole citation, including long lists of collaborators.
    if ( left ) {
        let size = 54;
        let block;
        do {
            block = paragraph( ctx, title, size--, 'bold' );
        } while ( size >= 18 && ( block.height > 418 || !block.fits ) );
        // A small reduction can keep an article or preposition with the
        // next word. Keep the larger type if wrapping does not improve.
        const minimum = Math.max( 18, Math.round( ( size + 1 ) * 0.9 ) );
        for ( ; block.shortLine && size >= minimum; size-- ) {
            const next = paragraph( ctx, title, size, 'bold' );
            if ( next.fits && next.height <= 418 && !next.shortLine ) block = next;
        }
        block.draw( 368 - block.height / 2 );
    } else {
        let size = 43;
        let names, venue;
        do {
            names = paragraph( ctx, authors, size, 'bold', true );
            venue = paragraph( ctx, source, Math.round( size * 0.86 ), 'italic' );
            size--;
        } while ( size >= 16 && ( names.height + venue.height > 376 || !names.fits || !venue.fits ) );
        const y = 370 - ( names.height + venue.height + 60 ) / 2;
        names.draw( y );
        ctx.fillStyle = '#ae7844';
        ctx.fillRect( 214, y + names.height + 28, 76, 4 );
        venue.draw( y + names.height + 60 );
    }
}

// Turn a sheet about the spine. Each strip keeps its original length.
// The outer edge leads the fold, with a slight twist from top to bottom.
// Running the opposite face backwards gives the same surface and upright text.
const strips = Array.from( { length: segments }, ( _, i ) => {
    const dx = width / ( 2 * segments );
    const height = ( j ) => thickness * pageHeight( j / ( 2 * segments ) );
    const dz = height( i + 1 ) - height( i );
    return { length: Math.hypot( dx, dz ), slope: Math.atan2( dz, dx ) };
} );

function bend( geometry, side, fraction ) {
    const { position } = geometry.attributes;
    const rotation = fraction * Math.PI;
    for ( let j = 0; j <= rows; j++ ) {
        const angle = rotation + side * Math.sin( rotation ) * 0.36 * ( j / rows - 0.5 );
        const curl = side * Math.sin( angle ) * 1.24;
        const tilt = Math.cos( angle );
        let x = 0;
        let z = thickness * pageHeight( 0 ) + ( fraction ? 0.001 : 0 );
        for ( let i = 0; i <= segments; i++ ) {
            const k = j * ( segments + 1 ) + ( side > 0 ? i : segments - i );
            position.setXYZ( k, side * x, ( 0.5 - j / rows ) * 0.813, z );
            if ( i === segments ) break;
            const { length, slope } = strips[ i ];
            const direction = angle + tilt * slope + curl * ( ( i + 0.5 ) / segments - 0.5 );
            x += length * Math.cos( direction );
            z += length * Math.sin( direction );
        }
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
}

function leaf( { display, own, blank, panel }, side ) {
    const shape = own( new PlaneGeometry( 1, 1, segments, rows ) );
    const paper = blank( 504, 704 );
    const face = display( [ 1, side ], () => panel( paper, 0, base + 0.002, 0.07, 1, 1, true, shape ) );
    const ctx = paper.map.image.getContext( '2d' );
    let previous;
    return {
        write( record ) {
            if ( !ctx ) return;
            imprint( ctx, side, record );
            paper.map.needsUpdate = true;
        },
        show( visible, fraction = 0 ) {
            face.visible = visible;
            if ( !visible || fraction === previous ) return;
            bend( shape, side, fraction );
            face.castShadow = fraction > 0;
            previous = fraction;
        },
    };
}

function spread( model ) {
    const left = leaf( model, -1 );
    const right = leaf( model, 1 );
    return {
        left,
        right,
        write( record ) {
            if (
                this.page === record.page &&
                this.saved === record.saved &&
                this.folio === record.folio
            )
                return;
            if ( this.page !== record.page ) left.write( record );
            this.page = record.page;
            this.folio = record.folio;
            this.saved = record.saved;
            right.write( record );
        },
        show( visible ) {
            left.show( visible );
            right.show( visible );
        },
    };
}

export function openBook( model, initial ) {
    const { bevel, shape, updateShadows } = model;
    bevel( 0, 1.063, 0.07, 1.265, 0.044, 0.874, ink );
    shape( pages, 0, base + thickness / 2, 0.07, width, thickness, 0.819, trim );
    shape( bookmark, 0.172, 0, 0, 1, 1, 1, cloth( '#bb3933' ) );

    // Reuse two spreads, regardless of the size of the bibliography.
    let current = spread( model );
    let other = spread( model );
    let start;
    let lifted = false;
    current.write( initial );
    current.show( true );
    other.show( false );

    return ( record, now, animate ) => {
        if ( current.page !== record.page ) {
            const reverse = start !== undefined && other.page === record.page;
            const elapsed = reverse ? Math.max( 0, turnTime - ( now - start ) ) : 0;
            other.write( record );
            [ current, other ] = [ other, current ];
            start = now - elapsed;
        } else current.write( record );
        if ( start === undefined ) return false;
        const t = ( now - start ) / turnTime;
        if ( !animate || t >= 1 ) {
            current.show( true );
            other.show( false );
            start = undefined;
            // A direct jump only changes the ink. Clear the shadow if
            // this jump interrupted a sheet that was already in the air.
            if ( lifted ) updateShadows();
            lifted = false;
            return false;
        }

        // A shared or saved list can run in any bibliography order.
        const forward = current.folio >= other.folio;
        const first = forward ? other : current;
        const last = forward ? current : other;
        const progress = t * t * ( 3 - 2 * t );
        const angle = forward ? progress : 1 - progress;
        first.left.show( angle < 1 );
        first.right.show( angle < 1, angle );
        last.left.show( angle > 0, 1 - angle );
        last.right.show( angle > 0 );
        const moving = angle > 0 && angle < 1;
        if ( moving || lifted ) updateShadows();
        lifted = moving;
        return true;
    };
}
