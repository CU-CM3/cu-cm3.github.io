const formats = new Map();

export function dateText( date ) {
    if ( !date ) return '';
    const precision = date.length >= 10 ? 'day' : date.length >= 7 ? 'month' : 'year';
    if ( !formats.has( precision ) ) {
        const options = { year: 'numeric', timeZone: 'UTC' };
        if ( precision !== 'year' ) options.month = 'long';
        if ( precision === 'day' ) options.day = 'numeric';
        formats.set( precision, new Intl.DateTimeFormat( 'en-US', options ) );
    }
    return formats.get( precision ).format( new Date( date ) );
}
