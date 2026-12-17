<script setup>
import { computed } from 'vue';
import { storySections } from '../../js/research.js';
import { newsTopics } from '../../data/news.js';
import { storyLinks } from '../../js/news-archive.js';
import { researcherById } from '../../data/people.js';
import { BackLink, DateLabel, LinkList, printLink } from '../../js/ui.js';
import NewsSteps from '../components/NewsSteps.vue';
import PhotoGrid from '../components/PhotoGrid.vue';

const props = defineProps( { story: { type: Object, required: true } } );
const sources = computed( () => storyLinks( props.story ) );
const singlePhoto = computed( () => props.story.images.length === 1 );
const related = computed( () => storySections( props.story, sources.value.research ) );
</script>

<template>
    <article class="wrap page story">
        <BackLink path="#news" label="All news" />
        <div class="story-layout">
            <div class="story-heading">
                <h1>{{ story.title }}</h1>
                <div class="story-topics">
                    <DateLabel :date="story.date" />
                    <a
                        v-for="key in story.topics"
                        :key="key"
                        :href="printLink( '#news?topic=' + key )"
                        >{{ newsTopics[ key ] }}</a
                    >
                </div>
            </div>
            <PhotoGrid v-if="singlePhoto" :photos="story.images" eager />
            <div class="story-text">
                <p v-for="( paragraph, index ) in story.paragraphs" :key="index">
                    {{ paragraph }}
                </p>
                <LinkList v-if="sources.links.length" :links="sources.links" />
            </div>
        </div>
        <PhotoGrid v-if="story.images.length > 1" :photos="story.images" eager />
        <div v-if="related.length || story.people?.length" class="section-columns">
            <section v-for="section in related" :key="section.title" class="block">
                <h2>{{ section.title }}</h2>
                <LinkList :links="section.links" />
            </section>
            <section v-if="story.people?.length" class="block">
                <h2>People at CM³</h2>
                <div class="topics">
                    <a
                        v-for="id in story.people"
                        :key="id"
                        class="arrow"
                        :href="printLink( '#people/' + id )"
                    >
                        {{ researcherById.get( id ).name }}
                    </a>
                </div>
            </section>
        </div>
        <NewsSteps :story="story" />
    </article>
</template>
