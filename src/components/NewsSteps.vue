<script setup>
import { computed } from 'vue';
import { news, newsText } from '../../data/news.js';
import { matchesQuery, normalize } from '../../js/catalog.js';
import { searchSequence } from '../../js/search.js';
import CopyControl from './CopyControl.vue';

const props = defineProps( { story: { type: Object, required: true } } );

// A shared story has a permanent URL. Its archive filters belong to this visit only.
const [ path, query ] = ( history.state?.from || '' ).split( '?' );
const filters = new URLSearchParams( query );
const year = filters.get( 'year' );
const matches = matchesQuery( filters.get( 'q' ) || '' );
const results = history.state?.fromSearch
    ? searchSequence( news, ( story ) => '#news/' + story.id, history.state.searchQuery )
    : path === '#news' && query
      ? news.filter(
            ( item ) => ( !year || item.date.startsWith( year ) ) && matches( normalize( newsText( item ) ) ),
        )
      : [];
const stories = computed( () => ( results.includes( props.story ) ? results : news ) );
const index = computed( () => stories.value.indexOf( props.story ) );
const previous = computed( () => stories.value[ index.value - 1 ] );
const next = computed( () => stories.value[ index.value + 1 ] );
const permalink = computed( () => new URL( '#news/' + props.story.id, location.href ).href );
</script>

<template>
    <div class="story-tools">
        <span v-if="stories === news">Story {{ index + 1 }} of {{ stories.length }}</span>
        <span v-else-if="stories.length > 1">Result {{ index + 1 }} of {{ stories.length }}</span>
        <span v-else>1 matching story</span>
        <CopyControl label="Copy story link" :value="permalink" />
    </div>
    <nav v-if="previous || next" class="story-steps" aria-label="News stories">
        <a v-if="previous" :href="'#news/' + previous.id" rel="prev" aria-keyshortcuts="ArrowLeft">
            <span>← Previous story</span>
            {{ previous.title }}
        </a>
        <a v-if="next" :href="'#news/' + next.id" rel="next" aria-keyshortcuts="ArrowRight">
            <span>Next story →</span>
            {{ next.title }}
        </a>
    </nav>
</template>
