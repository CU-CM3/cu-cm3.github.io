<script setup>
import { computed } from 'vue';
import { portraitsInList } from '../../js/directory.js';
import { openPortrait } from '../../js/ui.js';
import SiteImage from './SiteImage.vue';

const props = defineProps( {
    person: { type: Object, required: true },
    alt: { type: String, default: '' },
    loading: String,
    collection: Array,
} );
// Reserve the same space while a photo loads and when initials replace a missing photo.
const portraitStyle = computed( () => ( { '--portrait-limit': props.person.imageMaxWidth } ) );
function viewPortrait( event ) {
    const { person, collection } = props;
    event.currentTarget.focus( { preventScroll: true } );
    openPortrait( person, collection && portraitsInList( collection ) );
}
const initials = computed( () => {
    const parts = props.person.name.trim().split( /\s+/ );
    return ( parts[ 0 ][ 0 ] + ( parts.length > 1 ? parts.at( -1 )[ 0 ] : '' ) ).toUpperCase();
} );
</script>

<template>
    <button
        v-if="person.image"
        class="portrait-open"
        type="button"
        aria-haspopup="dialog"
        :aria-label="'View portrait of ' + person.name"
        :style="portraitStyle"
        @click="viewPortrait"
    >
        <SiteImage
            class="person-portrait"
            :file="person.image"
            :size="collection ? 'thumbnail' : 'original'"
            :alt="alt"
            :loading="loading"
            :fallback="initials"
            :style="{
                objectPosition: person.imagePosition,
                scale: person.imageScale,
                transformOrigin: person.imagePosition,
            }"
        />
        <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="8" cy="8" r="5.5" />
            <path d="m12 12 5.5 5.5 M8 5v6 M5 8h6" />
        </svg>
    </button>
    <span
        v-else
        class="person-portrait portrait-initials"
        :style="portraitStyle"
        aria-hidden="true"
    >
        <span>{{ initials }}</span>
    </span>
</template>
