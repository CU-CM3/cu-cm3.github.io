<script setup>
import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import { publicationById, publicationId, publicationText } from '../../js/bibliography.js';
import { matchesQuery, normalize } from '../../js/catalog.js';
import BibliographyDownload from '../components/BibliographyDownload.vue';
import PrintControl from '../components/PrintControl.vue';
import PublicationRow from '../components/PublicationRow.vue';
import { savedIds, temporaryStorage, storeReadingList } from '../../js/reading-list.js';
import { BackLink } from '../../js/ui.js';

const [ path, query ] = location.hash.split( '?' );
const params = new URLSearchParams( query );
const search = ref( params.get( 'q' ) || '' );
const input = ref( null );
const undoButton = ref( null );
const results = ref( null );
const lastRemoval = shallowRef( null );
const entries = computed( () =>
    [ ...savedIds.value ].map( ( id ) => {
        const paper = publicationById.get( id );
        return { paper, text: normalize( publicationText( paper ) ) };
    } ),
);
const matches = computed( () => {
    const test = matchesQuery( search.value );
    return entries.value.filter( ( entry ) => test( entry.text ) ).map( ( entry ) => entry.paper );
} );
const resultSummary = computed( () => {
    const count = entries.value.length;
    const total = count + ( count === 1 ? ' saved publication' : ' saved publications' );
    return search.value.trim() ? matches.value.length + ' of ' + total : total;
} );

watch( search, ( value ) => {
    if ( value.trim() ) params.set( 'q', value.trim() );
    else params.delete( 'q' );
    history.replaceState( history.state, '', path + ( params.size ? '?' + params : '' ) );
} );

// Discard an outdated undo action if another tab updates the list.
watch(
    savedIds,
    () => {
        lastRemoval.value = null;
    },
    { flush: 'sync' },
);

function clearSearch() {
    search.value = '';
    input.value.focus();
}
async function focusResult( index ) {
    await nextTick();
    const buttons = results.value?.querySelectorAll( '.remove-paper' );
    ( buttons?.[ index ] || buttons?.[ index - 1 ] || undoButton.value || input.value )?.focus();
}
function remove( paper, index ) {
    const before = [ ...savedIds.value ];
    const id = publicationId( paper );
    storeReadingList( before.filter( ( item ) => item !== id ) );
    lastRemoval.value = { before, id, title: paper.title };
    focusResult( index );
}
function undo() {
    const { before, id } = lastRemoval.value;
    storeReadingList( before );
    focusResult( matches.value.findIndex( ( paper ) => publicationId( paper ) === id ) );
}
</script>

<template>
    <div class="wrap page reading-list">
        <BackLink path="#publications" label="All publications" />
        <h1>Reading list</h1>
        <p class="reading-storage-note">
            {{
                temporaryStorage
                    ? 'Browser storage is unavailable. Changes last until you reload this tab.'
                    : 'This browser stores your list on this device. Papers appear in the order you saved them.'
            }}
        </p>
        <div class="reading-notice" role="status">
            <template v-if="lastRemoval">
                <span class="removed-paper">
                    <strong>Removed</strong>
                    <span>{{ lastRemoval.title }}</span>
                </span>
                <button ref="undoButton" @click="undo">Undo</button>
            </template>
        </div>
        <div ref="results">
            <template v-if="entries.length">
                <div class="filters reading-search" role="search" aria-label="Reading list">
                    <label class="filter-field" for="saved-search">Search saved publications</label>
                    <input
                        id="saved-search"
                        ref="input"
                        v-model="search"
                        type="search"
                        placeholder="Title, author, journal, DOI or arXiv ID"
                    />
                    <button v-if="search" class="clear-filters" @click="clearSearch">
                        Clear search
                    </button>
                </div>
                <p v-if="search.trim()" class="print-only">Results for “{{ search.trim() }}”</p>
                <div class="result-info">
                    <span role="status">{{ resultSummary }}</span>
                    <BibliographyDownload :papers="matches" filename="cm3-reading-list" />
                    <PrintControl v-if="matches.length">Print reading list</PrintControl>
                </div>
                <p v-if="!matches.length">No saved publications match this search.</p>
                <div v-else class="entries">
                    <PublicationRow
                        v-for="( paper, index ) in matches"
                        :key="publicationId( paper )"
                        :paper="paper"
                    >
                        <button
                            class="remove-paper"
                            :aria-label="'Remove ' + paper.title + ' from reading list'"
                            @click="remove( paper, index )"
                        >
                            Remove
                        </button>
                    </PublicationRow>
                </div>
            </template>
            <template v-else>
                <p class="empty">Select Save under a publication to add it here.</p>
                <a class="arrow" href="#publications">Browse publications</a>
            </template>
        </div>
    </div>
</template>
