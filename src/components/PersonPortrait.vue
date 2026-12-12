<script setup>
import { ref } from 'vue';
import { imageUrl } from '../../js/ui.js';

defineProps( {
    person: { type: Object, required: true },
    alt: { type: String, default: '' },
} );
const failedImage = ref( null );
</script>

<template>
    <img
        v-if="person.image && person.image !== failedImage"
        :src="imageUrl( person.image )"
        :alt="alt"
        @error="failedImage = person.image"
    />
    <img v-else :src="imageUrl( 'people/default.svg' )" alt="" />
</template>
