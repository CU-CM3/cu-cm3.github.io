<script setup>
import { computed } from 'vue';
import { figureLink } from '../../data/gallery.js';
import PhotoStrip from './PhotoStrip.vue';
import { presentations } from './rooms.js';

const props = defineProps( {
    exhibit: { type: Object, required: true },
    slide: { type: Number, required: true },
    playing: Boolean,
    underScreen: Boolean,
} );
defineEmits( [ 'topic', 'select' ] );
const figure = computed( () => props.exhibit.presentation.figures[ props.slide ] );
</script>

<template>
    <div class="tour-gallery">
        <Teleport :disabled="!underScreen" :to="underScreen ? '.tour-activity' : '.tour-shell'">
            <label class="tour-topic-picker">
                <span v-if="!underScreen" class="tour-position">Research gallery</span>
                <span class="select-wrap">
                    <select
                        :value="exhibit.presentation.topic"
                        aria-label="Choose a gallery topic"
                        @change="$emit( 'topic', $event.target.value )"
                    >
                        <option
                            v-for="{ topic, label } in presentations"
                            :key="topic"
                            :value="topic"
                        >
                            {{ label }}
                        </option>
                    </select>
                </span>
            </label>
        </Teleport>
        <PhotoStrip
            aria-label="Figures on the lab screen"
            :photos="exhibit.photos"
            :index="slide"
            @select="$emit( 'select', $event )"
        />
        <p :aria-live="playing ? 'off' : 'polite'">{{ exhibit.photos[ slide ][ 1 ] }}</p>
        <a class="arrow" :href="figureLink( figure )">About this figure</a>
    </div>
</template>
