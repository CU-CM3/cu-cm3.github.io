export function dateText( date ) {
    if ( !date ) return '';
    const options = { year: 'numeric', timeZone: 'UTC' };
    if ( date.length >= 7 ) options.month = 'long';
    if ( date.length >= 10 ) options.day = 'numeric';
    return new Date( date ).toLocaleDateString( 'en-US', options );
}
