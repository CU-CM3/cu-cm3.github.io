<script setup>
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { imageUrl } from '../../js/ui.js';
import { attachVoronoiSphere } from '../../js/voronoi.js';

const canvas = ref( null );
const renderer = shallowRef( null );
const showPoster = ref( false );
const selected = ref( null );
const description =
    'Spherical Voronoi mesh. Each cell contains the surface points closest to its dot.';
const turns = [
    [ 'ArrowLeft', 'Rotate left', '←' ],
    [ 'ArrowRight', 'Rotate right', '→' ],
    [ 'ArrowUp', 'Rotate up', '↑' ],
    [ 'ArrowDown', 'Rotate down', '↓' ],
];

onMounted( () => {
    renderer.value = attachVoronoiSphere( canvas.value, ( cell ) => ( selected.value = cell ) );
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
        role="button"
        :aria-pressed="Boolean( selected )"
        :aria-label="description"
        aria-description="Use the arrow keys to rotate the mesh. Press Enter to select the center cell. Press Escape to clear the selection. Press Home to reset the view."
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter Space Escape Home"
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
    <figcaption>
        <strong>Spherical Voronoi mesh</strong>
        <span v-if="renderer" class="mesh-status" role="status">
            <template v-if="selected">
                Cell {{ selected.number }} has {{ selected.neighbors }} neighbors.
            </template>
            <template v-else>Drag to rotate. Select a cell.</template>
        </span>
        Illustration inspired by
        <a href="#publications/10.1137/s0036142903425410">Du and Ju (2005)</a>
    </figcaption>
</template>
