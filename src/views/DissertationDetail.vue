<script setup>
import { computed } from 'vue';
import { dissertationLink } from '../../data/dissertations.js';
import { researcherById } from '../../data/people.js';
import { news } from '../../data/news.js';
import { displayName, thesisCitation, workPage } from '../../js/bibliography.js';
import { BackLink, LinkList, printLink } from '../../js/ui.js';
import CitationPanel from '../components/CitationPanel.vue';
import CopyControl from '../components/CopyControl.vue';
import PrintControl from '../components/PrintControl.vue';
import RecordNavigation from '../components/RecordNavigation.vue';

const props = defineProps( { thesis: { type: Object, required: true } } );
const record = computed( () => thesisCitation( props.thesis ) );
const person = computed( () => researcherById.get( props.thesis.person ) );
const stories = computed( () =>
    news
        .filter(
            ( story ) =>
                story.dissertation === props.thesis.person && story.id !== person.value.newsId,
        )
        .map( ( story ) => [ story.title, '#news/' + story.id ] ),
);
const permalink = computed( () => new URL( workPage( props.thesis ), document.baseURI ).href );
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
                        <a :href="printLink( '#people/' + person.id )">{{
                            displayName( thesis.author )
                        }}</a>
                    </p>
                    <p class="venue">{{ record.school }}</p>
                </div>
                <div class="paper-actions">
                    <div class="sources">
                        <a :href="'https://doi.org/' + thesis.doi">Academic Commons</a>
                        <a v-if="person.newsId" :href="'#news/' + person.newsId">Thesis defense</a>
                        <a class="reading-view" :href="permalink">Reading view</a>
                    </div>
                    <CopyControl label="Copy link" :value="permalink" />
                    <PrintControl>Print dissertation</PrintControl>
                </div>
            </div>
            <CitationPanel :paper="record" />
        </div>
        <div v-if="stories.length" class="detail-links">
            <section class="block">
                <h2>Group news</h2>
                <LinkList :links="stories" />
            </section>
        </div>
    </article>
</template>
