<script setup>
import { computed } from 'vue';
import { sectionProfile } from './energy.js';

const emit = defineEmits( [ 'rotate' ] );
const props = defineProps( { degrees: { type: Number, required: true } } );
const shape = computed( () => {
    if ( props.degrees === 45 ) return 'flat section';
    return props.degrees < 45 ? 'peak at the center' : 'valley at the center';
} );

// Keep the same scales as the section changes length. The dashed
// horizontal line marks the height of the saddle point.
const profile = computed( () =>
    sectionProfile( props.degrees )
        .map( ( [ x, y ] ) => ( 50 + x * 30 ).toFixed( 2 ) + ',' + ( 23 - y * 19 ).toFixed( 2 ) )
        .join( ' ' ),
);
</script>

<template>
    <label class="tour-panel tour-section">
        <svg viewBox="0 0 100 46" aria-hidden="true">
            <path d="M5 23H95M50 4V42" stroke="#adcadb" stroke-dasharray="2 3" />
            <polyline
                :points="profile"
                fill="none"
                stroke="#ffd06f"
                stroke-width="2.6"
                stroke-linecap="round"
            />
            <circle cx="50" cy="23" r="3.6" fill="#fff9e5" stroke="#d48b24" />
        </svg>
        <span class="mesh-range">
            <span>Section angle</span>
            <b aria-hidden="true">{{ degrees }}°</b>
            <input
                type="range"
                min="0"
                max="90"
                step="1"
                :value="degrees"
                :style="{ '--progress': ( degrees * 100 ) / 90 + '%' }"
                :aria-valuetext="`${degrees} degrees, ${shape}`"
                @input="emit( 'rotate', $event.target.valueAsNumber )"
            />
        </span>
    </label>
</template>
