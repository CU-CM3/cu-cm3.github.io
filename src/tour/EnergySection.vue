<script setup>
import { computed } from 'vue';
import SectionSlider from './SectionSlider.vue';
import { sectionPoint, sectionProfile } from './energy.js';
import { sectionPointer } from './section-pointer.js';

const emit = defineEmits( [ 'select' ] );
const props = defineProps( {
    degrees: { type: Number, required: true },
    probe: { type: Number, required: true },
} );
const shape = computed( () => {
    const angle = Math.abs( props.degrees );
    if ( angle === 45 ) return 'flat section';
    return angle < 45 ? 'peak at the center' : 'valley at the center';
} );

// Use fixed scales as the section changes length. The dashed horizontal
// line marks the height of the saddle, which is zero at every angle.
const x = ( distance ) => 50 + distance * 30;
const y = ( height ) => 23 - height * 19;
const profile = computed( () =>
    sectionProfile( props.degrees )
        .map( ( [ distance, height ] ) => x( distance ).toFixed( 2 ) + ',' + y( height ).toFixed( 2 ) )
        .join( ' ' ),
);
const point = computed( () => sectionPoint( props.degrees, props.probe ) );
const measure = sectionPointer(
    50,
    () => x( sectionPoint( props.degrees, 100 ).distance ) - 50,
    ( probe ) => {
        if ( probe !== props.probe ) emit( 'select', { probe } );
    },
);
const reading = computed( () => {
    const height = Math.round( point.value.height * 100 ) / 100;
    return ( height > 0 ? '+' : '' ) + height.toFixed( 2 );
} );
</script>

<template>
    <div class="tour-panel tour-energy" role="group" aria-label="Energy landscape">
        <div class="tour-section">
            <svg viewBox="0 0 100 46" aria-hidden="true">
                <path d="M3 23H97M50 4V42" stroke="#adcadb" stroke-dasharray="2 3" />
                <polyline
                    :points="profile"
                    fill="none"
                    stroke="#ffd06f"
                    stroke-width="2.6"
                    stroke-linecap="round"
                />
                <circle cx="50" cy="23" r="2.7" fill="#ffd06f" />
                <g :transform="'translate(' + x( point.distance ) + ',0)'">
                    <line y1="23" :y2="y( point.height )" stroke="white" />
                    <circle :cy="y( point.height )" r="3.2" fill="white" stroke="#102f56" />
                </g>
                <rect class="tour-measure" width="100" height="46" v-bind="measure">
                    <title>Move the white marker along the curve</title>
                </rect>
            </svg>
            <SectionSlider
                id="tour-section-angle"
                label="Section angle"
                :min="-90"
                :max="90"
                unit="°"
                :value="degrees"
                :description="`${degrees} degrees, ${shape}`"
                @select="emit( 'select', { degrees: $event } )"
            />
        </div>
        <div class="tour-probe">
            <output for="tour-section-angle tour-probe"
                >Height <strong>{{ reading }}</strong></output
            >
            <SectionSlider
                id="tour-probe"
                label="Position"
                :value="probe"
                :description="probe === 50 ? '50%, saddle point' : undefined"
                @select="emit( 'select', { probe: $event } )"
            />
        </div>
    </div>
</template>
