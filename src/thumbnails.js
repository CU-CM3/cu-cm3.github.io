const previews = import.meta.glob( './thumbnails/*/*.webp', {
    eager: true,
    import: 'default',
    query: '?no-inline',
} );

export function thumbnailUrl( path ) {
    return previews[ './thumbnails/' + path.replace( /\.[^.]+$/, '.webp' ) ];
}
