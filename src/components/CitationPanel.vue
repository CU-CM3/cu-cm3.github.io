<script setup>
import { computed } from 'vue';
import {
    bibtex,
    citationHeading,
    citationIssue,
    citationText,
    recordText,
    workFilename,
} from '../../js/bibliography.js';
import {
    CitationLine,
    citationFormats,
    downloadCitations,
    PreprintCitation,
} from '../../js/publications.js';
import CopyControl from './CopyControl.vue';

const props = defineProps( {
    paper: { type: Object, required: true },
} );
const citation = computed( () => bibtex( props.paper ) );
const plainText = computed(
    () => citationText( props.paper ) || recordText( props.paper, location.href ),
);
const filename = computed( () => workFilename( props.paper ) );
</script>

<template>
    <section v-if="citation" class="block citation">
        <h2 tabindex="-1">{{ citationHeading( paper ) }}</h2>
        <CitationLine :text="plainText" />
        <div class="citation-bar">
            <CopyControl label="Copy BibTeX" :value="citation" />
            <CopyControl label="Copy as text" :value="plainText" />
            <div class="citation-downloads">
                <span>Download</span>
                <button
                    v-for="format in citationFormats"
                    :key="format.extension"
                    :class="format.extension + '-single'"
                    :aria-label="'Download ' + format.name"
                    @click="downloadCitations( [ paper ], filename, format )"
                >
                    {{ format.name }}
                </button>
            </div>
        </div>
        <pre><code>{{ citation }}</code></pre>
        <PreprintCitation v-if="paper.preprint" v-slot="{ record }" :paper="paper">
            <CopyControl label="Copy preprint BibTeX" :value="bibtex( record )" />
            <CopyControl label="Copy preprint as text" :value="citationText( record )" />
        </PreprintCitation>
    </section>
    <section v-else class="block citation citation-note">
        <h2 tabindex="-1">Incomplete citation</h2>
        <p>{{ citationIssue( paper ) }}</p>
        <CopyControl label="Copy record as text" :value="plainText" />
    </section>
</template>
