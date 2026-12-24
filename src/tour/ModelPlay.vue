<script setup>
import { computed } from 'vue';

const props = defineProps( { label: String, playing: Boolean, replay: Boolean } );
const action = computed( () => {
    const verb = props.playing ? 'Pause' : props.replay ? 'Replay' : 'Play';
    return verb + ' ' + props.label;
} );
</script>

<template>
    <button type="button" class="model-play" :title="action" :aria-label="action">
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path v-if="playing" d="M8 5v14M16 5v14" stroke-width="3.5" />
            <path v-else-if="replay" d="M3 11a9 9 0 1 1 2 7M3 5v6h6" stroke-width="2.2" />
            <path v-else d="m7 4 13 8-13 8Z" fill="currentColor" />
        </svg>
    </button>
</template>

<style>
.tour-panel button.model-play {
    width: 44px;
    height: 44px;
    padding: 0;
    background: var(--tint);
}
.tour-panel button.model-play:is(:hover, :focus-visible) {
    color: white;
    background: var(--blue);
}
.model-play svg {
    width: 1.2rem;
    height: 1.2rem;
}
</style>
