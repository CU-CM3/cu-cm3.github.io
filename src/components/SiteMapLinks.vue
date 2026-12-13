<script setup>
import { sections } from '../../js/sections.js';
</script>

<template>
    <nav class="site-map" aria-label="Site map">
        <div v-for="[ section, path, pages ] in sections" :key="path" class="map-row">
            <a class="arrow" :href="path">{{ section }}</a>
            <div v-if="pages" class="map-pages">
                <a v-for="[ label, url ] in pages" :key="url" :href="url">{{ label }}</a>
            </div>
        </div>
    </nav>
</template>
