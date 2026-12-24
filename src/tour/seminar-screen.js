import { headline } from './screen-text.js';

const width = 1448;
const height = 800;
const header = 144;
const ink = '#103552';
const teal = '#006b72';
const gold = '#ffd178';
const paper = '#fffdf6';

function arrow( ctx, center, side ) {
    const y = header / 2;
    ctx.strokeStyle = gold;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo( center - side * 10, y - 29 );
    ctx.lineTo( center + side * 17, y );
    ctx.lineTo( center - side * 10, y + 29 );
    ctx.stroke();
}

function calendar( ctx, page, target ) {
    const divider = 920;
    ctx.fillStyle = ink;
    ctx.fillRect( 0, 0, width, height );
    ctx.fillStyle = paper;
    ctx.fillRect( 0, header, divider, height - header );
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 75px Georgia, serif';
    ctx.fillText( page.month, divider / 2, 74, divider - 2 * header );
    if ( page.earlier !== undefined ) {
        arrow( ctx, header / 2, -1 );
        target( 0, 0, header, header, page.earlier, 'Earlier month' );
    }
    if ( page.later !== undefined ) {
        arrow( ctx, divider - header / 2, 1 );
        target( divider - header, 0, header, header, page.later, 'Later month' );
    }

    const margin = 26;
    const cell = ( divider - 2 * margin ) / 7;
    const top = header + 86;
    const rows = Math.ceil( ( page.firstWeekday + page.daysInMonth ) / 7 );
    const step = ( height - top - margin ) / rows;
    ctx.font = 'bold 43px Arial, sans-serif';
    ctx.fillStyle = teal;
    [ 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa' ].forEach( ( day, index ) =>
        ctx.fillText( day, margin + cell * ( index + 0.5 ), header + 47 ),
    );
    for ( let day = 1; day <= page.daysInMonth; day++ ) {
        const slot = page.firstWeekday + day - 1;
        const x = margin + ( slot % 7 ) * cell;
        const y = top + Math.floor( slot / 7 ) * step;
        const date = page.dates.find( ( entry ) => entry.day === day );
        const selected = page.selectedDay === day;
        if ( date ) {
            ctx.fillStyle = selected ? gold : teal;
            ctx.beginPath();
            if ( ctx.roundRect ) ctx.roundRect( x + 5, y + 4, cell - 10, step - 8, 15 );
            else ctx.rect( x + 5, y + 4, cell - 10, step - 8 );
            ctx.fill();
            if ( selected ) {
                ctx.strokeStyle = ink;
                ctx.lineWidth = 5;
                ctx.stroke();
            }
            target( x, y, cell, step, date.index, page.month.split( ' ' )[ 0 ] + ' ' + day );
        }
        ctx.font = date ? 'bold 59px Arial, sans-serif' : '51px Arial, sans-serif';
        ctx.fillStyle = selected ? ink : date ? paper : '#657684';
        ctx.fillText( day, x + cell / 2, y + step / 2 + 3 );
    }

    const center = ( divider + width ) / 2;
    const span = width - divider - 56;
    ctx.fillStyle = gold;
    ctx.font = 'bold 60px Georgia, serif';
    if ( ctx.measureText( page.term ).width > span ) ctx.font = 'bold 48px Georgia, serif';
    ctx.fillText( page.term, center, 77, span );
    ctx.fillRect( divider + 42, header - 5, width - divider - 84, 5 );
    ctx.fillStyle = paper;
    ctx.font = 'bold 70px Arial, sans-serif';
    ctx.fillText( page.weekday, center, 236, span );
    ctx.fillStyle = gold;
    ctx.font = 'bold 194px Arial, sans-serif';
    ctx.fillText( page.selectedDay, center, 396 );
    ctx.fillStyle = paper;
    ctx.font = 'bold 70px Arial, sans-serif';
    ctx.fillText( page.start + '–' + page.end, center, 552, span );
    ctx.fillStyle = '#c4e2f6';
    ctx.font = '46px Arial, sans-serif';
    ctx.fillText( 'New York time', center + 30, 622 );
    ctx.strokeStyle = '#c4e2f6';
    ctx.lineWidth = 4;
    const icon = center - 154;
    ctx.beginPath();
    ctx.arc( icon, 620, 21, 0, Math.PI * 2 );
    ctx.moveTo( icon, 606 );
    ctx.lineTo( icon, 620 );
    ctx.lineTo( icon + 9, 625 );
    ctx.stroke();
    ctx.fillStyle = paper;
    ctx.font = 'bold 66px Arial, sans-serif';
    ctx.fillText( page.room, center, 728, span );
    target( divider, 0, width - divider, height, 'clock', 'Show start time on the wall clock' );
}

