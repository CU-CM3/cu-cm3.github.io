<script setup>
import { computed } from 'vue';
import { recordsFromList } from '../../js/publication-lists.js';
import { savedIds } from '../../js/reading-list.js';
import { searchSequence } from '../../js/search.js';
import { useTitleContext } from '../navigation.js';

const props = defineProps( {
    record: { type: Object, required: true },
    type: { type: String, required: true },
    link: { type: Function, required: true },
    collection: String,
    items: Array,
} );
const { from, fromSearch, searchQuery } = history.state || {};
if ( props.record.year ) useTitleContext( () => props.record.year );
// A search dialog can sit on top of an unrelated catalog.
const source = fromSearch ? props.collection : from || props.collection;
const records = computed( () => {
    const ids = source?.startsWith( '#publications/saved' ) ? savedIds.value : [];
    const list = props.items || recordsFromList( source, ids );
    return fromSearch ? searchSequence( list, props.link, searchQuery ) : list;
} );
const index = computed( () => records.value.indexOf( props.record ) );
const previous = computed( () => records.value[ index.value - 1 ] );
const next = computed( () => records.value[ index.value + 1 ] );
</script>

<template>
    <div v-if="index >= 0 && records.length > 1" class="record-navigation">
        <slot />
        <nav class="record-steps" :aria-label="'Browse ' + type + 's'">
            <a
                v-if="previous"
                :href="link( previous )"
                rel="prev"
                :title="previous.title || previous.name"
                :aria-label="'Previous ' + type + ', ' + ( previous.title || previous.name )"
                aria-keyshortcuts="ArrowLeft"
                >← Previous</a
            >
            <span>{{ index + 1 }} of {{ records.length }}</span>
            <a
                v-if="next"
                :href="link( next )"
                rel="next"
                :title="next.title || next.name"
                :aria-label="'Next ' + type + ', ' + ( next.title || next.name )"
                aria-keyshortcuts="ArrowRight"
                >Next →</a
            >
        </nav>
    </div>
    <slot v-else />
</template>
