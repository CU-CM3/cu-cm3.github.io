import { Group } from 'three';
import { standParts } from './display-stand.js';
import { headline } from './screen-text.js';
import { cardRack } from './view.js';

const ink = '#183756';
const trim = '#ffc560';
const cream = '#fff7e5';
const teal = '#397471';

// Four reusable prints show one set of cards. Long titles get the full
// width, and the guide always has the complete citation and author links.
export function printCard( ctx, { number, title, authors, source, selected } ) {
    ctx.fillStyle = selected ? '#fff4d9' : '#fffbf2';
    ctx.fillRect( 0, 0, 768, 500 );
    ctx.fillStyle = selected ? ink : teal;
    ctx.fillRect( 0, 0, 768, 84 );
    ctx.textAlign = 'left';
    ctx.fillStyle = cream;
    ctx.font = 'bold 38px sans-serif';
    const short = ctx.measureText( authors ).width > 630 && authors.includes( ', ' );
    if ( !short && ctx.measureText( authors ).width > 650 ) ctx.font = 'bold 32px sans-serif';
    ctx.fillText( short ? authors.split( ', ' )[ 0 ] + ' et al.' : authors, 35, 56, 570 );
    ctx.textAlign = 'right';
    ctx.fillStyle = selected ? trim : cream;
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText( ( selected ? '✓  ' : '' ) + String( number ).padStart( 2, '0' ), 730, 57 );
    const { rows, leading } = headline( ctx, title, 696, 286, 54 );
    ctx.textAlign = 'center';
    ctx.fillStyle = ink;
    const y = 250 - ( rows.length / 2 - 0.78 ) * leading;
    rows.forEach( ( row, i ) => ctx.fillText( row, 384, y + leading * i, 696 ) );
    ctx.fillStyle = '#cca267';
    ctx.fillRect( 43, 413, 682, 3 );
    ctx.fillStyle = ink;
    ctx.font = '34px sans-serif';
    if ( ctx.measureText( source ).width <= 852 ) ctx.fillText( source, 384, 467, 706 );
    else {
        ctx.font = ctx.measureText( source ).width > 1850 ? '27px sans-serif' : '30px sans-serif';
        const half = source.length / 2;
        const before = source.lastIndexOf( ' ', half );
        const after = source.indexOf( ' ', half );
        const middle =
            after === -1 || ( before !== -1 && half - before < after - half ) ? before : after;
        if ( middle === -1 ) ctx.fillText( source, 384, 467, 706 );
        else {
            ctx.fillText( source.slice( 0, middle ), 384, 450, 706 );
            ctx.fillText( source.slice( middle + 1 ), 384, 482, 706 );
        }
    }
}

function printHeader( ctx, { year, items, total, previous, next } ) {
    ctx.fillStyle = ink;
    ctx.fillRect( 0, 0, 1536, 160 );
    ctx.textAlign = 'center';
    ctx.fillStyle = cream;
    ctx.font = 'bold 86px Georgia, serif';
    const last = items.at( -1 ).number;
    const range = items.length === 1 ? last : items[ 0 ].number + '–' + last;
    const label = total === 1 ? '1 publication' : range + ' of ' + total;
    ctx.fillText( year + '   ·   ' + label, 768, 109 );
    for ( const [ direction, end ] of [
        [ -1, previous ],
        [ 1, next ],
    ] ) {
        if ( end === undefined ) continue;
        ctx.save();
        ctx.translate( 768 + direction * 653, 80 );
        ctx.scale( direction, 1 );
        ctx.strokeStyle = trim;
        ctx.lineWidth = 14;
        ctx.lineJoin = ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo( -51, 0 );
        ctx.lineTo( 43, 0 );
        ctx.moveTo( 8, -35 );
        ctx.lineTo( 43, 0 );
        ctx.lineTo( 8, 35 );
        ctx.stroke();
        ctx.restore();
    }
}

