// Preserve the complete headline. If a short last line would leave a
// single word below the title, balance the lines within the same height.
export function headline( ctx, title, limit, height, size ) {
    const words = title.split( ' ' );
    function lines( max ) {
        const result = [];
        let line = '';
        for ( const word of words ) {
            const next = line ? line + ' ' + word : word;
            if ( line && ctx.measureText( next ).width > max ) {
                result.push( line );
                line = word;
            } else line = next;
        }
        return [ ...result, line ];
    }
    let rows;
    for ( ; ; size -= 2 ) {
        ctx.font = 'bold ' + size + 'px Georgia, serif';
        rows = lines( limit );
        if (
            size <= 32 ||
            ( size * rows.length * 1.14 <= height &&
                rows.every( ( row ) => ctx.measureText( row ).width <= limit ) )
        )
            break;
    }
    if ( rows.length > 1 ) {
        for ( let target = limit - 28; target > limit * 0.65; target -= 28 ) {
            const balanced = lines( target );
            if ( balanced.length > rows.length ) break;
            rows = balanced;
        }
    }
    return { rows, leading: size * 1.14 };
}
