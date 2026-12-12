<script setup>
import { computed } from 'vue';
import { news, newsText } from '../../data/news.js';
import { BackLink } from '../../js/ui.js';
import CopyControl from '../components/CopyControl.vue';
import RecordCatalog from '../components/RecordCatalog.vue';
import NewsRow from '../components/NewsRow.vue';
import NewsStory from './NewsStory.vue';

const props = defineProps( { id: String } );
const story = computed( () => news.find( ( entry ) => entry.id === props.id ) );
const years = ( item ) => [ item.date.slice( 0, 4 ) ];
const feedUrl = new URL( 'news.xml', document.baseURI ).href;
const currentUrl = () => location.href;
const hasReturnLink = Boolean( history.state?.fromLabel );
</script>

<template>
    <NewsStory v-if="story" :story="story" />
    <div v-else-if="id" class="wrap page">
        <h1>News story not found</h1>
        <a class="arrow" href="#news">Browse all news</a>
    </div>
    <div v-else class="wrap page">
        <BackLink v-if="hasReturnLink" path="#news" label="All news" />
        <div class="news-heading">
            <h1>News</h1>
            <div class="sources">
                <a :href="feedUrl" type="application/rss+xml">RSS feed</a>
                <CopyControl label="Copy feed link" :value="feedUrl" />
            </div>
        </div>
        <div class="news-list">
            <RecordCatalog
                name="news item"
                :items="news"
                :text="newsText"
                :years="years"
                search-label="Search news"
                placeholder="e.g. Apr 3"
            >
                <template #action
                    ><CopyControl label="Copy list link" :value="currentUrl"
                /></template>
                <template #row="{ item, search }">
                    <NewsRow :item="item" :search="search" tag="h2" />
                </template>
            </RecordCatalog>
        </div>
    </div>
</template>
