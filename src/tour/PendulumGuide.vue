<script setup>
import { computed, ref } from 'vue';
import ModelData from './ModelData.vue';
import StillPendulum from './StillPendulum.vue';
import { pendulumData } from './measurements.js';
import { lengthCm, offsetDegrees } from './pendulum.js';

const props = defineProps( {
    trial: { type: Object, required: true },
    view: [ Number, String ],
    still: Boolean,
    playing: Boolean,
} );
const emit = defineEmits( [ 'compare', 'pause', 'view', 'read' ] );
const board = ref( false );
const graphs = computed( () => !props.still || board.value );
const comparing = computed( () => props.trial.reading?.comparing );
</script>

<template>
    <div v-if="still" class="tour-diagram">
        <StillPendulum
            :trial
            :view
            @board="board = $event"
            @view="emit( 'view', $event )"
            @read="emit( 'read', $event )"
        />
    </div>
    <p v-if="comparing">
        Both pendulums start from rest. In the second run, the lower rod starts
        {{ offsetDegrees }}° farther from vertical. The dashed line traces the lower ring.
        <template v-if="( graphs && view === 'graphs' ) || ( !still && !view )">
            The graph on the left shows the distance between the lower weights.
        </template>
    </p>
    <p v-else>
        We measure both angles from vertical. Move the slider to trace the lower weight’s path in
        gold. Select <strong>Compare</strong> to see how the path changes when the lower rod starts
        {{ offsetDegrees }}° farther from vertical.
    </p>
    <p v-if="graphs && view === 'graphs'">
        Select a point on the graph or the path to see the pendulum at that time. Each square on the
        path grid is 10 cm wide.
    </p>
    <p v-else>
        <template v-if="graphs"
            >Select <strong>Graphs</strong> to see three seconds of motion.</template
        >
        Each rod is {{ lengthCm }} cm long.
    </p>
    <div class="tour-angles" role="group" aria-label="Compare pendulum positions">
        <button type="button" @click="emit( 'compare', 0, $event )">Compare at release</button>
        <button type="button" @click="emit( 'compare', 10, $event )">Compare at 10 s</button>
    </div>
    <ModelData :read="() => pendulumData( trial.reading )" :playing @pause="emit( 'pause' )" />
</template>
