<script setup>
import { computed } from 'vue';
import { galleryReferences } from '../../js/research.js';
import { LinkList } from '../../js/ui.js';
import { publicationId, publicationLink } from '../../js/bibliography.js';

const props = defineProps( { topic: { type: Object, required: true }, figure: Object } );
const related = computed( () => galleryReferences( props.topic, props.figure ) );
</script>

<template>
    <div class="figure-related">
        <section v-if="related.papers.length">
            <h2>Related publications</h2>
            <ul class="links">
                <li v-for="paper in related.papers" :key="publicationId( paper )">
                    <a :href="publicationLink( paper )">{{ paper.title }}</a>
                    <small>{{ [ paper.journal, paper.year ].filter( Boolean ).join( ' · ' ) }}</small>
                </li>
            </ul>
        </section>
        <section v-if="related.links.length">
            <h2>Related research</h2>
            <LinkList :links="related.links" />
        </section>
    </div>
</template>
