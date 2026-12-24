import { headline } from './screen-text.js';

const width = 960;
const masthead = 132;
const footer = 184;
const margin = 42;
const navy = '#0c3158';
const gold = '#ffd17b';
const paper = '#fffdf6';

function page( ctx, { title, date, count, photo } ) {
    const { height } = ctx.canvas;
    const bottom = height - footer;
    ctx.fillStyle = paper;
    ctx.fillRect( 0, 0, width, height );
    ctx.fillStyle = navy;
    ctx.fillRect( 0, 0, width, masthead );
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = gold;
    ctx.font = 'bold 75px Georgia, serif';
    ctx.fillText( 'CM³', margin, 70 );
    ctx.fillStyle = paper;
    ctx.fillText( 'News', 231, 70 );
    ctx.font = 'bold 48px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText( date, width - margin, 69, 451 );
    ctx.fillStyle = gold;
    ctx.fillRect( 0, masthead - 8, width, 8 );
    ctx.fillStyle = navy;
    ctx.textAlign = 'left';
    const { rows, leading } = headline( ctx, title, width - 2 * margin, 316, 70 );
    const y = bottom - 34 - leading * rows.length;
    rows.forEach( ( row, i ) =>
        ctx.fillText( row, margin, y + ( i + 0.5 ) * leading, width - 2 * margin ),
    );
    const lower = y - 33;
    const top = masthead + 24;
    ctx.fillStyle = '#e4eef3';
    ctx.fillRect( margin, top, width - margin * 2, lower - top );
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6d88a1';
    ctx.font = 'bold 124px Georgia, serif';
    ctx.fillText( 'CM³', width / 2, ( top + lower ) / 2 );
    if ( count > 1 ) {
        const segment = ( width - margin * 2 + 10 ) / count;
        for ( let i = 0; i < count; i++ ) {
            ctx.fillStyle = i === photo ? '#187585' : '#bad3d8';
            ctx.fillRect( margin + i * segment, lower, segment - 10, 13 );
        }
    }
    return { top, lower };
}

function controls( ctx, { total, number } ) {
    const y = ctx.canvas.height - footer;
    ctx.fillStyle = navy;
    ctx.fillRect( 0, y, width, footer );
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = paper;
    ctx.font = 'bold 62px Arial, sans-serif';
    ctx.fillText( 'Story ' + number + ' of ' + total, width / 2, y + footer / 2, 506 );
    if ( total === 1 ) return;
    ctx.strokeStyle = gold;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for ( const side of [ -1, 1 ] ) {
        const x = width / 2 + side * 355;
        const mid = y + footer / 2;
        ctx.beginPath();
        ctx.moveTo( x - side * 12, mid - 39 );
        ctx.lineTo( x + side * 31, mid );
        ctx.lineTo( x - side * 12, mid + 39 );
        ctx.stroke();
    }
}

// Use a single texture for the whole monitor. A different filter can
// change the page number without changing or reloading the photograph.
export function newsScreen( model, widthOnDesk, heightOnDesk, initial ) {
    const height = Math.round( ( width * heightOnDesk ) / widthOnDesk );
    const screen = model.blank( width, height, { backlit: true } );
    const panel = model.panel( screen, 0, 0, 0, widthOnDesk, heightOnDesk );
    const ctx = screen.map.image.getContext( '2d' );
    let current;
    let imageArea;
    function show( display ) {
        const previous = current;
        current = display;
        if ( !ctx ) return;
        if ( previous?.title !== display.title || previous?.file !== display.file ) {
            imageArea = page( ctx, display );
            const { top, lower } = imageArea;
            function paint( image ) {
                const w = width - 2 * margin;
                const h = lower - top;
                const factor = Math.min( w / image.width, h / image.height );
                const iw = image.width * factor;
                const ih = image.height * factor;
                ctx.fillStyle = '#e4eef3';
                ctx.fillRect( margin, top, w, h );
                ctx.drawImage( image, ( width - iw ) / 2, top + ( h - ih ) / 2, iw, ih );
                screen.map.needsUpdate = true;
            }
            model.replacePhotos( display.file ? [ { file: display.file, paint } ] : [] );
        } else if ( previous.number === display.number && previous.total === display.total ) return;
        controls( ctx, display );
        screen.map.needsUpdate = true;
    }
    panel.userData.pick = ( { x, y } ) => {
        if ( current.total > 1 && y <= footer / height ) {
            if ( x < 0.33 ) return [ 0, 'previous', 'Previous story' ];
            if ( x > 0.67 ) return [ 0, 'next', 'Next story' ];
        }
        if (
            current.file &&
            imageArea &&
            ( 1 - y ) * height < imageArea.lower &&
            ( 1 - y ) * height > imageArea.top
        )
            return [ 0, 'photo', 'View photo' ];
        return 0;
    };
    show( initial );
    return show;
}
