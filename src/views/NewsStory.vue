<script setup>
import { computed } from 'vue';
import { gallery, figureLink } from '../../data/gallery.js';
import { newsLinks } from '../../data/news.js';
import { projects, projectLink } from '../../data/projects.js';
import { researcherById } from '../../data/people.js';
import { BackLink, DateLabel, LinkList } from '../../js/ui.js';
import NewsSteps from '../components/NewsSteps.vue';
import PhotoGrid from '../components/PhotoGrid.vue';

const props = defineProps( { story: { type: Object, required: true } } );
const links = computed( () => newsLinks( props.story ) );
const singlePhoto = computed( () => props.story.images.length === 1 );
const related = computed( () =>
    [
        {
            title: 'Research gallery',
            links: gallery
                .filter( ( figure ) => figure.news === props.story.id )
                .map( ( figure ) => [ figure.caption, figureLink( figure ) ] ),
        },
        {
            title: 'Related projects',
            links: projects
                .filter( ( project ) => project.news?.includes( props.story.id ) )
                .map( ( project ) => [ project.title, projectLink( project ) ] ),
        },
    ].filter( ( section ) => section.links.length ),
);
</script>

<template>
    <article class="wrap page story">
        <BackLink path="#news" label="All news" />
        <div class="story-layout">
            <div class="story-heading">
                <h1>{{ story.title }}</h1>
                <DateLabel :date="story.date" />
            </div>
            <PhotoGrid v-if="singlePhoto" :photos="story.images" eager />
            <div class="story-text">
                <p v-for="( paragraph, index ) in story.paragraphs" :key="index">
                    {{ paragraph }}
                </p>
                <LinkList v-if="links.length" :links="links" />
            </div>
        </div>
        <PhotoGrid v-if="story.images.length > 1" :photos="story.images" />
        <div v-if="related.length || story.people?.length" class="section-columns">
            <section v-for="section in related" :key="section.title" class="block">
                <h2>{{ section.title }}</h2>
                <LinkList :links="section.links" />
            </section>
            <section v-if="story.people?.length" class="block">
                <h2>People at CM³</h2>
                <div class="topics">
                    <a v-for="id in story.people" :key="id" class="arrow" :href="'#people/' + id">
                        {{ researcherById.get( id ).name }}
                    </a>
                </div>
            </section>
        </div>
        <NewsSteps :story="story" />
    </article>
</template>