function draw( material, paint, ...args ) {
    const ctx = material.map.image.getContext( '2d' );
    if ( ctx ) paint( ctx, ...args );
    material.map.needsUpdate = true;
}

function mount( model ) {
    const { scene, blank } = model;
    const { piece, box, face, finish } = standParts( model, 0, () => null );
    const wood = finish( '#9b5832' );
    const edge = finish( '#e7b570', 0.38 );
    const backing = finish( '#204856' );
    const paper = finish( cream );
    const gold = finish( trim );
    const { x, y, z, pitch } = cardRack;
    const stand = new Group(),
        board = new Group();
    stand.position.set( x, 0, z );
    stand.rotation.y = Math.PI / 2;
    scene.add( stand );
    for ( const side of [ -1, 1 ] ) {
        piece( stand, box, wood, side * 0.945, y / 2 - 0.04, -0.21, 0.134, y - 0.08, 0.119 );
        piece( stand, box, edge, side * 0.945, 0.057, -0.12, 0.193, 0.114, 0.707 );
    }
    stand.add( board );
    board.position.y = y;
    board.rotation.x = -pitch;
    piece( board, box, wood, 0, 0, -0.111, 2.657, 2.096, 0.205 );
    piece( board, box, edge, 0, 0, -0.01, 2.592, 2.03, 0.025 );
    piece( board, box, backing, 0, 0, 0.004, 2.562, 1.998, 0.022 );

    let current;
    function turn( uv ) {
        const backwards = uv.x < 0.16;
        if ( !backwards && uv.x <= 0.84 ) return null;
        const page = backwards ? current.previous : current.next;
        if ( page === undefined ) return null;
        return [ 0, { page }, backwards ? 'Previous cards' : 'Next cards' ];
    }
    const header = blank( 1536, 160, { backlit: true } );
    piece( board, face, header, 0, 0.861, 0.021, 2.513, 0.26, 1, turn );
    piece( board, box, edge, 0, 0.714, 0.035, 2.574, 0.019, 0.056 );

    function card( i ) {
        const group = new Group();
        board.add( group );
        const pick = () => {
            const entry = current.items[ i ];
            return [ 0, { page: entry.page }, entry.selected ? 'Read at desk' : entry.title ];
        };
        const surround = piece( group, box, paper, 0, 0, 0, 1.212, 0.798, 0.05, pick );
        surround.castShadow = true;
        const sheet = blank( 768, 500, { backlit: true } );
        piece( group, face, sheet, 0, 0, 0.026, 1.175, 0.765, 1, pick );
        piece( group, box, edge, 0, -0.406, 0.01, 1.217, 0.02, 0.07, pick );
        return ( { items } ) => {
            const entry = items[ i ];
            const count = items.length;
            group.visible = !!entry;
            if ( !entry ) return;
            const alone = count % 2 && i === count - 1;
            const left = i % 2 === 0;
            const x = alone ? 0 : left ? -0.632 : 0.632;
            const y = count < 3 ? -0.138 : i < 2 ? 0.28 : -0.569;
            group.scale.setScalar( count === 1 ? 1.87 : 1 );
            group.position.set( x, y, entry.selected ? 0.107 : 0.047 );
            surround.material = entry.selected ? gold : paper;
            const last = current?.items[ i ];
            if ( last?.page !== entry.page || last.selected !== entry.selected )
                draw( sheet, printCard, entry );
        };
    }
    const slots = Array.from( { length: 4 }, ( _, i ) => card( i ) );
    return ( cards ) => {
        if ( cards?.items[ 0 ].page === current?.items[ 0 ].page && cards?.index === current?.index )
            return;
        stand.visible = !!cards;
        if ( cards ) {
            if ( cards.items[ 0 ].page !== current?.items[ 0 ].page ) draw( header, printHeader, cards );
            for ( const set of slots ) set( cards );
        }
        current = cards;
        model.updateShadows();
    };
}

export function cardDisplay( model ) {
    let show;
    return ( cards ) => {
        if ( cards && !show ) show = mount( model );
        show?.( cards );
    };
}
