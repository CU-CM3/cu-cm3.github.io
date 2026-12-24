<script setup>
import { computed } from 'vue';
import CutPlot from './CutPlot.vue';
import ModelData from './ModelData.vue';
import { energyData, vesicleData } from './measurements.js';
import { vesicleCut } from './vesicle.js';

const props = defineProps( {
    position: { type: Number, required: true },
    degrees: Number,
    depth: Number,
    still: Boolean,
} );
const emit = defineEmits( [ 'select', 'cut' ] );
const cuts = computed( () => Array.from( { length: 101 }, ( _, i ) => vesicleCut( i ) ) );
const areas = computed( () => cuts.value.map( ( cut ) => 100 * cut.area ) );
const area = computed( () => areas.value[ props.depth ].toFixed( 2 ) + '%' );
const remaining = computed( () => ( 100 * cuts.value[ props.depth ].remaining ).toFixed( 1 ) + '%' );
const angles = [
    [ 0, 'Peak' ],
    [ 45, 'Flat' ],
    [ 90, 'Valley' ],
];
</script>

<template>
    <template v-if="degrees !== undefined">
        <p v-if="still">
            Move the angle slider to change the gold curve. Select a point on it to measure the
            height there.
        </p>
        <p v-else>
            Select a point on the surface or move the sliders. The white marker shows the same point
            on the gold line and the graph.
        </p>
        <p>
            The saddle is at 50% and has height zero. It is a peak in one direction and a valley in
            another.
        </p>
        <div class="tour-angles" role="group" aria-label="Compare sections">
            <button
                v-for="[ angle, shape ] in angles"
                :key="angle"
                type="button"
                :aria-pressed="degrees === angle"
                @click="emit( 'select', { degrees: angle }, $event )"
            >
                {{ angle }}° {{ shape }}
            </button>
        </div>
        <ModelData :read="() => energyData( degrees, position )" />
    </template>
    <div v-else class="tour-sample-guide">
        <CutPlot
            :series="areas"
            :ticks="[ 0, 10, 20, 30 ]"
            :position="depth"
            :description="`At ${depth}% depth, the opening has ${area} of the face area. The area peaks near 54% depth. ${remaining} of the volume remains.`"
            instruction="Select a point to set the cut depth"
            @select="emit( 'cut', $event, position )"
        >
            <template #reading>
                Area of cut
                <strong role="status">{{ area }} of face area</strong>
            </template>
            Cut depth {{ depth }}% · Volume left {{ remaining }}
        </CutPlot>
        <p>
            Select a depth on the graph or move the cut from the rim (0%) to the center (100%). The
            graph compares the opening with the full circular face.
        </p>
        <p>
            Move <strong>Position</strong> or select a point inside the gold edge to measure the
            height. Each preset returns the white line to the midpoint.
        </p>
        <ModelData v-if="depth" :read="() => vesicleData( depth, position )" />
    </div>
</template>
