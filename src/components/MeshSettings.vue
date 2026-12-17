<script setup>
import { nextTick, ref, watch } from 'vue';
import { meshShapes } from '../../js/mesh-shapes.js';
import { maxCells, minCells } from '../../js/voronoi-mesh.js';

const props = defineProps( {
    shape: { type: Object, required: true },
    count: { type: Number, default: null },
} );
const emit = defineEmits( [ 'shape', 'count' ] );
const picker = ref( null );
const trigger = ref( null );
const options = ref( null );
const open = ref( false );
const focusIndex = ref( 0 );

function closePicker() {
    open.value = false;
    trigger.value.focus();
}

function dismissPicker( event ) {
    if ( !open.value ) return;
    event.preventDefault();
    closePicker();
}

function choose( shape ) {
    emit( 'shape', shape );
    closePicker();
}

function focusOption( index ) {
    focusIndex.value = index;
    const option = options.value.children[ index ];
    // A browser can focus a partially visible icon and leave its label out of view.
    option.focus( { preventScroll: true } );
    option.scrollIntoView( { block: 'nearest', inline: 'nearest' } );
}

function showPicker() {
    open.value = true;
    nextTick( () => {
        if ( !options.value ) return;
        options.value.scrollIntoView( { block: 'nearest', inline: 'nearest' } );
        focusOption( meshShapes.indexOf( props.shape ) );
    } );
}

function moveFocus( event ) {
    if ( event.altKey || event.ctrlKey || event.metaKey ) return;
    const index = focusIndex.value;
    const columns = getComputedStyle( options.value ).gridTemplateColumns.split( ' ' ).length;
    const last = meshShapes.length - 1;
    const next = {
        ArrowLeft: index - 1,
        ArrowRight: index + 1,
        ArrowUp: index - columns,
        ArrowDown: index + columns,
        Home: 0,
        End: last,
    };
    if ( !Object.hasOwn( next, event.key ) ) return;
    event.preventDefault();
    focusOption( Math.max( 0, Math.min( next[ event.key ], last ) ) );
}

watch( open, ( visible, _, onCleanup ) => {
    if ( !visible ) return;
    const outside = ( event ) => {
        if ( !picker.value.contains( event.target ) ) open.value = false;
    };
    document.addEventListener( 'pointerdown', outside, true );
    document.addEventListener( 'focusin', outside );
    onCleanup( () => {
        document.removeEventListener( 'pointerdown', outside, true );
        document.removeEventListener( 'focusin', outside );
    } );
} );

function editCount( input ) {
    if ( input.validity.valid && Number.isInteger( input.valueAsNumber ) ) {
        emit( 'count', input.valueAsNumber );
    }
}

function cancelEdit( event ) {
    if ( event.target.value === String( props.count ) ) return;
    event.preventDefault();
    event.target.value = props.count;
}

function finishCount( input ) {
    const number = Math.round( input.valueAsNumber );
    const value = Number.isFinite( number )
        ? Math.max( minCells, Math.min( maxCells, number ) )
        : props.count;
    input.value = String( value );
    emit( 'count', value );
}
</script>

<template>
    <div class="mesh-settings" role="group" aria-label="Mesh settings">
        <div ref="picker" class="mesh-picker" @keydown.esc="dismissPicker">
            <button
                ref="trigger"
                class="mesh-current"
                type="button"
                :aria-label="`Mesh shape, ${shape.label}`"
                :aria-expanded="open"
                aria-controls="mesh-shapes"
                @click="open ? closePicker() : showPicker()"
                @keydown.down.prevent="showPicker"
                @keydown.up.prevent="showPicker"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="shape.icon" /></svg>
                {{ shape.label }}
                <svg class="mesh-caret" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m3 6 5 5 5-5" />
                </svg>
            </button>
            <div
                v-show="open"
                id="mesh-shapes"
                ref="options"
                class="mesh-shapes"
                role="group"
                aria-label="Choose a shape"
                aria-description="Use the arrow keys to move between shapes. Press Enter to select a shape."
                @keydown="moveFocus"
            >
                <button
                    v-for="( option, index ) in meshShapes"
                    :key="option.id"
                    type="button"
                    :aria-pressed="shape.id === option.id"
                    :tabindex="focusIndex === index ? 0 : -1"
                    @focus="focusIndex = index"
                    @click="choose( option )"
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="option.icon" /></svg>
                    {{ option.label }}
                </button>
            </div>
        </div>
        <template v-if="count !== null">
            <label for="mesh-count">Cells</label>
            <input
                id="mesh-count"
                type="number"
                inputmode="numeric"
                autocomplete="off"
                :min="minCells"
                :max="maxCells"
                :value="count"
                :title="`Enter a whole number from ${minCells} to ${maxCells}`"
                @input="editCount( $event.target )"
                @blur="finishCount( $event.target )"
                @keydown.enter.prevent="finishCount( $event.target )"
                @keydown.esc="cancelEdit"
            />
            <div class="mesh-range">
                <span aria-hidden="true">{{ minCells }}</span>
                <input
                    type="range"
                    aria-label="Number of cells"
                    :aria-valuetext="`${count} cells`"
                    :min="minCells"
                    :max="maxCells"
                    :value="count"
                    :style="{
                        '--progress': ( 100 * ( count - minCells ) ) / ( maxCells - minCells ) + '%',
                    }"
                    @input="editCount( $event.target )"
                />
                <span aria-hidden="true">{{ maxCells }}</span>
            </div>
        </template>
    </div>
</template>
