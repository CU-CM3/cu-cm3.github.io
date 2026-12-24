<script setup>
import { computed } from 'vue';
import { downloadText, SafeLink } from '../../js/ui.js';
import ModelData from './ModelData.vue';
import { gyroidSection } from './gyroid.js';
import { gyroidObject } from './gyroid-mesh.js';
import { gyroidData } from './measurements.js';
import CutPlot from './CutPlot.vue';

const props = defineProps( {
    sample: { type: Object, required: true },
    still: Boolean,
    playing: Boolean,
} );
const emit = defineEmits( [ 'select', 'pause' ] );
const lengths = Array.from( { length: 201 }, ( _, i ) => gyroidSection( i / 2 ).length );
const length = computed( () => lengths[ 2 * props.sample.height ] );
</script>

<template>
    <div class="tour-sample-guide">
        <span class="tour-position">Gyroid · Teaching model</span>
        <p>
            The sheet separates two channels. Each covers half the square at every height. Select
            <strong>Play</strong> to lower the cut. How does the length of the boundary change?
        </p>
        <CutPlot
            :series="lengths"
            :ticks="[ 2.3, 2.6, 3 ]"
            :position="sample.height"
            :description="`Boundary length at ${sample.height}% height is ${length.toFixed( 3 )} cube edges. The curve has four peaks, at 12.5%, 37.5%, 62.5% and 87.5%.`"
            instruction="Select a point to cut the sheet at that height"
            @select="emit( 'select', { height: $event } )"
        >
            <template #reading>
                Total curve length
                <strong role="status" :aria-live="playing ? 'off' : 'polite'">{{
                    length.toFixed( 3 )
                }}</strong>
            </template>
            Height {{ sample.height }}% · One cube edge equals one unit
        </CutPlot>
        <ModelData
            :read="() => gyroidData( sample, lengths )"
            summary="Measurements, CSV and OBJ"
            :playing
            @pause="emit( 'pause' )"
        >
            <button
                type="button"
                class="copy"
                @click="downloadText( 'cm3-gyroid.obj', 'model/obj', gyroidObject() )"
            >
                Sheet OBJ
            </button>
        </ModelData>
        <p>
            Move <strong>Height</strong> or select a point on the graph to set the cut. The square
            shows the cut from above. The gold dot marks the front.
        </p>
        <p v-if="!still">
            Pale curves mark each eighth of the height. Select the sheet or the scale to cut it.
            Select the base to turn the model 45°.
        </p>
        <p>
            This model uses a trigonometric approximation of the gyroid. Each angle runs from 0 to
            2π.
        </p>
        <p>sin x cos y + sin y cos z + sin z cos x = 0</p>
        <p>Select <strong>Study images</strong> to see Zirui Xu’s simulation.</p>
        <SafeLink href="https://www.math.purdue.edu/~ebkaufma/GP7.pdf#page=4" class="arrow"
            >Gyroid equation (PDF, page 4)</SafeLink
        >
    </div>
</template>
