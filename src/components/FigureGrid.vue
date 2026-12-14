<script setup>
import { figureLink } from '../../data/gallery.js';
import SiteImage from './SiteImage.vue';

defineProps( { figures: { type: Array, required: true }, eager: Boolean } );
</script>

<template>
    <div class="photos">
        <a v-for="figure in figures" :key="figure.id" class="photo" :href="figureLink( figure )">
            <SiteImage
                :loading="eager ? 'eager' : 'lazy'"
                :size="figures.length === 1 ? 'original' : 'thumbnail'"
                :file="figure.file"
                alt=""
                fallback="Preview unavailable. Open figure"
            />
            <span>{{ figure.caption }}</span>
        </a>
    </div>
</template>
