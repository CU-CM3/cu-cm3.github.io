<script setup>
import { computed } from 'vue';
import {
    citationType,
    publicationLink,
    readingListText,
    recordText,
} from '../../js/bibliography.js';
import { citationFormats, downloadCitations } from '../../js/publications.js';
import CopyControl from './CopyControl.vue';

const props = defineProps( {
    papers: { type: Array, required: true },
    filename: { type: String, default: 'cm3-publications' },
} );
const eligible = computed( () => props.papers.filter( citationType ) );
const count = computed( () => eligible.value.length );
const noun = computed( () => ( count.value === 1 ? 'citation' : 'citations' ) );
const preprints = computed( () => eligible.value.filter( ( paper ) => paper.preprintYear ).length );
const omitted = computed( () => props.papers.filter( ( paper ) => !citationType( paper ) ) );
const omittedText = computed( () =>
    omitted.value.length === 1
        ? recordText( omitted.value[ 0 ], location.href )
        : readingListText( omitted.value, location.href ),
);

function downloadLabel( format ) {
    return `Download ${format.name} for ${count.value} verified ${noun.value} in these results`;
}
</script>

<template>
    <div class="bib-export">
        <span v-if="count">
            Export {{ count }} {{ noun }}
            <template v-if="preprints">
                ({{ preprints }} {{ preprints === 1 ? 'preprint' : 'preprints' }})
            </template>
        </span>
        <div v-if="count" class="citation-downloads">
            <button
                v-for="format in citationFormats"
                :key="format.extension"
                :class="format.extension + '-download'"
                :aria-label="downloadLabel( format )"
                @click="downloadCitations( eligible, filename, format )"
            >
                {{ format.name }}
            </button>
        </div>
        <details v-if="omitted.length" class="bib-omitted">
            <summary>
                {{ omitted.length }}
                {{ omitted.length === 1 ? 'incomplete record' : 'incomplete records' }}
            </summary>
            <p>
                BibTeX and RIS downloads omit records with missing publication details or an
                unconfirmed author order.
            </p>
            <ul>
                <li v-for="paper in omitted" :key="publicationLink( paper )">
                    <a :href="publicationLink( paper )">{{ paper.title }}</a> ({{ paper.year }})
                </li>
            </ul>
            <CopyControl
                :label="
                    omitted.length === 1
                        ? 'Copy record as text'
                        : 'Copy ' + omitted.length + ' records as text'
                "
                :value="omittedText"
            />
        </details>
    </div>
</template>
