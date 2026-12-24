<script setup>
import { computed } from 'vue';
import SectionSlider from './SectionSlider.vue';
import ModelPlay from './ModelPlay.vue';
import { countBlue, grid, phasePercent, sampleSection, sectionPath, times } from './coarsening.js';

const props = defineProps( {
    sample: Object,
    frame: Object,
    failed: Boolean,
    playing: Boolean,
    still: Boolean,
} );
const emit = defineEmits( [ 'select', 'toggle', 'retry', 'play' ] );
const cut = computed( () => sampleSection( props.frame.field, props.sample.depth ) );
const ink = computed( () => sectionPath( cut.value ) );
const blue = computed( () => countBlue( cut.value ) );
const swap = computed( () => ( props.sample.gold ? 'Show the blue phase' : 'Show the gold phase' ) );
</script>

<template>
    <div
        class="tour-panel tour-sample"
        :class="{ loaded: frame, still }"
        role="group"
        aria-label="Phase separation"
    >
        <div class="sample-actions">
            <button type="button" class="sample-toggle" @click="emit( 'toggle' )">
                <svg v-if="!sample" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                        d="M2.5 6.5 12 1.5l9.5 5v11l-9.5 5-9.5-5Zm0 0 9.5 5 9.5-5M12 11.5v11M7 4l10 5.4"
                    />
                </svg>
                {{ sample ? 'Study images' : still ? 'Explore sections' : 'Explore a 3D sample' }}
            </button>
            <button
                v-if="frame"
                type="button"
                class="sample-swap"
                :aria-label="'Swap phases. ' + swap"
                :title="swap"
                @click="emit( 'select', { gold: !sample.gold } )"
            >
                <span :class="{ gold: sample.gold }" aria-hidden="true"></span>
                Swap
            </button>
        </div>
        <template v-if="frame">
            <svg
                class="sample-face"
                :viewBox="`0 0 ${grid} ${grid}`"
                role="img"
                :aria-label="`Front section at depth ${sample.depth}. ${blue} blue and ${grid ** 2 - blue} gold grid sites.`"
            >
                <rect
                    :width="grid"
                    :height="grid"
                    :fill="still && !sample.gold ? '#f6e9ce' : '#f3bd56'"
                />
                <path
                    :transform="`translate(0 ${grid}) scale(1 -1)`"
                    :d="ink"
                    :fill="still && sample.gold ? '#547184' : '#145a84'"
                />
            </svg>
            <div class="sample-sliders">
                <ModelPlay
                    label="phase separation"
                    :playing
                    :replay="sample.stage === times.length - 1"
                    @click="emit( 'play' )"
                />
                <SectionSlider
                    id="tour-sample-time"
                    label="Time"
                    :max="times.length - 1"
                    :value="sample.stage"
                    :reading="String( frame.time )"
                    :description="`Model time ${frame.time}, stage ${sample.stage + 1} of ${times.length}`"
                    @select="emit( 'select', { stage: $event } )"
                />
                <SectionSlider
                    id="tour-sample-depth"
                    label="Cut depth"
                    :max="grid - 1"
                    :value="sample.depth"
                    unit=""
                    :description="sample.depth ? `${sample.depth} layers removed` : '0, full block'"
                    @select="emit( 'select', { depth: $event } )"
                />
            </div>
            <div v-if="!still" class="sample-measure" aria-hidden="true">
                <span
                    >{{ sample.gold ? 'Gold' : 'Blue' }} on cut
                    <b>{{ phasePercent( blue, sample.gold ) }}%</b></span
                >
                <span
                    >Energy per site <b>{{ frame.energy.toFixed( 4 ) }}</b></span
                >
            </div>
        </template>
        <template v-else-if="failed">
            <span role="status">Sample unavailable.</span>
            <button type="button" @click="emit( 'retry' )">Try again</button>
        </template>
        <span v-else-if="sample" role="status">Loading sample…</span>
    </div>
</template>

