<script setup>
import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import { resolveReference } from '../../js/references.js';
import { publicationId, readingListText } from '../../js/bibliography.js';
import { createCatalog, filterSummary } from '../../js/catalog.js';
import {
    areaListLink,
    readingAreas,
    readingCatalog,
    sharedList,
    sharedListLink,
} from '../../js/publication-lists.js';
import AddPapers from '../components/AddPapers.vue';
import AreaRow from '../components/AreaRow.vue';
import BibliographyDownload from '../components/BibliographyDownload.vue';
import CopyControl from '../components/CopyControl.vue';
import PrintControl from '../components/PrintControl.vue';
import PublicationRow from '../components/PublicationRow.vue';
import ReferenceImport from '../components/ReferenceImport.vue';
import { movePaper, savedIds, temporaryStorage, setPaperSaved } from '../../js/reading-list.js';
import { BackLink } from '../../js/ui.js';
import { useFilterAddress, useTitleContext } from '../navigation.js';

const props = defineProps( { shared: Boolean } );
const [ path, query ] = location.hash.split( '?' );
const params = new URLSearchParams( query );
const sharedRecords = props.shared && sharedList( params );
const area = sharedRecords?.area;
const ids = computed( () => ( props.shared ? sharedRecords.ids : savedIds.value ) );
const search = ref( params.get( 'q' ) || '' );
const toolsOpen = ref( Boolean( search.value || history.state?.filtersOpen ) );
const input = ref( null );
const undoButton = ref( null );
const browse = ref( null );
const results = ref( null );
const lastRemoval = shallowRef( null );
const moved = ref( '' );
const catalog = computed( () => createCatalog( readingCatalog( ids.value ), params ) );
const matches = computed( () => catalog.value.find( search.value ).map( ( entry ) => entry.item ) );
const reference = computed( () => resolveReference( search.value ) );
const listText = computed( () => readingListText( matches.value, location.href ) );
const shareUrl = computed( () => new URL( sharedListLink( matches.value ), location.href ).href );
const allPublications = computed(
    () => '#publications?' + new URLSearchParams( { q: search.value.trim() } ),
);
const resultSummary = computed( () => {
    const count = ids.value.size;
    const total =
        count +
        ( area ? ' selected' : props.shared ? ' shared' : ' saved' ) +
        ( count === 1 ? ' publication' : ' publications' );
    return search.value.trim() ? matches.value.length + ' of ' + total : total;
} );

useTitleContext( () =>
    filterSummary( reference.value?.title || search.value, area && 'Reading list' ),
);
const setAddress = useFilterAddress();
watch( search, ( value ) => {
    moved.value = '';
    if ( value.trim() ) params.set( 'q', value.trim() );
    else params.delete( 'q' );
    setAddress( path + ( params.size ? '?' + params : '' ) );
} );

