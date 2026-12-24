// The wall textures and the guide use the same sheets, in reading order.
// Frame numbers start at one. Zero leaves the sequence under playback control.
function sheet( file, columns, rows ) {
    return { file, columns, rows, count: columns * rows };
}

export const lettering = sheet( 'cm3-transform', 8, 7 );
export const folding = sheet( 'cm3-assembly', 6, 10 );
