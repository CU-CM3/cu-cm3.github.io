// The section diagrams and plots use different SVG scales. Keep the pointer
// on the measured span when a drag goes past an endpoint. Let a vertical
// swipe scroll the guide without changing the measurement on touch-down.
export function sectionPointer( center, halfWidth, select, step = 1 ) {
    let start;
    function move( event ) {
        const area = event.currentTarget;
        if ( !event.isPrimary || !area.hasPointerCapture( event.pointerId ) ) return;
        if (
            start !== undefined &&
            event.type === 'pointermove' &&
            Math.abs( event.clientX - start ) < 4
        )
            return;
        start = undefined;
        const point = new DOMPoint( event.clientX, event.clientY );
        const { x } = point.matrixTransform( area.getScreenCTM().inverse() );
        const position = 50 + ( 50 * ( x - center ) ) / halfWidth();
        select( Math.min( 100, Math.max( 0, Math.round( position / step ) * step ) ) );
    }
    return {
        // Register the plot as a tap target. Otherwise Chromium can redirect
        // taps near its edge to a nearby button or the 3D canvas. The pointer
        // handlers below already use the original, unadjusted coordinates.
        onClick( event ) {
            event.stopPropagation();
        },
        onPointerdown( event ) {
            if ( !event.isPrimary || event.button !== 0 ) return;
            start = event.clientX;
            event.currentTarget.setPointerCapture( event.pointerId );
        },
        onPointermove: move,
        onPointerup: move,
    };
}
