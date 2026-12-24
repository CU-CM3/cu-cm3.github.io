<script setup>
import { computed } from 'vue';
import { publications } from '../../data/publications.js';
import { fullBibliography, yearPages } from './publications.js';
import PagePicker from './PagePicker.vue';

const props = defineProps( {
    record: { type: Object, required: true },
    shelves: Boolean,
    still: Boolean,
    zoomed: Boolean,
    collection: Object,
} );
const emit = defineEmits( [ 'read', 'open', 'back', 'all', 'cards' ] );
const list = computed( () => props.collection ?? fullBibliography );
const pages = computed( () =>
    props.record.cards ? yearPages.get( props.record.year ) : list.value.indices,
);
const labels = computed( () =>
    pages.value.map( ( index ) => {
        const { title, year } = publications[ index ];
        return title + ' · ' + year;
    } ),
);

function changeYear( event ) {
    emit( 'read', list.value.years[ event.target.selectedIndex ].page );
}
</script>

<template>
    <div
        class="tour-book"
        :class="{ 'tour-panel': !zoomed, 'tour-shelf-controls': shelves }"
        role="group"
        aria-label="Browse publications"
    >
        <div v-if="collection && !zoomed" class="tour-author">
            <button
                v-if="collection.author !== undefined"
                type="button"
                :aria-label="'Back to ' + collection.name + ' on the portrait board'"
                @click="emit( 'back' )"
            >
                <span aria-hidden="true">←</span> {{ collection.name }}
            </button>
            <span v-else :title="collection.label">
                <span>{{ collection.label || collection.name }}</span>
            </span>
            <button
                type="button"
                aria-label="All publications"
                title="All publications"
                @click="emit( 'all' )"
            >
                <span>All <span class="tour-book-label">publications</span></span>
            </button>
        </div>
        <label v-if="!zoomed && list.years.length > 1">
            <span class="tour-book-label">Year</span>
            <span class="select-wrap">
                <select aria-label="Year" :value="record.year" @change="changeYear">
                    <option v-for="{ year } in list.years" :key="year" :value="year">
                        {{ year }}
                    </option>
                </select>
            </span>
        </label>
        <template v-if="shelves">
            <button type="button" class="tour-rack-toggle" @click="emit( 'cards' )">
                {{ record.cards ? 'Shelves' : 'Index cards' }}
            </button>
            <button type="button" class="tour-open-book" @click="emit( 'open' )">
                Read at desk <span aria-hidden="true">→</span>
            </button>
            <PagePicker
                v-if="record.cards && pages.length > 1"
                class="tour-pages-turn"
                unit="card"
                :labels
                :index="record.cards.index"
                @select="emit( 'read', pages[ $event ] )"
            />
        </template>
        <PagePicker
            v-else-if="record.total > 1"
            class="tour-pages-turn"
            unit="publication"
            :labels
            :index="record.folio - 1"
            @select="emit( 'read', list.indices[ $event ] )"
        />
    </div>
    <div
        v-if="still && record.cards"
        class="tour-index-list"
        role="group"
        :aria-label="'Index cards for ' + record.year"
    >
        <button
            v-for="card in record.cards.items"
            :key="card.page"
            type="button"
            :aria-pressed="card.selected"
            @click="emit( 'read', card.page )"
        >
            <b>{{ card.number }}</b
            >{{ card.title }}
        </button>
    </div>
</template>

<style>
.tour-panel.tour-shelf-controls {
    container: book / inline-size;
    width: 27rem;
}
.tour-shelf-controls .tour-rack-toggle,
.tour-shelf-controls .tour-open-book {
    flex: 1 0 5.5em;
    border-inline-start: 1px solid var(--line);
    padding-inline: 0.25rem;
}
.tour-shelf-controls .tour-open-book {
    flex: 1.2 0 7.7em;
}
.tour-shelf-controls .tour-pages-turn {
    flex-basis: 100%;
    border-inline-start: 0;
    border-top: 1px solid var(--line);
}
@container book (max-width: 19rem) {
    .tour-shelf-controls .tour-open-book span {
        display: none;
    }
    .tour-shelf-controls .tour-open-book {
        flex-basis: 6.5em;
    }
}
.tour-index-list {
    margin-block: 0.75rem;
    font-size: 0.92rem;
}
.tour-index-list button {
    display: grid;
    grid-template-columns: 1.5rem 1fr;
    align-items: baseline;
    width: 100%;
    text-align: left;
    padding: 0.5rem;
    border-block-end: 1px solid var(--line);
    color: var(--blue);
}
.tour-index-list button:hover,
.tour-index-list button[aria-pressed='true'] {
    background: var(--tint);
}
.tour-index-list button[aria-pressed='true'] {
    box-shadow: inset 3px 0 #d58a1d;
    color: var(--ink);
    font-weight: 600;
}
</style>
