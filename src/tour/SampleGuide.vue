<script setup>
import { computed } from 'vue';
import { SafeLink } from '../../js/ui.js';
import ModelData from './ModelData.vue';
import { countBlue, phasePercent, sampleSection } from './coarsening.js';
import { coarseningData } from './measurements.js';
import { sectionPointer } from './section-pointer.js';

const props = defineProps( {
    frames: { type: Array, required: true },
    sample: { type: Object, required: true },
    still: Boolean,
    playing: Boolean,
} );
const emit = defineEmits( [ 'select', 'pause' ] );
const frame = computed( () => props.frames[ props.sample.stage ] );
const fraction = computed( () => {
    const blue = countBlue( sampleSection( frame.value.field, props.sample.depth ) );
    return phasePercent( blue, props.sample.gold );
} );

// The intervals widen as coarsening slows. Use a logarithmic time axis
// so that visitors can still select the first few stages on a phone.
const x = ( time ) => 38 + 36 * Math.log2( time / 8 );
const y = ( energy ) => 92.25 - 325 * energy;
const curve = computed( () =>
    props.frames.map( ( { time, energy } ) => x( time ) + ',' + y( energy ) ).join( ' ' ),
);
const seek = sectionPointer(
    146,
    () => 108,
    ( percent ) => {
        const position = 38 + percent * 2.16;
        let stage = 0;
        for ( const [ index, entry ] of props.frames.entries() )
            if (
                Math.abs( x( entry.time ) - position ) <
                Math.abs( x( props.frames[ stage ].time ) - position )
            )
                stage = index;
        if ( stage !== props.sample.stage ) emit( 'select', { stage } );
    },
);
</script>

<template>
    <div class="tour-sample-guide">
        <span class="tour-position">Phase separation · Teaching model</span>
        <p>
            Select <strong>Play</strong> to see small regions join or shrink. Move
            <strong>Time</strong> to pause at a model stage. Increase <strong>Cut depth</strong> to
            remove layers from the front.
        </p>
        <p role="status" :aria-live="playing ? 'off' : 'polite'" class="sample-reading">
            <b>{{ sample.gold ? 'Gold' : 'Blue' }}</b> · {{ fraction }}% of sites on the cut
        </p>
        <figure>
            <figcaption>
                Free energy per site
                <strong>{{ frame.energy.toFixed( 4 ) }}</strong>
            </figcaption>
            <svg
                viewBox="0 0 270 104"
                role="img"
                :aria-label="`Free energy per site at model time ${frame.time} is ${frame.energy.toFixed( 5 )}. It falls from ${frames[ 0 ].energy.toFixed( 5 )} to ${frames.at( -1 ).energy.toFixed( 5 )}.`"
            >
                <g stroke="#a7c2d4" fill="none">
                    <path d="M38 11H254M38 43.5H254M38 76H254" />
                    <path
                        v-for="tick in [ 8, 32, 128, 512 ]"
                        :key="tick"
                        :d="'M' + x( tick ) + ' 11V80'"
                        stroke-dasharray="2 3"
                    />
                </g>
                <g fill="currentColor" font-size="13" text-anchor="middle">
                    <text
                        v-for="tick in [ 0.05, 0.15, 0.25 ]"
                        :key="tick"
                        x="30"
                        :y="y( tick ) + 4"
                        text-anchor="end"
                    >
                        {{ tick }}
                    </text>
                    <text v-for="tick in [ 8, 32, 128, 512 ]" :key="tick" :x="x( tick )" y="96">
                        {{ tick }}
                    </text>
                </g>
                <polyline :points="curve" fill="none" stroke="#145a84" stroke-width="2.4" />
                <circle
                    v-for="point in frames"
                    :key="point.time"
                    :cx="x( point.time )"
                    :cy="y( point.energy )"
                    r="3"
                    fill="#145a84"
                />
                <circle
                    :cx="x( frame.time )"
                    :cy="y( frame.energy )"
                    r="5"
                    fill="#f6c257"
                    stroke="#132e4a"
                    stroke-width="2"
                />
                <rect class="tour-measure" width="270" height="104" v-bind="seek">
                    <title>Select a point to see the sample at that time</title>
                </rect>
            </svg>
            <p>Model time {{ frame.time }} · Log scale</p>
        </figure>
        <ModelData :read="() => coarseningData( frames, sample )" :playing @pause="emit( 'pause' )" />
        <p v-if="!still">
            The red marks show the cut. Select <strong>Swap</strong> to see the other phase in 3D.
        </p>
        <p v-else>Select <strong>Swap</strong> to highlight the other phase on the cut.</p>
        <p>
            This Cahn–Hilliard model uses a 32 × 32 × 32 grid. Opposite faces connect. Blue marks
            positive field values. Gold marks negative values.
        </p>
        <p>
            Time and energy use model units. Each stage plays for the same duration. The time
            between stages increases as the model runs. The study images show the separate 2016
            Sunway simulation.
        </p>
        <SafeLink href="https://pages.nist.gov/pfhub/benchmarks/benchmark1.ipynb/" class="arrow"
            >Model equations at NIST</SafeLink
        >
    </div>
</template>

<style>
.tour-sample-guide figure {
    margin: 0.65rem 0;
    padding: 0.65rem;
    background: var(--tint);
    border-radius: 5px;
    color: var(--ink);
    font-size: 0.86rem;
    font-variant-numeric: tabular-nums;
}
.tour-sample-guide figcaption {
    display: flex;
    margin-top: 0;
    gap: 0.5rem;
    justify-content: space-between;
    flex-wrap: wrap;
}
.tour-sample-guide figure svg {
    width: 100%;
    display: block;
    overflow: visible;
}
.tour-sample-guide figure p {
    text-align: center;
    margin: 0;
    font-size: 0.81rem;
}
.sample-reading {
    font-variant-numeric: tabular-nums;
    font-size: 0.91rem;
}
</style>
