<script setup>
import { computed } from 'vue';
import {
    citationType,
    preprintCitation,
    publicationLink,
    readingListText,
    recordText,
} from '../../js/bibliography.js';
import { citationFormats, downloadCitations } from '../../js/publications.js';
import CopyControl from './CopyControl.vue';

const props = defineProps( {
    papers: { type: Array, required: true },
    filename: { type: String, default: 'cm3-publications' },
    bothVersions: Boolean,
} );
const eligible = computed( () => props.papers.filter( citationType ) );
const preprints = computed( () => eligible.value.filter( ( paper ) => paper.preprintYear ).length );
const omitted = computed( () => props.papers.filter( ( paper ) => !citationType( paper ) ) );
const omittedText = computed( () =>
    omitted.value.length === 1
        ? recordText( omitted.value[ 0 ], location.href )
        : readingListText( omitted.value, location.href ),
);

// Each file follows the result order. Never put both versions in one export.
const files = computed( () => {
    const n = eligible.value.length;
    if ( !n ) return [];
    const main = { papers: eligible.value, filename: props.filename };
    if ( props.bothVersions ) {
        return [
            { ...main, label: n + ( n === 1 ? ' published paper' : ' published papers' ) },
            {
                papers: eligible.value.map( preprintCitation ),
                filename: 'cm3-preprints',
                label: n + ( n === 1 ? ' arXiv preprint' : ' arXiv preprints' ),
            },
        ];
    }
    return [ { ...main, label: n + ( n === 1 ? ' citation' : ' citations' ) } ];
} );
</script>

<template>
    <div class="bib-export" :class="{ 'bib-versions': bothVersions }">
        <template v-for="file in files" :key="file.filename">
            <span>
                {{ bothVersions ? 'Cite' : 'Export' }} {{ file.label }}
                <template v-if="!bothVersions && preprints">
                    ({{ preprints }} {{ preprints === 1 ? 'preprint' : 'preprints' }})
                </template>
            </span>
            <div class="citation-downloads">
                <button
                    v-for="format in citationFormats"
                    :key="format.extension"
                    :class="format.extension + '-download'"
                    :aria-label="
                        'Download ' + format.name + ' for ' + file.label + ' in these results'
                    "
                    @click="downloadCitations( file.papers, file.filename, format )"
                >
                    {{ format.name }}
                </button>
            </div>
        </template>
        <details v-if="omitted.length" class="bib-omitted">
            <summary>
                {{ omitted.length }}
                {{ omitted.length === 1 ? 'incomplete record' : 'incomplete records' }}
            </summary>
            <p>
                Citation files omit records with missing publication details or an unconfirmed
                author order.
            </p>
            <ul>
                <li v-for="paper in omitted" :key="publicationLink( paper )">
                    <a :href="publicationLink( paper )">{{ paper.title }}</a> ({{ paper.year }})
                    <span v-if="paper.preprintWithdrawn"> · Withdrawn preprint</span>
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
