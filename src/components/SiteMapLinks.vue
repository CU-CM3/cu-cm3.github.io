<script setup>
import { sections } from '../../js/sections.js';
</script>

<template>
    <nav class="site-map" aria-label="Site map">
        <div v-for="[ section, path, pages ] in sections" :key="path" class="map-row">
            <a class="arrow" :href="path">{{ section }}</a>
            <div v-if="pages" class="map-pages">
                <a v-for="[ label, url ] in pages" :key="url" :href="url">{{ label }}</a>
                <a v-if="path === '#research'" href="./research/">Research reading view</a>
                <a v-if="path === '#people'" href="./people/">People A–Z</a>
                <a v-if="path === '#publications'" href="./bibliography.html">Full bibliography</a>
                <a v-if="path === '#news'" href="./news/">News reading view</a>
                <a v-if="path === '#seminars'" href="./seminars/">Seminar reading view</a>
            </div>
        </div>
    </nav>
</template>
