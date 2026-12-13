<script setup>
import { computed, ref } from 'vue';
import { imageUrl } from '../../js/ui.js';

const props = defineProps( {
    person: { type: Object, required: true },
    alt: { type: String, default: '' },
} );
const failedImage = ref( null );
const initials = computed( () => {
    const parts = props.person.name.trim().split( /\s+/ );
    return ( parts[ 0 ][ 0 ] + ( parts.length > 1 ? parts.at( -1 )[ 0 ] : '' ) ).toUpperCase();
} );
</script>

<template>
    <img
        v-if="person.image && person.image !== failedImage"
        class="person-portrait"
        :src="imageUrl( person.image )"
        :alt="alt"
        @error="failedImage = person.image"
    />
    <svg v-else class="person-portrait" viewBox="0 0 100 100" aria-hidden="true">
        <rect width="100" height="100" fill="#e4f0f9" />
        <text
            x="50"
            y="64"
            text-anchor="middle"
            fill="#245888"
            font-size="40"
            font-family="var(--serif)"
        >
            {{ initials }}
        </text>
    </svg>
</template>
