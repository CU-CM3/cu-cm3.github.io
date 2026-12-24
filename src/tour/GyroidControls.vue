<script setup>
import { computed } from 'vue';
import SectionSlider from './SectionSlider.vue';
import ModelPlay from './ModelPlay.vue';
import { channelPath, gyroidSection } from './gyroid.js';

const props = defineProps( { sample: Object, still: Boolean, playing: Boolean } );
const emit = defineEmits( [ 'select', 'toggle', 'play' ] );
const section = computed( () => gyroidSection( props.sample.height ) );
const channel = computed( () => channelPath( section.value ) );
</script>

<template>
    <div
        class="tour-panel tour-sample"
        :class="{ loaded: sample, still }"
        role="group"
        aria-label="Gyroid model"
    >
        <div class="sample-actions">
            <button type="button" class="sample-toggle" @click="emit( 'toggle' )">
                <svg v-if="!sample" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M2 15Q7 0 12 10T22 9M2 15q5 10 10-1T22 9M2 15l3-9q5-6 10 3l7 0" />
                </svg>
                {{ sample ? 'Study images' : still ? 'Explore sections' : 'Explore a 3D gyroid' }}
            </button>
            <button
                v-if="sample"
                class="sample-swap"
                type="button"
                @click="emit( 'select', { height: 100 } )"
            >
                Full sheet
            </button>
        </div>
        <template v-if="sample">
            <svg
                class="sample-face gyroid-face"
                viewBox="-0.24 -0.24 1.48 1.48"
                role="img"
                :aria-label="`Horizontal section at ${sample.height}% height, turned ${sample.turn}°. Each channel covers half of the square.`"
            >
                <g :transform="`rotate(${sample.turn} .5 .5)`">
                    <svg width="1" height="1" overflow="hidden">
                        <rect width="1" height="1" fill="#176f7e" />
                        <g
                            :transform="section.alongX ? undefined : 'matrix(0 1 1 0 0 0)'"
                            fill="#df6993"
                        >
                            <path
                                v-for="i in [ -1, 0, 1 ]"
                                :key="i"
                                :d="channel"
                                :transform="`translate(0 ${i})`"
                            />
                        </g>
                    </svg>
                    <rect width="1" height="1" stroke="#d3e8ec" stroke-width=".012" fill="none" />
                    <circle cx=".5" cy="1.077" r=".04" fill="#ffca64" />
                </g>
            </svg>
            <div class="sample-sliders">
                <ModelPlay
                    label="gyroid cuts"
                    :playing
                    :replay="sample.height === 0"
                    @click="emit( 'play' )"
                />
                <SectionSlider
                    id="tour-gyroid-height"
                    label="Height"
                    :max="200"
                    :value="2 * sample.height"
                    :reading="sample.height + '%'"
                    :description="sample.height + '% of the cube height'"
                    @select="emit( 'select', { height: $event / 2 } )"
                />
                <SectionSlider
                    id="tour-gyroid-turn"
                    label="Turn"
                    :max="360"
                    :value="sample.turn"
                    unit="°"
                    @select="emit( 'select', { turn: $event } )"
                />
            </div>
            <div v-if="!still" class="sample-measure" aria-hidden="true">
                <span
                    >Boundary length <b>{{ section.length.toFixed( 3 ) }}</b> × cube edge</span
                >
            </div>
        </template>
    </div>
</template>

<style>
.gyroid-face {
    background: #203d58;
}
</style>
