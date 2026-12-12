<script setup>
import { computed } from 'vue';
import { citationType } from '../../js/bibliography.js';
import { citationFormats, downloadCitations } from '../../js/publications.js';

const props = defineProps( {
    papers: { type: Array, required: true },
    filename: { type: String, default: 'cm3-publications' },
} );
const eligible = computed( () => props.papers.filter( citationType ) );
const count = computed( () => eligible.value.length );
const noun = computed( () => ( count.value === 1 ? 'citation' : 'citations' ) );
const omitted = computed( () => props.papers.length - count.value );

function downloadLabel( format ) {
    return `Download ${format.name} for ${count.value} verified ${noun.value} in these results`;
}
</script>

<template>
    <div class="bib-export">
        <span>Export {{ count }} {{ noun }}</span>
        <button
            v-for="format in citationFormats"
            :key="format.extension"
            :class="format.extension + '-download'"
            :disabled="!count"
            :aria-label="downloadLabel( format )"
            @click="downloadCitations( eligible, filename, format )"
        >
            {{ format.name }}
        </button>
        <span v-if="omitted" class="bib-omitted">{{ omitted }} unavailable</span>
    </div>
</template>
