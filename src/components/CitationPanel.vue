<script setup>
import { computed } from 'vue';
import { bibtex, citationText, publicationId, recordText } from '../../js/bibliography.js';
import { citationFormats, downloadCitations } from '../../js/publications.js';
import CopyControl from './CopyControl.vue';

const props = defineProps( {
    paper: { type: Object, required: true },
    title: String,
} );
const citation = computed( () => bibtex( props.paper ) );
const plainText = computed(
    () => citationText( props.paper ) || recordText( props.paper, location.href ),
);
const filename = computed( () => publicationId( props.paper ).replace( /[^a-z0-9.-]/gi, '-' ) );
const heading = computed( () => {
    const year = props.paper.preprintYear;
    return props.title || ( year ? 'Cite the ' + year + ' arXiv preprint' : 'Cite this work' );
} );
</script>

<template>
    <section v-if="citation" class="block citation">
        <h2 tabindex="-1">{{ heading }}</h2>
        <p v-if="paper.preprintTitle">
            <cite>{{ paper.preprintTitle }}</cite>
        </p>
        <div class="citation-bar">
            <CopyControl label="Copy BibTeX" :value="citation" />
            <CopyControl label="Copy as text" :value="plainText" />
            <div class="citation-downloads">
                <button
                    v-for="format in citationFormats"
                    :key="format.extension"
                    :class="format.extension + '-single'"
                    @click="downloadCitations( [ paper ], filename, format )"
                >
                    Download .{{ format.extension }}
                </button>
            </div>
        </div>
        <pre><code>{{ citation }}</code></pre>
    </section>
    <section v-else class="block citation citation-note">
        <h2 tabindex="-1">Incomplete citation</h2>
        <p v-if="paper.coauthors">This record does not specify the order of the authors.</p>
        <p v-else-if="!paper.authors && !paper.editorNames">
            This record does not include the full list of authors.
        </p>
        <p v-else>Some publication details are missing.</p>
        <CopyControl label="Copy record as text" :value="plainText" />
    </section>
</template>
