<script setup>
import { computed, ref } from 'vue';
import { news } from '../../data/news.js';
import { imageCatalog, imageCount, newsCatalog } from '../../js/news-archive.js';
import { newsTabs } from '../../js/sections.js';
import { BackLink } from '../../js/ui.js';
import CopyControl from '../components/CopyControl.vue';
import RecordCatalog from '../components/RecordCatalog.vue';
import SectionTabs from '../components/SectionTabs.vue';
import NewsImages from '../components/NewsImages.vue';
import NewsRow from '../components/NewsRow.vue';
import NewsStory from './NewsStory.vue';

const props = defineProps( { id: String } );
const story = computed( () => news.find( ( entry ) => entry.id === props.id ) );
const catalog = ref( null );
const images = computed( () => props.id === 'images' );
const feedUrl = new URL( 'news.xml', document.baseURI ).href;
const currentUrl = () => location.href;
const hasReturnLink = Boolean( history.state?.fromLabel );
</script>

<template>
    <NewsStory v-if="story" :story="story" />
    <div v-else-if="id && !images" class="wrap page">
        <h1>News story not found</h1>
        <a class="arrow" href="#news">Browse all news</a>
    </div>
    <div v-else class="wrap page catalog-page">
        <BackLink v-if="hasReturnLink" path="#news" label="All news" />
        <div class="news-heading">
            <h1>{{ images ? 'News images' : 'News' }}</h1>
            <div class="sources">
                <a href="./news/">Reading view</a>
                <a :href="feedUrl" type="application/rss+xml">RSS feed</a>
                <CopyControl label="Copy feed link" :value="feedUrl" />
            </div>
        </div>
        <SectionTabs
            :items="newsTabs"
            :active="images ? '#news/images' : '#news'"
            :query="catalog?.query"
        />
        <div class="news-list">
            <RecordCatalog
                ref="catalog"
                name="news item"
                printable
                v-bind="images ? imageCatalog : newsCatalog"
                search-label="Search news"
                placeholder="Name, date or caption"
            >
                <template v-if="images" #count="{ items }">{{ imageCount( items ) }}</template>
                <template #action-label>Share or print</template>
                <template #action
                    ><CopyControl label="Copy list link" :value="currentUrl"
                /></template>
                <template v-if="images" #results="{ items, search }">
                    <NewsImages :stories="items" :search="search" />
                </template>
                <template #row="{ item, search }">
                    <NewsRow :item="item" :search="search" tag="h2" />
                </template>
            </RecordCatalog>
        </div>
    </div>
</template>
