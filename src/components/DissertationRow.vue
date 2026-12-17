<script setup>
import { computed } from 'vue';
import { printLink } from '../../js/ui.js';
import { dissertationLink } from '../../data/dissertations.js';
import { researcherById } from '../../data/people.js';

const props = defineProps( {
    thesis: { type: Object, required: true },
    showAuthor: { type: Boolean, default: true },
} );
const person = computed( () => researcherById.get( props.thesis.person ) );
const url = computed( () => 'https://doi.org/' + props.thesis.doi );
</script>

<template>
    <article class="record publication dissertation">
        <span class="metadata">{{ thesis.year }}</span>
        <div>
            <h3>
                <a :href="printLink( dissertationLink( thesis ) )">{{ thesis.title }}</a>
            </h3>
            <p v-if="showAuthor">
                <a :href="printLink( '#people/' + person.id )">{{ person.name }}</a>
            </p>
            <div class="sources">
                <a :href="url" :aria-label="'DOI ' + thesis.doi + ' in Academic Commons'"
                    >DOI {{ thesis.doi }}</a
                >
                <a :href="dissertationLink( thesis ) + '?cite'" :aria-label="'Cite ' + thesis.title"
                    >Cite</a
                >
                <a v-if="person.newsId" :href="'#news/' + person.newsId">Thesis defense</a>
            </div>
        </div>
    </article>
</template>
