<script setup>
import { computed } from 'vue';

const props = defineProps( {
    labels: { type: Array, required: true },
    index: { type: Number, required: true },
    unit: { type: String, required: true },
    wrap: Boolean,
} );
const emit = defineEmits( [ 'select' ] );
const count = computed( () => props.labels.length );

function choose( index ) {
    if ( index !== props.index && index >= 0 && index < count.value ) emit( 'select', index );
}

function move( step ) {
    const next = props.index + step;
    choose( props.wrap ? ( next + count.value ) % count.value : next );
}

function navigate( event ) {
    if (
        event.target.matches( 'select' ) ||
        event.shiftKey ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
    )
        return;
    if ( event.key === 'ArrowLeft' ) move( -1 );
    else if ( event.key === 'ArrowRight' ) move( 1 );
    else if ( event.key === 'Home' ) choose( 0 );
    else if ( event.key === 'End' ) choose( count.value - 1 );
    else return;
    event.preventDefault();
}
</script>

<template>
    <div
        class="tour-archive-pages"
        :class="{ 'tour-archive-wide': count >= 100 }"
        @keydown="navigate"
    >
        <button
            type="button"
            :aria-label="'Previous ' + unit"
            :title="'Previous ' + unit"
            :aria-disabled="!wrap && !index"
            aria-keyshortcuts="ArrowLeft"
            @click="move( -1 )"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
        </button>
        <div class="select-wrap" :title="labels[ index ]">
            <span aria-hidden="true">{{ index + 1 }} / {{ count }}</span>
            <select
                :aria-label="'Choose a ' + unit"
                :value="index"
                @change="choose( Number( $event.target.value ) )"
            >
                <option v-for="( text, i ) in labels" :key="i" v-memo="[ text ]" :value="i">
                    {{ text }}
                </option>
            </select>
        </div>
        <button
            type="button"
            :aria-label="'Next ' + unit"
            :title="'Next ' + unit"
            :aria-disabled="!wrap && index === count - 1"
            aria-keyshortcuts="ArrowRight"
            @click="move( 1 )"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
        </button>
    </div>
</template>
