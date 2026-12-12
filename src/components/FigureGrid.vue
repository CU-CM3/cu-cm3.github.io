<script setup>
import { figureLink } from '../../data/gallery.js';
import { imageUrl } from '../../js/ui.js';

defineProps( { figures: { type: Array, required: true }, eager: Boolean } );
</script>

<template>
    <div class="photos">
        <a v-for="figure in figures" :key="figure.id" class="photo" :href="figureLink( figure )">
            <img :loading="eager ? 'eager' : 'lazy'" :src="imageUrl( figure.file )" alt="" />
            <span>{{ figure.caption }}</span>
        </a>
    </div>
</template>
