<script setup>
import { computed } from 'vue';
import { bibtex, publicationId } from '../../js/bibliography.js';
import { citationFormats, downloadCitations } from '../../js/publications.js';
import CopyControl from './CopyControl.vue';

const props = defineProps( {
    paper: { type: Object, required: true },
    title: String,
} );
const citation = computed( () => bibtex( props.paper ) );
const filename = computed( () => publicationId( props.paper ).replace( /[^a-z0-9.-]/gi, '-' ) );
const heading = computed(
    () => props.title || ( props.paper.preprintYear ? 'Cite the arXiv preprint' : 'Cite this work' ),
);
</script>

<template>
    <section v-if="citation" class="block citation">
        <h2 tabindex="-1">{{ heading }}</h2>
        <div class="citation-bar">
            <CopyControl label="Copy BibTeX" :value="citation" />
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
    <p v-else class="citation-note">
        Citation download unavailable. The source does not confirm the full byline and publication
        details.
    </p>
</template>
