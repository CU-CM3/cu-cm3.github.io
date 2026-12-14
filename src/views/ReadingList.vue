<script setup>
import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import { publicationId, readingListText } from '../../js/bibliography.js';
import { createCatalog, filterSummary } from '../../js/catalog.js';
import { readingCatalog } from '../../js/publication-lists.js';
import BibliographyDownload from '../components/BibliographyDownload.vue';
import CopyControl from '../components/CopyControl.vue';
import PrintControl from '../components/PrintControl.vue';
import PublicationRow from '../components/PublicationRow.vue';
import { savedIds, temporaryStorage, setPaperSaved } from '../../js/reading-list.js';
import { BackLink } from '../../js/ui.js';
import { useTitleContext } from '../navigation.js';

const [ path, query ] = location.hash.split( '?' );
const params = new URLSearchParams( query );
const search = ref( params.get( 'q' ) || '' );
const input = ref( null );
const undoButton = ref( null );
const browse = ref( null );
const results = ref( null );
const lastRemoval = shallowRef( null );
const catalog = computed( () => createCatalog( readingCatalog( savedIds.value ), params ) );
const matches = computed( () => catalog.value.find( search.value ).map( ( entry ) => entry.item ) );
const listText = computed( () => readingListText( matches.value, location.href ) );
const allPublications = computed(
    () => '#publications?' + new URLSearchParams( { q: search.value.trim() } ),
);
const resultSummary = computed( () => {
    const count = savedIds.value.size;
    const total = count + ( count === 1 ? ' saved publication' : ' saved publications' );
    return search.value.trim() ? matches.value.length + ' of ' + total : total;
} );

useTitleContext( () => filterSummary( search.value ) );
watch( search, ( value ) => {
    if ( value.trim() ) params.set( 'q', value.trim() );
    else params.delete( 'q' );
    history.replaceState( history.state, '', path + ( params.size ? '?' + params : '' ) );
} );

// Another tab can remove the focused row, search field or Undo button.
watch( savedIds, async ( ids ) => {
    if ( lastRemoval.value && ids.has( lastRemoval.value.id ) ) lastRemoval.value = null;
    const active = document.activeElement;
    if ( !results.value?.contains( active ) && active !== undoButton.value ) return;
    const rows = Array.from( results.value.querySelectorAll( '.publication' ) );
    const index = rows.indexOf( active.closest( '.publication' ) );
    await nextTick();
    if ( !active.isConnected && document.activeElement === document.body ) focusResult( index );
} );

function clearSearch() {
    search.value = '';
    input.value.focus();
}
async function focusResult( index ) {
    await nextTick();
    const buttons = results.value?.querySelectorAll( '.remove-paper' );
    (
        buttons?.[ index ] ||
        buttons?.[ index - 1 ] ||
        undoButton.value ||
        input.value ||
        browse.value
    )?.focus();
}
async function remove( paper, index ) {
    const id = publicationId( paper );
    const position = await setPaperSaved( id, false );
    if ( position ) lastRemoval.value = { position, id, title: paper.title };
    focusResult( index );
}
async function undo() {
    const { position, id } = lastRemoval.value;
    await setPaperSaved( id, true, position );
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
            <template v-if="savedIds.size">
                <div class="filters reading-search" role="search" aria-label="Reading list">
                    <label class="filter-field" for="saved-search">Search saved publications</label>
                    <input
                        id="saved-search"
                        ref="input"
                        v-model="search"
                        type="search"
                        placeholder="Title, author, DOI or arXiv ID"
                    />
                    <button v-if="search" class="clear-filters" @click="clearSearch">
                        Clear search
                    </button>
                </div>
                <p v-if="search.trim()" class="print-only">Results for “{{ search.trim() }}”</p>
                <div class="result-info">
                    <span role="status">{{ resultSummary }}</span>
                    <template v-if="matches.length">
                        <BibliographyDownload :papers="matches" filename="cm3-reading-list" />
                        <div class="reading-actions">
                            <CopyControl
                                :label="search.trim() ? 'Copy results' : 'Copy list'"
                                :value="listText"
                            />
                            <PrintControl>{{
                                search.trim() ? 'Print results' : 'Print reading list'
                            }}</PrintControl>
                        </div>
                    </template>
                </div>
                <div v-if="!matches.length">
                    <p>No saved publications match this search.</p>
                    <a class="arrow" :href="allPublications">Search all publications</a>
                </div>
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
                <p class="empty" role="status">
                    Your reading list is empty. Select Save under a publication to add it here.
                </p>
                <a ref="browse" class="arrow" href="#publications">Browse publications</a>
            </template>
        </div>
    </div>
</template>
