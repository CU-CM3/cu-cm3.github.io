<script setup>
import { computed } from 'vue';
import { diffusionProfile, endSite, lastStep, maxReach, sites, siteShare } from './diffusion.js';
import { sectionPointer } from './section-pointer.js';
import SectionSlider from './SectionSlider.vue';
import ModelPlay from './ModelPlay.vue';

const props = defineProps( { sample: Object, still: Boolean, playing: Boolean } );
const emit = defineEmits( [ 'select', 'toggle', 'play' ] );
const profile = computed( () => diffusionProfile( props.sample ) );
const shares = computed( () => [
    siteShare( profile.value.near, props.sample.site ),
    siteShare( profile.value.far, props.sample.site ),
] );
const pick = sectionPointer(
    136,
    () => 120,
    ( percent ) => {
        const site = Math.round( ( percent / 50 - 1 ) * endSite );
        if ( site !== props.sample.site ) emit( 'select', { site } );
    },
    50 / endSite,
);
</script>

<template>
    <div
        class="tour-panel tour-diffusion"
        :class="{ loaded: sample, still }"
        role="group"
        aria-label="Diffusion on a line"
    >
        <button v-if="!sample" type="button" @click="emit( 'toggle' )">
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2 20h20M3 17v-3m4.5 3V8m4.5 9V3m4.5 14V8m4.5 9v-3" stroke-width="2.5" />
            </svg>
            Compare diffusion
        </button>
        <template v-else>
            <svg
                v-if="still"
                class="diffusion-board"
                viewBox="0 0 272 161"
                role="img"
                :aria-label="`Step ${sample.step}. Top row, reach 1. Bottom row, reach ${sample.reach}. Both rows use the same scale. Site ${sample.site} is selected.`"
            >
                <rect x="0" y="0" width="272" height="161" rx="5" fill="#143644" />
                <g
                    v-for="( row, i ) of [ profile.near, profile.far ]"
                    :key="i"
                    :transform="'translate(0 ' + 66 * i + ')'"
                >
                    <text x="10" y="15" fill="white" font-size="12">
                        Reach {{ i ? sample.reach : 1 }}
                    </text>
                    <text x="262" y="15" fill="#ffebc0" font-size="12" text-anchor="end">
                        Site {{ sample.site }} · {{ shares[ i ] }}
                    </text>
                    <g
                        v-for="( site, slot ) of sites"
                        :key="site"
                        :transform="'translate(' + ( 136 + 15 * site ) + ' 0)'"
                    >
                        <rect x="-6" y="21" width="12" height="43" rx="1" fill="#0b2430" />
                        <rect
                            x="-6"
                            :y="64 - ( row[ slot ] * 43 ) / profile.peak"
                            width="12"
                            :height="( row[ slot ] * 43 ) / profile.peak"
                            rx="1"
                            :fill="site === sample.site ? '#fffae0' : i ? '#f6b349' : '#53d8cf'"
                        />
                        <rect
                            v-if="site === sample.site"
                            x="-6.75"
                            y="20.25"
                            width="13.5"
                            height="45"
                            stroke="white"
                            fill="none"
                        />
                    </g>
                </g>
                <g fill="white" font-size="11.5" text-anchor="middle">
                    <text v-for="n in 9" :key="n" :x="136 + ( n - 5 ) * 30" y="150">
                        {{ 2 * ( n - 5 ) }}
                    </text>
                </g>
                <rect class="tour-measure" width="272" height="161" v-bind="pick">
                    <title>Select a site to compare both rows</title>
                </rect>
            </svg>
            <div class="diffusion-sliders">
                <SectionSlider
                    id="tour-diffusion-step"
                    label="Step"
                    :max="lastStep"
                    :value="sample.step"
                    unit=""
                    :description="
                        sample.step
                            ? 'Step ' + sample.step + ' of ' + lastStep
                            : 'Start, all material at site 0'
                    "
                    @select="emit( 'select', { step: $event } )"
                />
                <SectionSlider
                    id="tour-diffusion-reach"
                    label="Reach"
                    :min="1"
                    :max="maxReach"
                    :value="sample.reach"
                    unit=""
                    :description="`Bottom row, ${sample.reach} ${sample.reach === 1 ? 'site' : 'sites'} on each side`"
                    @select="emit( 'select', { reach: $event } )"
                />
                <SectionSlider
                    id="tour-diffusion-site"
                    label="Site"
                    :min="-endSite"
                    :max="endSite"
                    :value="sample.site"
                    unit=""
                    :description="'Site ' + sample.site"
                    @select="emit( 'select', { site: $event } )"
                />
            </div>
            <ModelPlay
                label="diffusion"
                :playing
                :replay="sample.step === lastStep"
                @click="emit( 'play' )"
            />
            <div
                class="diffusion-shares"
                role="status"
                :aria-live="playing ? 'off' : 'polite'"
                aria-atomic="true"
            >
                <span
                    >Top <b>{{ shares[ 0 ] }}</b></span
                >
                <span
                    >Bottom <b>{{ shares[ 1 ] }}</b></span
                >
            </div>
            <button type="button" class="diffusion-back" @click="emit( 'toggle' )">
                Talk details
            </button>
        </template>
    </div>
</template>

<style>
.tour-diffusion {
    justify-content: center;
}
.tour-panel.tour-diffusion button {
    display: flex;
    justify-content: center;
    padding-inline: 0.7rem;
    gap: 0.45rem;
}
.tour-diffusion.loaded {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    width: 27rem;
    font-size: 0.86rem;
}
.diffusion-board {
    grid-column: 1 / -1;
    width: 100%;
    height: auto;
    forced-color-adjust: none;
}
.diffusion-sliders {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: 1.2fr 1fr 1.1fr;
    gap: 1.1rem;
    padding: 0.45rem 0.6rem 0;
    color: var(--ink);
    border-bottom: 1px solid var(--line);
}
.diffusion-sliders .mesh-range {
    align-items: flex-start;
    height: max(44px, 3.25em);
    font-size: inherit;
    margin: 0;
}
.diffusion-sliders input {
    padding: 1.35em 0 0;
    font-size: inherit;
    cursor: ew-resize;
}
.diffusion-shares {
    display: flex;
    justify-content: space-evenly;
    flex-wrap: wrap;
    column-gap: 0.5rem;
    padding-block: 0.25rem;
    font-variant-numeric: tabular-nums;
    color: #006662;
}
.diffusion-shares span:last-child {
    color: #904707;
}
.diffusion-back {
    border-inline-start: 1px solid var(--line);
}
@container activity (max-width: 23rem) {
    .tour-diffusion.loaded {
        font-size: min(0.82rem, 4.6cqw);
    }
    .diffusion-sliders {
        gap: 0.8rem;
    }
    .tour-diffusion .diffusion-back {
        padding-inline: 0.35rem;
    }
}
@container activity (max-width: 19.5rem) {
    .tour-diffusion.loaded {
        max-width: calc(100% - 0.5rem);
    }
    .diffusion-sliders {
        column-gap: 0.65rem;
        padding-inline: 0.4rem;
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .diffusion-shares {
        display: grid;
        justify-content: start;
        padding-inline-start: 0.5rem;
    }
}
</style>
