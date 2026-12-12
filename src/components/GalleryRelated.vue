<script setup>
import { computed } from 'vue';
import { gallerySections } from '../../data/gallery.js';
import { areas } from '../../data/group.js';
import { news } from '../../data/news.js';
import { projects, projectLink } from '../../data/projects.js';
import { LinkList } from '../../js/ui.js';
import { publicationById, publicationId, publicationLink } from '../../js/bibliography.js';

const props = defineProps( { topic: { type: Object, required: true }, figure: Object } );
const papers = computed( () => {
    const ids = props.figure?.paper ? [ props.figure.paper ] : props.topic.papers || [];
    return ids.map( ( id ) => publicationById.get( id ) );
} );
const links = computed( () => {
    const project = projects.find( ( item ) => item.id === props.topic.project );
    const story = news.find( ( item ) => item.id === props.figure?.news );
    const relatedTopic = gallerySections.find( ( item ) => item.id === props.figure?.relatedTopic );
    const links = [];
    if ( project ) links.push( [ project.title, projectLink( project ) ] );
    if ( story ) links.push( [ story.title, '#news/' + story.id ] );
    if ( relatedTopic ) links.push( [ relatedTopic.title, '#gallery/' + relatedTopic.id ] );
    for ( const area of areas ) {
        if ( props.topic.areas.includes( area.id ) ) links.push( [ area.title, '#research/' + area.id ] );
    }
    return links;
} );
</script>

<template>
    <div class="figure-related">
        <section v-if="papers.length">
            <h2>Related publications</h2>
            <ul class="links">
                <li v-for="paper in papers" :key="publicationId( paper )">
                    <a :href="publicationLink( paper )">{{ paper.title }}</a>
                    <small>{{ [ paper.journal, paper.year ].filter( Boolean ).join( ' · ' ) }}</small>
                </li>
            </ul>
        </section>
        <section v-if="links.length">
            <h2>Related research</h2>
            <LinkList :links="links" />
        </section>
    </div>
</template>