function program( ctx, page, target ) {
    ctx.fillStyle = ink;
    ctx.fillRect( 0, 0, width, height );
    ctx.fillStyle = gold;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 74px Georgia, serif';
    ctx.fillText( 'DyGenAI', 42, 74 );
    ctx.fillStyle = paper;
    ctx.font = 'bold 52px Arial, sans-serif';
    ctx.fillText( 'Tentative program', 421, 74, 464 );
    ctx.textAlign = 'right';
    ctx.font = '44px Arial, sans-serif';
    ctx.fillText( page.date, width - 42, 74, 455 );
    ctx.textAlign = 'left';
    const step = ( height - header ) / page.sessions.length;
    page.sessions.forEach( ( session, index ) => {
        const y = header + step * index;
        const selected = index === page.index;
        ctx.fillStyle = selected ? teal : index % 2 ? '#e8f2f5' : paper;
        ctx.fillRect( 0, y, width, step );
        if ( selected ) {
            ctx.fillStyle = gold;
            ctx.fillRect( 0, y, 18, step );
        }
        ctx.fillStyle = selected ? gold : teal;
        ctx.font = 'bold 50px Arial, sans-serif';
        ctx.fillText( session.day + '  ·  ' + session.hours, 42, y + step * 0.34, 506 );
        ctx.fillStyle = selected ? paper : ink;
        ctx.font = '47px Arial, sans-serif';
        ctx.fillText( session.room, 42, y + step * 0.73, 506 );
        const { rows, leading } = headline( ctx, session.title, 814, step - 26, 52 );
        const top = y + ( step - leading * rows.length ) / 2;
        rows.forEach( ( row, i ) => ctx.fillText( row, 592, top + ( i + 0.5 ) * leading, 814 ) );
        target( 0, y, width, step, index, session.day + ' · ' + session.hours );
    } );
}

// The projector and laptop share one slide. Keep the photograph on a
// separate texture so its download cannot overwrite the calendar.
export function seminarScreen( model, file ) {
    const photo = model.picture( file, width / height, false, true );
    const display = model.own( photo.clone() );
    display.onBeforeCompile = photo.onBeforeCompile;
    const surfaces = [];
    let slide;
    let targets;
    function target( x, y, w, h, index, label ) {
        targets.push( { x, y, w, h, index, label } );
    }
    function pick( uv ) {
        if ( !targets ) return 2;
        const u = uv.x * width;
        const v = ( 1 - uv.y ) * height;
        const hit = targets.find( ( { x, y, w, h } ) => u >= x && v >= y && u < x + w && v < y + h );
        return hit ? [ 2, hit.index, hit.label ] : null;
    }
    function mount( ...args ) {
        const panel = model.panel( display, ...args );
        if ( panel.userData.exhibit === 2 ) panel.userData.pick = pick;
        surfaces.push( panel.material );
    }
    function project( page ) {
        targets = undefined;
        if ( page?.start ) {
            slide ??= model.blank( width, height, { backlit: true } ).map;
            const ctx = slide.image.getContext( '2d' );
            if ( ctx ) {
                targets = [];
                if ( page.sessions ) program( ctx, page, target );
                else calendar( ctx, page, target );
                slide.needsUpdate = true;
            }
        }
        for ( const surface of surfaces )
            surface.map = surface.emissiveMap = targets ? slide : photo.map;
    }
    return { mount, project };
}
