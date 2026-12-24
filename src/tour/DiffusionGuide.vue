<script setup>
import { computed } from 'vue';
import { diffusionHistory, lastStep, spread } from './diffusion.js';
import { diffusionData } from './measurements.js';
import { sectionPointer } from './section-pointer.js';
import ModelData from './ModelData.vue';

const props = defineProps( {
    sample: { type: Object, required: true },
    still: Boolean,
    playing: Boolean,
} );
const emit = defineEmits( [ 'select', 'pause' ] );
const x = ( step ) => 19 + ( 240 * step ) / lastStep;
const y = ( value ) => 97 - 17 * value;
function trace( reach ) {
    const values = diffusionHistory( reach ).map( spread );
    return { values, line: values.map( ( value, i ) => x( i ) + ',' + y( value ) ).join( ' ' ) };
}
const top = trace( 1 );
const bottom = computed( () => trace( props.sample.reach ) );
function stepTo( step ) {
    if ( step >= 0 && step <= lastStep && step !== props.sample.step ) emit( 'select', { step } );
}
const seek = sectionPointer(
    139,
    () => 120,
    ( percent ) => stepTo( Math.round( ( percent * lastStep ) / 100 ) ),
    100 / lastStep,
);
</script>

<template>
    <div class="tour-sample-guide">
        <span class="tour-position">Diffusion · Teaching model</span>
        <p>
            Each row starts with one unit of material at site 0. Select <strong>Play</strong> to see
            it spread. Use <strong>Step</strong> to pause at a specific step.
        </p>
        <figure class="diffusion-graph">
            <figcaption>
                <strong>Spread from site 0</strong>
                <span>Step {{ sample.step }}</span>
            </figcaption>
            <svg
                viewBox="0 0 270 119"
                role="img"
                :aria-label="`Spread after ${sample.step} steps. Top ${top.values[ sample.step ].toFixed( 2 )}. Bottom ${bottom.values[ sample.step ].toFixed( 2 )}.`"
            >
                <g stroke="#a7c2d4" fill="none">
                    <path
                        v-for="tick in [ 0, 1, 2, 3, 4, 5 ]"
                        :key="tick"
                        :d="'M19 ' + y( tick ) + 'H259'"
                    />
                    <path
                        v-for="tick in [ 0, 6, 12, 18, 24 ]"
                        :key="tick"
                        :d="'M' + x( tick ) + ' 12V97'"
                        stroke-dasharray="2 3"
                    />
                </g>
                <g fill="currentColor" font-size="12" text-anchor="middle">
                    <text v-for="tick in [ 0, 1, 2, 3, 4, 5 ]" :key="tick" x="7" :y="y( tick ) + 4">
                        {{ tick }}
                    </text>
                    <text v-for="tick in [ 0, 6, 12, 18, 24 ]" :key="tick" :x="x( tick )" y="114">
                        {{ tick }}
                    </text>
                </g>
                <path
                    :d="'M' + x( sample.step ) + ' 7V98'"
                    stroke="currentColor"
                    stroke-width="1.2"
                />
                <polyline :points="top.line" fill="none" stroke="#006662" stroke-width="2.4" />
                <polyline
                    :points="bottom.line"
                    fill="none"
                    stroke="#a34e05"
                    stroke-dasharray="5 3"
                    stroke-width="2.6"
                />
                <circle
                    :cx="x( sample.step )"
                    :cy="y( top.values[ sample.step ] )"
                    r="4.5"
                    fill="white"
                    stroke="#006662"
                    stroke-width="2.1"
                />
                <rect
                    :x="x( sample.step ) - 3.3"
                    :y="y( bottom.values[ sample.step ] ) - 3.3"
                    width="6.6"
                    height="6.6"
                    fill="#a34e05"
                />
                <rect class="tour-measure" width="270" height="119" v-bind="seek">
                    <title>Select a point to change the step</title>
                </rect>
            </svg>
            <div class="diffusion-shares">
                <span
                    >○ Top <b>{{ top.values[ sample.step ].toFixed( 2 ) }}</b></span
                >
                <span
                    >■ Bottom <b>{{ bottom.values[ sample.step ].toFixed( 2 ) }}</b></span
                >
            </div>
            <div class="diffusion-steps">
                <button
                    type="button"
                    :aria-disabled="sample.step === 0"
                    @click="stepTo( sample.step - 1 )"
                >
                    ← Previous step
                </button>
                <button
                    type="button"
                    :aria-disabled="sample.step === lastStep"
                    @click="stepTo( sample.step + 1 )"
                >
                    Next step →
                </button>
            </div>
        </figure>
        <ModelData :read="() => diffusionData( sample )" :playing @pause="emit( 'pause' )" />
        <p>
            The top row sends material only to adjacent sites. Set <strong>Reach</strong> to 4 so
            the bottom row can send it up to four sites away.
        </p>
        <p>
            Select a site to compare the two amounts. The bars share a scale that adjusts at each
            step.
        </p>
        <p class="diffusion-rule">
            At each step, a site keeps half its material and divides the other half equally among
            the sites in reach on both sides. If a share would go past an end, it stays at the
            sending site.
        </p>
        <p>
            This example compares two transfer rules. The seminar covered a method to couple local
            and nonlocal models.
        </p>
    </div>
</template>

<style>
.diffusion-steps {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    column-gap: 0.6rem;
    margin-bottom: -0.45rem;
}
.diffusion-steps button {
    font-size: 0.84rem;
    font-weight: 550;
    color: var(--blue);
}
.diffusion-steps button[aria-disabled='true'] {
    color: var(--text);
    cursor: default;
}
.diffusion-steps button[aria-disabled='false']:hover {
    text-decoration: underline;
}
.diffusion-rule {
    margin-top: 0.65rem;
}
</style>
