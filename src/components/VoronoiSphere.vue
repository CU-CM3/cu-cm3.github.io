<script setup>
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { imageUrl } from '../../js/ui.js';
import { attachVoronoiSphere } from '../../js/voronoi.js';

const canvas = ref( null );
const renderer = shallowRef( null );
const showPoster = ref( false );
const description =
    'Spherical Voronoi mesh. Each cell contains the surface points closest to its dot.';
const turns = [
    [ 'ArrowLeft', 'Rotate left', '←' ],
    [ 'ArrowRight', 'Rotate right', '→' ],
    [ 'ArrowUp', 'Rotate up', '↑' ],
    [ 'ArrowDown', 'Rotate down', '↓' ],
];

onMounted( () => {
    renderer.value = attachVoronoiSphere( canvas.value );
    showPoster.value = !renderer.value;
} );
onBeforeUnmount( () => renderer.value?.destroy() );
</script>

<template>
    <img
        v-if="showPoster"
        class="mesh-poster"
        width="768"
        height="768"
        :src="imageUrl( 'spherical-voronoi.webp' )"
        :alt="description"
    />
    <canvas
        v-else
        ref="canvas"
        width="768"
        height="768"
        tabindex="0"
        role="img"
        :aria-label="description"
        aria-description="Use the arrow keys to rotate the mesh. Press Home to reset the view."
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home"
    ></canvas>
    <div v-if="renderer" class="mesh-controls" role="group" aria-label="Mesh rotation">
        <button
            v-for="[ key, label, arrow ] in turns"
            :key="key"
            type="button"
            :aria-label="label"
            :title="label"
            @click="renderer.turn( key )"
        >
            {{ arrow }}
        </button>
        <button type="button" class="mesh-reset" @click="renderer.reset()">Reset view</button>
    </div>
</template>
