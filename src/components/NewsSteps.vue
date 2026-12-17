<script setup>
import { computed } from 'vue';
import { news } from '../../data/news.js';
import { newsLink, newsPage, storiesFromList } from '../../js/news-archive.js';
import { searchSequence } from '../../js/search.js';
import CopyControl from './CopyControl.vue';
import PrintControl from './PrintControl.vue';

const props = defineProps( { story: { type: Object, required: true } } );

// A shared story has a permanent URL. Its archive filters belong to this visit only.
const results = history.state?.fromSearch
    ? searchSequence( news, newsLink, history.state.searchQuery )
    : storiesFromList( history.state?.from || '' );
const stories = computed( () => ( results.includes( props.story ) ? results : news ) );
const index = computed( () => stories.value.indexOf( props.story ) );
const previous = computed( () => stories.value[ index.value - 1 ] );
const next = computed( () => stories.value[ index.value + 1 ] );
const permalink = computed( () => new URL( newsPage( props.story ), document.baseURI ).href );
</script>

<template>
    <div class="story-tools">
        <span v-if="stories === news">Story {{ index + 1 }} of {{ stories.length }}</span>
        <span v-else-if="stories.length > 1">Result {{ index + 1 }} of {{ stories.length }}</span>
        <span v-else>1 matching story</span>
        <div class="story-actions">
            <a :href="permalink">Reading view</a>
            <CopyControl label="Copy story link" :value="permalink" />
            <PrintControl>Print story</PrintControl>
        </div>
    </div>
    <nav v-if="previous || next" class="story-steps" aria-label="News stories">
        <a v-if="previous" :href="newsLink( previous )" rel="prev" aria-keyshortcuts="ArrowLeft">
            <span>← Previous story</span>
            {{ previous.title }}
        </a>
        <a v-if="next" :href="newsLink( next )" rel="next" aria-keyshortcuts="ArrowRight">
            <span>Next story →</span>
            {{ next.title }}
        </a>
    </nav>
</template>
