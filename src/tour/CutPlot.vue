<script setup>
import { computed } from 'vue';
import { sectionPointer } from './section-pointer.js';

const props = defineProps( {
    series: { type: Array, required: true },
    ticks: { type: Array, required: true },
    position: { type: Number, required: true },
    description: { type: String, required: true },
    instruction: { type: String, required: true },
} );
const emit = defineEmits( [ 'select' ] );

// The gyroid uses half-percent steps. The vesicle uses whole percentages.
// Plot every available section and snap a drag to the same scale as the slider.
const step = 100 / ( props.series.length - 1 );
const x = ( position ) => 32 + 2.18 * position;
const y = ( value ) => 80 - ( 64 * ( value - props.ticks[ 0 ] ) ) / ( props.ticks.at( -1 ) - props.ticks[ 0 ] );
const curve = computed( () =>
    props.series.map( ( value, i ) => x( i * step ) + ',' + y( value ) ).join( ' ' ),
);
const seek = sectionPointer(
    141,
    () => 109,
    ( value ) => {
        if ( value !== props.position ) emit( 'select', value );
    },
    step,
);
</script>

<template>
    <figure>
        <figcaption><slot name="reading" /></figcaption>
        <svg viewBox="0 0 270 104" role="img" :aria-label="description">
            <g stroke="#a7c2d4" fill="none">
                <path v-for="tick in ticks" :key="tick" :d="'M32 ' + y( tick ) + 'H250'" />
                <path
                    v-for="tick in [ 0, 25, 50, 75, 100 ]"
                    :key="tick"
                    :d="'M' + x( tick ) + ' 11V80'"
                    stroke-dasharray="2 3"
                />
            </g>
            <g fill="currentColor" font-size="13" text-anchor="middle">
                <text v-for="tick in ticks" :key="tick" x="25" :y="y( tick ) + 4" text-anchor="end">
                    {{ tick }}
                </text>
                <text v-for="tick in [ 0, 25, 50, 75, 100 ]" :key="tick" :x="x( tick )" y="97">
                    {{ tick }}
                </text>
            </g>
            <polyline :points="curve" fill="none" stroke="#145a84" stroke-width="2.4" />
            <circle
                :cx="x( position )"
                :cy="y( series[ position / step ] )"
                r="5"
                fill="#f6c257"
                stroke="#132e4a"
                stroke-width="2"
            />
            <rect class="tour-measure" width="270" height="104" v-bind="seek">
                <title>{{ instruction }}</title>
            </rect>
        </svg>
        <p><slot /></p>
    </figure>
</template>
