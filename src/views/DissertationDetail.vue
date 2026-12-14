<script setup>
import { computed } from 'vue';
import { dissertationLink } from '../../data/dissertations.js';
import { researcherById } from '../../data/people.js';
import { displayName, thesisCitation } from '../../js/bibliography.js';
import { BackLink } from '../../js/ui.js';
import CitationPanel from '../components/CitationPanel.vue';
import CopyControl from '../components/CopyControl.vue';
import PrintControl from '../components/PrintControl.vue';
import RecordNavigation from '../components/RecordNavigation.vue';

const props = defineProps( { thesis: { type: Object, required: true } } );
const record = computed( () => thesisCitation( props.thesis ) );
const person = computed( () => researcherById.get( props.thesis.person ) );
const permalink = computed( () => new URL( dissertationLink( props.thesis ), location.href ).href );
</script>

<template>
    <article class="wrap page paper dissertation" data-back-label="Back to dissertation">
        <RecordNavigation
            :record="thesis"
            type="dissertation"
            :link="dissertationLink"
            collection="#people/dissertations"
        >
            <BackLink path="#people/dissertations" label="Doctoral dissertations" />
        </RecordNavigation>
        <div class="detail-overview">
            <div>
                <span class="metadata"
                    >Doctoral dissertation · Citation year {{ thesis.year }}</span
                >
                <h1>{{ thesis.title }}</h1>
                <div class="description">
                    <p>
                        <a :href="'#people/' + person.id">{{ displayName( thesis.author ) }}</a>
                    </p>
                    <p class="venue">{{ record.school }}</p>
                </div>
                <div class="paper-actions">
                    <div class="sources">
                        <a :href="'https://doi.org/' + thesis.doi">Academic Commons</a>
                        <a v-if="person.newsId" :href="'#news/' + person.newsId">Thesis defense</a>
                    </div>
                    <CopyControl label="Copy link" :value="permalink" />
                    <PrintControl>Print dissertation</PrintControl>
                </div>
            </div>
            <CitationPanel :paper="record" title="Cite this dissertation" />
        </div>
    </article>
</template>