<style>
.tour-sample {
    gap: 0.45rem;
    flex-wrap: wrap;
    justify-content: center;
}
.tour-sample.loaded {
    display: grid;
    width: 26rem;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: 'face controls actions';
    column-gap: 0.85rem;
    padding: 0.25rem 0.35rem;
}
.sample-actions {
    grid-area: actions;
    display: grid;
    gap: 2px;
}
.tour-sample.tour-panel button {
    display: flex;
    gap: 0.45em;
    justify-content: center;
    padding: 0.1rem 0.65rem;
}
.tour-sample:not(.loaded) .sample-toggle {
    font-size: 0.93rem;
}
.tour-sample.loaded button {
    padding-inline: 0.34em;
    font-size: 0.82rem;
    line-height: 1.2;
    max-width: 5.3em;
}
.tour-sample .sample-swap {
    background: var(--tint);
}
.sample-swap span {
    width: 0.9em;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #145a84;
    border: 1px solid currentColor;
}
.sample-swap .gold {
    background: #f3bd56;
}
.sample-face {
    grid-area: face;
    width: min(6rem, 26cqw);
    height: auto;
    border-radius: 4px;
    forced-color-adjust: none;
    outline: 1px solid #102f5640;
    outline-offset: -1px;
}
.sample-sliders {
    grid-area: controls;
    display: grid;
    align-items: center;
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 0.55rem;
    color: var(--ink);
    font-size: 0.86rem;
}
.sample-sliders .mesh-range {
    margin: 0;
    height: max(44px, 3.32em);
    font-size: inherit;
    align-items: flex-start;
    cursor: pointer;
}
.sample-sliders .mesh-range:last-child {
    grid-column: 1 / -1;
}
.sample-sliders input {
    padding: 1.6em 0 0;
    cursor: ew-resize;
    font-size: inherit;
}
.sample-measure {
    display: none;
}
/* The graph in the guide is below the fold in a single column. Repeat
   the current measurement without announcing a second live region. */
@container tour ((max-width: 48em) and (orientation: portrait)) or (max-width: 34em) {
    .sample-measure {
        grid-column: 1 / -1;
        display: flex;
        gap: 0.2rem 0.65rem;
        flex-wrap: wrap;
        justify-content: space-evenly;
        padding: 0.35rem 0.25rem;
        border-top: 1px solid var(--line);
        color: var(--text);
        font-size: min(0.84rem, 4.5cqw);
        font-weight: 450;
        font-variant-numeric: tabular-nums;
    }
    .sample-measure b {
        color: var(--ink);
        font-weight: 650;
    }
}
@container activity (max-width: 22rem) or (max-width: 342px) {
    .tour-sample.loaded {
        column-gap: 0.55rem;
        max-width: calc(100% - 0.4rem);
    }
    .sample-sliders,
    .tour-sample.loaded button {
        font-size: min(0.8rem, 4.5cqw);
    }
    /* At high zoom, put Play below the section so both sliders keep
       their full width. The diagram in still views has a separate row. */
    .tour-sample.loaded:not(.still) {
        grid-template-columns: 44px minmax(0, 1fr) auto;
        grid-template-areas: 'face first actions' 'play second actions';
        gap: 2px min(0.55rem, 2.6cqw);
    }
    .tour-sample:not(.still) .sample-face {
        width: 44px;
    }
    .tour-sample:not(.still) .sample-sliders {
        display: contents;
    }
    .tour-sample:not(.still) .model-play {
        grid-area: play;
    }
    .tour-sample:not(.still) .mesh-range:first-of-type {
        grid-area: first;
    }
    .tour-sample:not(.still) .mesh-range:last-of-type {
        grid-area: second;
    }
}
.tour-sample.still.loaded {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'face' 'controls' 'actions';
    max-width: 100%;
    padding: 0.55rem;
}
.still .sample-face {
    width: min(100%, 16rem);
    justify-self: center;
}
.still .sample-actions {
    grid-template-columns: repeat(2, minmax(0, 1fr));
}
.still:not(.loaded) .sample-actions {
    grid-template-columns: auto;
}
.tour-sample.still.loaded button {
    max-width: none;
}
</style>
