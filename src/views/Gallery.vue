<script setup>
import { computed, ref, watch } from 'vue';
import { gallery, gallerySections } from '../../data/gallery.js';
import { filterSummary } from '../../js/catalog.js';
import { matchingGalleryGroups } from '../../js/gallery-filter.js';
import { BackLink } from '../../js/ui.js';
import { useTitleContext } from '../navigation.js';
import CopyControl from '../components/CopyControl.vue';
import FigureGrid from '../components/FigureGrid.vue';
import GalleryRelated from '../components/GalleryRelated.vue';
import ResearchTabs from '../components/ResearchTabs.vue';
import GalleryFigure from './GalleryFigure.vue';

const props = defineProps( { id: { type: String, default: '' } } );
const isFigure = computed( () => props.id.startsWith( 'figure/' ) );
const figure = computed( () => gallery.find( ( item ) => item.id === props.id.slice( 7 ) ) );
const validTopic = computed(
    () => !props.id || gallerySections.some( ( topic ) => topic.id === props.id ),
);
const input = ref( null );
const topicId = ref( props.id );
const query = ref( new URLSearchParams( location.hash.split( '?' )[ 1 ] ).get( 'q' ) || '' );
const selected = computed( () => gallerySections.find( ( topic ) => topic.id === topicId.value ) );
if ( validTopic.value ) {
    useTitleContext( () => filterSummary( query.value, selected.value?.title ) );
}
const groups = computed( () => matchingGalleryGroups( topicId.value, query.value ) );
const count = computed( () =>
    groups.value.reduce( ( total, group ) => total + group.figures.length, 0 ),
);
const otherTopics = computed(
    () => selected.value && !count.value && matchingGalleryGroups( '', query.value ).length > 0,
);

const listHash = computed( () => {
    const path = selected.value ? '#gallery/' + selected.value.id : '#gallery';
    const text = query.value.trim();
    return text ? path + '?' + new URLSearchParams( { q: text } ) : path;
} );
const currentUrl = () => location.href;
watch(
    listHash,
    ( hash ) => {
        if ( validTopic.value && hash !== location.hash )
            history.replaceState( history.state, '', hash );
    },
    { immediate: true },
);

function showAllTopics() {
    topicId.value = '';
    input.value.focus();
}
function clearFilters() {
    query.value = '';
    showAllTopics();
}
</script>

<template>
    <GalleryFigure v-if="isFigure && figure" :figure="figure" />
    <div v-else-if="!validTopic" class="wrap page">
        <h1>{{ isFigure ? 'Figure not found' : 'Topic not found' }}</h1>
        <a class="arrow" href="#gallery">Browse the gallery</a>
    </div>
    <div v-else class="wrap page">
        <BackLink />
        <h1>Research Gallery</h1>
        <ResearchTabs active="#gallery" />
        <div class="filters" role="search" aria-label="Research gallery">
            <input
                ref="input"
                v-model="query"
                type="search"
                placeholder="Search by caption or topic"
                aria-label="Search figures"
            />
            <select v-model="topicId" aria-label="Gallery topic">
                <option value="">All topics</option>
                <option v-for="topic in gallerySections" :key="topic.id" :value="topic.id">
                    {{ topic.label || topic.title }}
                </option>
            </select>
        </div>
        <div class="result-info">
            <span role="status">{{ count }} {{ count === 1 ? 'figure' : 'figures' }}</span>
            <div v-if="listHash !== '#gallery'" class="result-action gallery-actions">
                <button @click="clearFilters">Clear filters</button>
                <CopyControl :key="listHash" label="Copy results link" :value="currentUrl" />
            </div>
        </div>
        <div class="entries">
            <section v-for="{ topic, figures } in groups" :key="topic.id" class="gallery-series">
                <div class="series-intro">
                    <h2>
                        <template v-if="selected">{{ topic.title }}</template>
                        <a v-else :href="'#gallery/' + topic.id">{{ topic.title }}</a>
                    </h2>
                    <p>{{ topic.summary }}</p>
                </div>
                <FigureGrid :figures="figures" />
                <GalleryRelated v-if="selected" :topic="topic" />
            </section>
            <p v-if="!count" class="empty">
                <template v-if="otherTopics">
                    No figures in this topic match your search.
                    <button type="button" class="broaden-search" @click="showAllTopics">
                        Show matches in all topics
                    </button>
                </template>
                <template v-else>No figures match your search. Try another term.</template>
            </p>
        </div>
    </div>
</template>
