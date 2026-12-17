<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { inset, maxSites } from '../../js/lloyd.js';

const props = defineProps( { editor: { type: Object, required: true } } );
const emit = defineEmits( [ 'finish' ] );
const selector = ref( null );
const percent = ( axis ) => ( props.editor.sites[ props.editor.index ][ axis ] * 100 ).toFixed( 1 );

// A pointer click can leave focus on the document. Handle Escape before the
// gallery shortcut, but leave open dialogs and the site menu in control.
function cancel( event ) {
    if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        event.isComposing ||
        event.target.closest( 'header' ) ||
        document.querySelector( 'dialog[open]' )
    )
        return;
    event.preventDefault();
    emit( 'finish', false );
}
onMounted( () => {
    selector.value.focus( { preventScroll: true } );
    document.addEventListener( 'keydown', cancel, true );
} );
onBeforeUnmount( () => document.removeEventListener( 'keydown', cancel, true ) );
</script>

<template>
    <div class="lloyd-editor">
        <h2>Edit starting points</h2>
        <p id="lloyd-method">
            Drag a cell to move its dot. You can also select a dot and adjust its position with the
            sliders.
        </p>
        <label class="lloyd-start">
            Selected dot
            <span class="select-wrap">
                <select
                    ref="selector"
                    :value="editor.index"
                    @change="editor.select( Number( $event.target.value ) )"
                >
                    <option v-for="number in editor.sites.length" :key="number" :value="number - 1">
                        {{ number }} of {{ editor.sites.length }}
                    </option>
                </select>
            </span>
        </label>
        <div v-for="( label, axis ) in [ 'From left', 'From top' ]" :key="axis" class="lloyd-position">
            <label :for="'lloyd-axis-' + axis">{{ label }}</label>
            <span>{{ percent( axis ) }}%</span>
            <input
                :id="'lloyd-axis-' + axis"
                type="range"
                :min="inset * 100"
                :max="100 - inset * 100"
                step="0.1"
                :value="percent( axis )"
                :aria-valuetext="percent( axis ) + '%'"
                @input="editor.slide( $event.target, axis )"
                @change="editor.endSlide"
                @blur="editor.endSlide"
            />
        </div>
        <div class="lloyd-buttons">
            <button
                type="button"
                :aria-disabled="editor.sites.length === maxSites"
                @click="editor.add"
            >
                Add dot
            </button>
            <button type="button" :aria-disabled="editor.sites.length === 1" @click="editor.remove">
                Remove dot
            </button>
            <button type="button" :aria-disabled="!editor.canUndo" @click="editor.undo">
                Undo
            </button>
        </div>
        <p class="lloyd-hint" role="status">
            <template v-if="editor.notice">{{ editor.notice }}</template>
            <template v-else-if="editor.sites.length === maxSites"
                >The diagram has the maximum of {{ maxSites }} dots.</template
            >
            <template v-else-if="editor.sites.length === 1"
                >The diagram needs at least one dot.</template
            >
            <template v-else>Use 1 to {{ maxSites }} dots. Each new dot starts in a gap.</template>
        </p>
        <div class="lloyd-readout">
            <span>Mean squared distance at step 0</span>
            <strong>{{ editor.frame.energy.toFixed( 6 ) }}</strong>
        </div>
        <div class="lloyd-buttons">
            <button class="primary" type="button" @click="$emit( 'finish', true )">
                Use these points
            </button>
            <button type="button" @click="$emit( 'finish', false )">Cancel</button>
        </div>
    </div>
</template>
