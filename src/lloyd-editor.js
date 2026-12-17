import { computed, reactive, ref, shallowRef } from 'vue';
import { canPlace, diagram, gapSite, maxSites, snapSite } from '../js/lloyd.js';

// Keep the draft separate from the run. A drag only needs the current diagram,
// not the complete sequence of Lloyd steps or a new browser history entry.
export function useLloydEditor( square ) {
    const sites = shallowRef( null );
    const index = ref( 0 );
    const notice = ref( '' );
    const frame = computed( () => sites.value && diagram( sites.value ) );
    const history = shallowRef( [] );
    let drag, sliderStart;

    function select( i ) {
        if ( drag && i !== index.value ) drag = null;
        index.value = i;
        notice.value = '';
    }
    function open( points, selected ) {
        sites.value = points.map( snapSite );
        select( selected ?? 0 );
    }
    function close() {
        sites.value = drag = sliderStart = null;
        history.value = [];
    }

    // Save one snapshot per drag or slider change, even with hundreds of input events.
    function update( points, selected, before = sites.value ) {
        if ( history.value.at( -1 )?.points !== before ) {
            history.value = [
                ...history.value.slice( -39 ),
                { points: before, selected: index.value },
            ];
        }
        sites.value = points;
        select( selected );
    }
    function undo() {
        const last = history.value.at( -1 );
        if ( !last ) return;
        drag = sliderStart = null;
        history.value = history.value.slice( 0, -1 );
        sites.value = last.points;
        select( last.selected );
    }
    function add() {
        if ( sites.value.length >= maxSites ) return;
        drag = sliderStart = null;
        const point = gapSite( frame.value.cells );
        update( [ ...sites.value, point ], sites.value.length );
    }
    function remove() {
        if ( sites.value.length <= 1 ) return;
        drag = sliderStart = null;
        const points = sites.value.filter( ( _, i ) => i !== index.value );
        update( points, Math.min( index.value, points.length - 1 ) );
    }
    function move( point, before ) {
        const next = snapSite( point );
        if ( !canPlace( sites.value, next, index.value ) ) {
            notice.value = 'The dots are too close. Choose a position farther from the other dots.';
            return;
        }
        notice.value = '';
        if ( next.every( ( n, i ) => sites.value[ index.value ][ i ] === n ) ) return;
        const points = sites.value.slice();
        points[ index.value ] = next;
        update( points, index.value, before );
    }
    function slide( field, axis ) {
        drag = null;
        sliderStart ??= sites.value;
        const point = sites.value[ index.value ].slice();
        point[ axis ] = field.valueAsNumber / 100;
        move( point, sliderStart );
        // Restore the last valid position if the new one would put two dots together.
        field.value = sites.value[ index.value ][ axis ] * 100;
    }
    function endSlide() {
        sliderStart = null;
    }

    function startDrag( event, i ) {
        if ( !sites.value || !event.isPrimary || event.button !== 0 || drag ) return;
        endSlide();
        select( i );
        const bounds = square.value.getBoundingClientRect();
        drag = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            bounds,
            points: sites.value,
        };
        square.value.setPointerCapture( drag.id );
    }
    function dragPoint( event ) {
        if ( !drag || event.pointerId !== drag.id ) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        // Allow a little movement when selecting a cell. Once dragging, keep fine control.
        if ( sites.value === drag.points && Math.hypot( dx, dy ) < 4 ) return;
        const [ x, y ] = drag.points[ index.value ];
        move( [ x + dx / drag.bounds.width, y + dy / drag.bounds.height ], drag.points );
    }
    function endDrag( event ) {
        if ( !drag || event.pointerId !== drag.id ) return;
        if ( event.type === 'pointercancel' && history.value.at( -1 )?.points === drag.points ) undo();
        drag = null;
    }

    return reactive( {
        sites,
        index,
        frame,
        notice,
        canUndo: computed( () => history.value.length > 0 ),
        select,
        open,
        close,
        add,
        remove,
        undo,
        slide,
        endSlide,
        startDrag,
        dragPoint,
        endDrag,
    } );
}