// Another tab can remove the focused row, search field or Undo button.
watch( ids, async ( current ) => {
    moved.value = '';
    if ( lastRemoval.value && current.has( lastRemoval.value.id ) ) lastRemoval.value = null;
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

async function move( paper, direction ) {
    const index = matches.value.indexOf( paper );
    if ( !matches.value[ index + direction ] ) return;
    await movePaper( publicationId( paper ), direction );
    await nextTick();
    const position = matches.value.indexOf( paper );
    if ( position < 0 ) return;
    moved.value = 'Moved to position ' + ( position + 1 ) + ' of ' + matches.value.length + '.';
    const row = results.value?.querySelectorAll( '.publication' )[ position ];
    row?.querySelector( direction < 0 ? '.move-up' : '.move-down' )?.focus( { preventScroll: true } );
    row?.scrollIntoView( { block: 'nearest' } );
}
</script>

<template>
    <div
        class="wrap page reading-list"
        :data-back-label="
            shared ? ( area ? 'Back to selected publications' : 'Back to shared list' ) : null
        "
    >
        <BackLink
            :path="area ? '#research/' + area.id : '#publications'"
            :label="area ? 'Research area' : 'All publications'"
        />
        <template v-if="shared">
            <span v-if="area" class="metadata">Selected publications</span>
            <div class="publication-header">
                <h1>{{ area ? area.title : 'Shared reading list' }}</h1>
                <a class="reading-link" href="#publications/saved"
                    >My reading list ({{ savedIds.size }})</a
                >
            </div>
            <p v-if="ids.size" class="reading-storage-note">
                <template v-if="area">{{ area.description }}</template>
                <template v-else>
                    This link opens a copy of the reading list. Add papers to the end of your list,
                    or save them one at a time.
                </template>
            </p>
            <p v-if="sharedRecords.missing.length" role="status">
                The bibliography has no record for {{ sharedRecords.missing.length }}
                {{ sharedRecords.missing.length === 1 ? 'entry' : 'entries' }} in this link.
            </p>
        </template>
        <template v-else>
            <h1>Reading list</h1>
            <p class="reading-storage-note">
                {{
                    temporaryStorage
                        ? 'Browser storage is unavailable. Changes last until you reload this tab.'
                        : 'This list stays in your browser.'
                }}
                <template v-if="ids.size">
                    Shared links include only the papers that match your search.</template
                >
            </p>
            <ReferenceImport />
        </template>
        <div class="reading-notice" role="status">
            <template v-if="lastRemoval">
                <span class="removed-paper">
                    <strong>Removed</strong>
                    <span>{{ lastRemoval.title }}</span>
                </span>
                <button ref="undoButton" @click="undo">Undo</button>
            </template>
        </div>
        <div ref="results" :class="{ 'reading-layout': ids.size }">
            <template v-if="ids.size">
                <div class="reading-tools">
                    <AddPapers v-if="shared && matches.length" :papers="matches" />
                    <button
                        type="button"
                        class="filter-toggle"
                        aria-controls="reading-options"
                        :aria-expanded="toolsOpen"
                        @click="toolsOpen = !toolsOpen"
                    >
                        {{ matches.length ? 'Search, share or print' : 'Search this list' }}
                    </button>
                    <div id="reading-options" @focusin="toolsOpen = true">
                        <div class="filters reading-search" role="search" aria-label="Reading list">
                            <label class="filter-field" for="saved-search">{{
                                shared ? 'Search this list' : 'Search saved publications'
                            }}</label>
                            <input
                                id="saved-search"
                                ref="input"
                                v-model="search"
                                type="search"
                                placeholder="Title, author, DOI or citation"
                            />
                            <button v-if="search" class="clear-filters" @click="clearSearch">
                                Clear search
                            </button>
                        </div>
                        <div v-if="matches.length" class="reading-actions">
                            <CopyControl
                                class="copy-list-link"
                                :label="
                                    matches.length === 1
                                        ? 'Copy link to 1 paper'
                                        : 'Copy link to ' + matches.length + ' papers'
                                "
                                :value="shareUrl"
                            />
                            <CopyControl label="Copy as text" :value="listText" />
                            <PrintControl>{{
                                search.trim() ? 'Print results' : 'Print list'
                            }}</PrintControl>
                            <p v-if="shareUrl.length > 2000">
                                Some apps shorten long links. Use <strong>Copy as text</strong> to
                                share the full list.
                            </p>
                        </div>
                    </div>
                </div>
                <div class="reading-results">
                    <p v-if="search.trim()" class="print-only reading-query">
                        Results for “{{ reference?.title || search.trim() }}”
                    </p>
                    <div class="result-info">
                        <span role="status">{{ resultSummary }}</span>
                        <BibliographyDownload
                            v-if="matches.length"
                            :papers="matches"
                            filename="cm3-reading-list"
                        />
                    </div>
                    <span class="move-result" role="status">{{ moved }}</span>
                    <div v-if="!matches.length">
                        <p>No publications in this list match your search.</p>
                        <a class="arrow" :href="allPublications">Search all publications</a>
                    </div>
                    <div v-else class="entries">
                        <PublicationRow
                            v-for="( paper, index ) in matches"
                            :key="publicationId( paper )"
                            :paper="paper"
                            :query="reference ? '' : search"
                        >
                            <template v-if="!shared" #default>
                                <span
                                    v-if="!search.trim() && matches.length > 1"
                                    class="paper-position"
                                >
                                    <button
                                        type="button"
                                        class="move-up"
                                        :aria-disabled="index === 0"
                                        :aria-label="'Move up, ' + paper.title"
                                        title="Move up"
                                        @click="move( paper, -1 )"
                                    >
                                        ↑
                                    </button>
                                    <button
                                        type="button"
                                        class="move-down"
                                        :aria-disabled="index === matches.length - 1"
                                        :aria-label="'Move down, ' + paper.title"
                                        title="Move down"
                                        @click="move( paper, 1 )"
                                    >
                                        ↓
                                    </button>
                                </span>
                                <button
                                    type="button"
                                    class="remove-paper"
                                    :aria-label="'Remove ' + paper.title + ' from reading list'"
                                    @click="remove( paper, index )"
                                >
                                    Remove
                                </button>
                            </template>
                        </PublicationRow>
                    </div>
                </div>
            </template>
            <template v-else>
                <p class="empty" role="status">
                    <template v-if="shared">This link has no available publications.</template>
                    <template v-else
                        >Your reading list is empty. Select Save under a publication to add it
                        here.</template
                    >
                </p>
                <a ref="browse" class="arrow" href="#publications">Browse publications</a>
            </template>
        </div>
        <section v-if="!shared" class="block reading-suggestions">
            <h2>Reading lists by research area</h2>
            <div class="area-list">
                <AreaRow
                    v-for="item in readingAreas"
                    :key="item.id"
                    :area="item"
                    :href="areaListLink( item )"
                />
            </div>
        </section>
    </div>
</template>
