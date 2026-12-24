import { metal } from './finishes.js';
import { boardSize, portraitPage } from './view.js';

const gold = '#ffce72';
const paper = '#fff8e7';
const ink = '#113150';
const brass = metal( '#e7b55d' );
const bronze = metal( '#456572' );
const patina = metal( '#80a99b' );

// Copy the square crop of the directory portrait. The anchor is both the
// object position and the origin of any additional magnification.
function photograph( ctx, { position = 'center 30%', scale = 1 }, image ) {
    const [ x, y ] = position
        .split( ' ' )
        .map( ( value ) => ( value === 'center' ? 0.5 : value === 'top' ? 0 : parseFloat( value ) / 100 ) );
    const side = Math.min( image.width, image.height ) / scale;
    ctx.drawImage(
        image,
        x * ( image.width - side ),
        y * ( image.height - side ),
        side,
        side,
        16,
        16,
        288,
        288,
    );
}

function caption( ctx, name, active ) {
    const mat = active ? gold : paper;
    ctx.fillStyle = mat;
    ctx.fillRect( 0, 0, 320, 16 );
    ctx.fillRect( 0, 16, 16, 288 );
    ctx.fillRect( 304, 16, 16, 288 );
    ctx.fillRect( 0, 304, 320, 126 );
    if ( !active ) {
        ctx.fillStyle = ink;
        ctx.fillRect( 5, 318, 310, 107 );
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = active ? ink : paper;
    ctx.font = 'bold 47px Georgia, serif';
    const split = name.lastIndexOf( ' ' );
    if ( split < 1 || ctx.measureText( name ).width <= 304 ) ctx.fillText( name, 160, 375, 294 );
    else {
        ctx.font = 'bold 44px Georgia, serif';
        ctx.fillText( name.slice( 0, split ), 160, 351, 294 );
        ctx.fillText( name.slice( split + 1 ), 160, 397, 294 );
    }
}

// Short lists use a single row of larger prints. Balance the two rows
// on a longer page, including the last page of a filtered directory.
function place( face, center, slot, count ) {
    const columns = count <= 3 ? count : Math.ceil( count / 2 );
    const row = slot < columns ? columns : count - columns;
    const size = count <= 2 ? 1.84 : count === 3 ? 1.32 : 1;
    face.position.copy( center );
    face.translateX( ( ( slot % columns ) - ( row - 1 ) / 2 ) * 0.716 * size );
    if ( count > 3 ) face.translateY( slot < columns ? 0.46 : -0.46 );
    face.scale.set( 0.625 * size, 0.84 * size, 1 );
}

// Leave the photograph in place when only the gold mount changes.
// A name and initials are visible before an image arrives or if it fails.
function frame( { panel, blank }, slot ) {
    const material = blank( 320, 430, { backlit: true } );
    const face = panel( material, 0, 2.115, 0.144, 1, 1 );
    const center = face.position.clone();
    const ctx = material.map.image.getContext( '2d' );
    let previous, selected;
    return ( person, index, active, count ) => {
        if ( previous === person && active === selected ) return;
        face.visible = !!person;
        if ( person !== previous && person ) {
            place( face, center, slot, count );
            face.userData.exhibit = [ 0, index, person.name ];
        }
        let photo;
        if ( ctx && person ) {
            if ( person !== previous ) {
                ctx.fillStyle = '#dbe9f2';
                ctx.fillRect( 16, 16, 288, 288 );
                ctx.fillStyle = ink;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.font = 'bold 114px Georgia, serif';
                ctx.fillText( person.initials, 160, 165 );
                if ( person.file )
                    photo = {
                        file: person.file,
                        paint( image ) {
                            photograph( ctx, person, image );
                            material.map.needsUpdate = true;
                        },
                    };
            }
            caption( ctx, person.name, active );
            material.map.needsUpdate = true;
        }
        previous = person;
        selected = active;
        return photo;
    };
}

function heading( { panel, print, blank } ) {
    const plaque = blank( 1140, 128, { backlit: true } );
    panel( plaque, 0, 3.219, 0.077, 2.84, 0.319 );
    const arrows = [ -1, 1 ].map( ( side ) => {
        const plate = print(
            160,
            128,
            ( ctx ) => {
                ctx.fillStyle = gold;
                ctx.fillRect( 0, 0, 160, 128 );
                ctx.translate( 80, 64 );
                ctx.scale( side, 1 );
                ctx.strokeStyle = ink;
                ctx.lineWidth = 13;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                ctx.moveTo( -14, -32 );
                ctx.lineTo( 18, 0 );
                ctx.lineTo( -14, 32 );
                ctx.stroke();
            },
            false,
            true,
        );
        return panel( plate, side * 1.22, 3.219, 0.085, 0.4, 0.319 );
    } );
    const ctx = plaque.map.image.getContext( '2d' );
    return ( { group, count, start }, { first, end, previous, next } ) => {
        const paged = count > boardSize;
        arrows[ 0 ].visible = arrows[ 1 ].visible = paged;
        arrows[ 0 ].userData.exhibit = [ 0, previous, 'Previous portraits' ];
        arrows[ 1 ].userData.exhibit = [ 0, next, 'Next portraits' ];
        if ( !ctx ) return;
        ctx.fillStyle = ink;
        ctx.fillRect( 0, 0, 1140, 128 );
        if ( !paged ) {
            ctx.fillStyle = gold;
            ctx.font = 'bold 74px Georgia, serif';
            ctx.fillText( 'CM³', 82, 91 );
            ctx.fillRect( 277, 24, 4, 80 );
        }
        ctx.fillStyle = paper;
        ctx.font = 'bold 70px Georgia, serif';
        ctx.fillText( group, paged ? 225 : 327, 89, paged ? 335 : 752 );
        if ( paged ) {
            ctx.fillStyle = gold;
            ctx.font = 'bold 58px Georgia, serif';
            ctx.textAlign = 'right';
            ctx.fillText( first - start + 1 + '–' + ( end - start ) + ' of ' + count, 921, 86, 329 );
            ctx.textAlign = 'left';
        }
        plaque.map.needsUpdate = true;
    };
}

function directory( model, people ) {
    const title = heading( model );
    // One continuous rail supports each row, even on a partly filled board.
    for ( const y of [ 2.575, 1.655 ] ) {
        model.bevel( 0, y, 0.101, 2.84, 0.877, 0.074, bronze );
        model.box( 0, y, 0.139, 2.76, 0.014, 0.006, brass );
    }
    const frames = Array.from( { length: boardSize }, ( _, i ) => frame( model, i ) );
    let previous, selected;
    return ( index = 0, active = false ) => {
        const person = people[ index ];
        const page = portraitPage( index, person.start, person.count );
        const { first, end } = page;
        const next = active ? index : null;
        if ( previous === first && selected === next ) return;
        const photos = [];
        for ( const [ i, update ] of frames.entries() ) {
            const id = first + i;
            const photo = update( id < end ? people[ id ] : null, id, id === next, end - first );
            if ( photo ) photos.push( photo );
        }
        if ( previous !== first ) {
            title( person, page );
            model.replacePhotos( photos );
        }
        previous = first;
        selected = next;
    };
}

// A photograph and its nameplate share the same target. Leave the complete
// photograph visible even when its proportions differ from its neighbors.
function classPhoto( { bevel, panel, picture, blank }, file, name, slot ) {
    const x = ( slot % 2 ? 1 : -1 ) * 0.596;
    const y = slot < 2 ? 2.84 : 1.73;
    bevel( x, y, 0.115, 1.139, 1.062, 0.095, paper );
    panel( picture( file, 1.08 / 0.797, true, true ), x, y + 0.105, 0.165, 1.08, 0.797 );
    const plate = blank( 540, 104, { backlit: true } );
    panel( plate, x, y - 0.4, 0.165, 1.08, 0.208 );
    const ctx = plate.map.image.getContext( '2d' );
    let selected;
    return ( active ) => {
        if ( !ctx || active === selected ) return;
        selected = active;
        ctx.fillStyle = active ? gold : ink;
        ctx.fillRect( 0, 0, 540, 104 );
        ctx.fillStyle = active ? ink : paper;
        ctx.font = 'bold 63px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText( name, 270, 55, 510 );
        plate.map.needsUpdate = true;
    };
}

export function noticeboard( model, room ) {
    const { box, at, display } = model;
    for ( const x of [ -1.324, 1.324 ] ) {
        box( x, 0.658, 0, 0.115, 1.316, 0.115, bronze );
        box( x, 0.109, 0, 0.221, 0.218, 0.221, bronze );
        box( x, 0.246, 0, 0.156, 0.055, 0.156, brass );
    }
    box( 0, 2.285, 0, 3.02, 2.33, 0.14, bronze );
    box( 0, 1.12, 0, 3.082, 0.06, 0.301, brass );
    box( 0, 3.452, 0, 3.16, 0.08, 0.353, patina );
    box( 0, 3.512, 0, 3.055, 0.048, 0.259, bronze );
    const showDirectory = display( 0, () => directory( model, room.portraits ) );
    for ( const side of [ -1, 1 ] ) {
        box( side * 1.322, 2.285, -0.079, 0.024, 2.02, 0.021, brass );
        box( side * 1.322, 2.285, -0.092, 0.106, 0.106, 0.021, brass, 0, Math.PI / 4 );
    }
    // The class photos hang on the other face of this same noticeboard.
    const photos = [];
    at( 0, 0, 0, Math.PI, () => {
        room.east.files.forEach( ( file, i ) => {
            const name = room.east.names[ i ];
            photos.push( display( [ 3, i, name ], () => classPhoto( model, file, name, i ) ) );
        } );
    } );
    function selectPortrait( { index, active, graduate } = {} ) {
        showDirectory( index, active );
        photos.forEach( ( mark, i ) => mark( graduate === i ) );
    }
    selectPortrait( room.portrait );
    return selectPortrait;
}
