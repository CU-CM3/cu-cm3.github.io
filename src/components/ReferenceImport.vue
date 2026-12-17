<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { matchReferences, readingCatalog } from '../../js/publication-lists.js';
import { createCatalog } from '../../js/catalog.js';
import { looksLikeCsl } from '../../js/references.js';
import { savedIds } from '../../js/reading-list.js';
import { citationType, publicationId } from '../../js/bibliography.js';
import { downloadText } from '../../js/ui.js';
import AddPapers from './AddPapers.vue';

const text = ref( '' );
const input = ref( null );
const picker = ref( null );
const fileText = ref( '' );
const fileMessage = ref( '' );
const review = ref( null );
const results = computed( () => matchReferences( text.value, fileText.value ) );
const filter = ref( '' );
const filterInput = ref( null );
const catalog = computed( () =>
    createCatalog( readingCatalog( results.value.papers.map( publicationId ) ), new URLSearchParams() ),
);
const shown = computed( () =>
    filter.value.trim()
        ? catalog.value.find( filter.value ).map( ( entry ) => entry.item )
        : results.value.papers,
);
const selected = ref( new Set() );
const chosen = computed( () =>
    shown.value.filter( ( paper ) => selected.value.has( publicationId( paper ) ) ),
);
const available = computed( () =>
    shown.value.map( publicationId ).filter( ( id ) => !savedIds.value.has( id ) ),
);
const count = computed( () => available.value.filter( ( id ) => selected.value.has( id ) ).length );

function matchLabel( paper ) {
    const title = paper.title + ' (' + paper.year + ')';
    if ( paper.preprintWithdrawn ) return title + ' · Preprint withdrawn';
    if ( !citationType( paper ) ) return title + ' · Incomplete citation';
    if ( paper.preprintYear && paper.preprintYear !== paper.year )
        return title + ' · Citation for the ' + paper.preprintYear + ' preprint';
    return title;
}

// Select new matches without reversing choices when the reader edits another line.
watch( results, ( { papers }, previous ) => {
    if ( papers.length <= 8 ) filter.value = '';
    const known = new Set( previous.papers.map( publicationId ) );
    selected.value = new Set(
        papers.map( publicationId ).filter( ( id ) => !known.has( id ) || selected.value.has( id ) ),
    );
} );

// A save in another tab can replace the focused checkbox with a Saved label.
watch( savedIds, async () => {
    const active = document.activeElement;
    if ( !review.value?.contains( active ) ) return;
    const index = Array.from( review.value.querySelectorAll( 'li input' ) ).indexOf( active );
    await nextTick();
    if ( active.isConnected || document.activeElement !== document.body ) return;
    const choices = review.value?.querySelectorAll( 'li input' );
    ( choices?.[ index ] || choices?.[ index - 1 ] || choices?.[ 0 ] || input.value )?.focus();
} );

function selectAll( checked ) {
    // Filtering changes which papers the reader can add. Keep choices outside this view.
    for ( const id of available.value ) {
        if ( checked ) selected.value.add( id );
        else selected.value.delete( id );
    }
}

function clearFilter() {
    filter.value = '';
    filterInput.value.focus();
}

function skipChoices() {
    review.value.querySelector( '.add-papers button' ).focus();
}

function downloadUnmatched() {
    const list = results.value.unmatched.join( '\n\n' ) + '\n';
    downloadText( 'cm3-unmatched-references.txt', 'text/plain', list );
}

// A second choice, Clear or a page change can supersede a pending file read.
let revision = 0;
onBeforeUnmount( () => revision++ );

async function openFile() {
    const file = picker.value.files[ 0 ];
    if ( !file ) return;
    const request = ++revision;
    filter.value = '';
    fileText.value = '';
    if ( !/\.(bib|ris|txt|json)$/i.test( file.name ) ) {
        fileMessage.value = 'Choose a .bib, .ris, .txt or .json file.';
        return;
    }
    if ( file.size > 2000000 ) {
        fileMessage.value = 'Choose a file of 2 MB or less.';
        return;
    }
    fileMessage.value = 'Reading the file…';
    try {
        const contents = ( await file.text() ).trim();
        if ( request !== revision ) return;
        if ( !contents ) fileMessage.value = 'The file is empty.';
        else if ( contents.includes( '\0' ) || contents.includes( '\uFFFD' ) )
            fileMessage.value = 'Save the file as UTF-8 text and try again.';
        else if ( /\.json$/i.test( file.name ) && !looksLikeCsl( contents ) )
            fileMessage.value =
                'Choose a CSL JSON file that contains a citation or an array of citations.';
        else {
            fileMessage.value = '';
            fileText.value = contents;
        }
    } catch {
        if ( request === revision )
            fileMessage.value = 'Cannot read this file. Try another file or paste the references.';
    }
}

function resetFile() {
    revision++;
    filter.value = '';
    picker.value.value = '';
    fileText.value = '';
    fileMessage.value = '';
}

function removeFile() {
    resetFile();
    picker.value.focus();
}

function clear() {
    text.value = '';
    resetFile();
    input.value.focus();
}
</script>

<template>
    <details class="reference-import">
        <summary>Paste references or open a file</summary>
        <div>
            <div>
                <label for="references">Find papers in the CM³ bibliography</label>
                <p id="reference-help">
                    Paste one title, DOI, arXiv ID or link per line. You can also paste citations or
                    a reading list from this site. Review the matches before you save them.
                </p>
                <textarea
                    id="references"
                    ref="input"
                    v-model="text"
                    rows="4"
                    spellcheck="false"
                    autocapitalize="none"
                    autocomplete="off"
                    autocorrect="off"
                    aria-describedby="reference-help"
                    placeholder="10.1137/040617364"
                ></textarea>
                <div class="reference-file">
                    <label for="reference-file">Open a reference file</label>
                    <p id="reference-formats">
                        Use BibTeX, RIS, CSL JSON or plain text up to 2 MB. The file and pasted text
                        stay in this tab.
                    </p>
                    <input
                        id="reference-file"
                        ref="picker"
                        type="file"
                        accept=".bib,.ris,.json,.txt"
                        aria-describedby="reference-formats"
                        @change="openFile"
                    />
                    <button v-if="fileText || fileMessage" type="button" @click="removeFile">
                        Remove file
                    </button>
                    <div role="status">{{ fileMessage }}</div>
                </div>
            </div>
            <div v-if="text.trim() || fileText" ref="review" class="reference-review">
                <div>
                    <span role="status">
                        <template v-if="filter.trim()">{{ shown.length }} of </template>
                        {{ results.papers.length }}
                        {{ results.papers.length === 1 ? 'match' : 'matches' }}
                        <template v-if="results.duplicates">
                            · {{ results.duplicates }}
                            {{ results.duplicates === 1 ? 'duplicate' : 'duplicates' }}
                        </template>
                        <template v-if="results.unmatched.length">
                            · {{ results.unmatched.length }} unmatched
                        </template>
                    </span>
                    <button type="button" @click="clear">
                        {{ fileText ? 'Clear preview' : 'Clear text' }}
                    </button>
                </div>
                <p v-if="results.error" role="alert">{{ results.error }}</p>
                <div v-if="results.papers.length > 8" class="reference-filter">
                    <label for="reference-filter">Filter matches</label>
                    <input
                        id="reference-filter"
                        ref="filterInput"
                        v-model="filter"
                        type="search"
                        placeholder="Title, author, year or DOI"
                        autocomplete="off"
                        autocapitalize="none"
                        autocorrect="off"
                        spellcheck="false"
                        @keydown.esc.stop.prevent="clearFilter"
                    />
                    <button v-if="filter" type="button" @click="clearFilter">Clear filter</button>
                </div>
                <p v-if="filter.trim() && !shown.length">No matches. Change or clear the filter.</p>
                <p v-else-if="filter.trim()">You can add only the papers in these results.</p>
                <label v-if="available.length > 1" class="reference-all">
                    <input
                        type="checkbox"
                        :checked="count === available.length"
                        :indeterminate="count > 0 && count < available.length"
                        @change="selectAll( $event.target.checked )"
                    />
                    Select all ({{ count }} of {{ available.length }})
                </label>
                <button
                    v-if="available.length > 8"
                    type="button"
                    class="skip-choices"
                    @click="skipChoices"
                >
                    Skip the list of matches
                </button>
                <ol
                    v-if="shown.length"
                    :tabindex="available.length ? null : 0"
                    aria-label="Matching publications"
                >
                    <li v-for="paper in shown" :key="publicationId( paper )">
                        <span v-if="savedIds.has( publicationId( paper ) )">
                            {{ matchLabel( paper ) }} <strong> · Saved</strong>
                        </span>
                        <label v-else>
                            <input
                                v-model="selected"
                                type="checkbox"
                                :value="publicationId( paper )"
                            />
                            <span>{{ matchLabel( paper ) }}</span>
                        </label>
                    </li>
                </ol>
                <details v-if="results.unmatched.length">
                    <summary>Unmatched references ({{ results.unmatched.length }})</summary>
                    <p>
                        Check the identifiers. If two papers have the same title, add the year after
                        the title. You can only save publications in this bibliography.
                    </p>
                    <button type="button" @click="downloadUnmatched">
                        Download unmatched list (.txt)
                    </button>
                    <p v-if="results.unmatched.length > 8">
                        This preview shows the first 8 entries. The file includes all
                        {{ results.unmatched.length }}.
                    </p>
                    <ul>
                        <li v-for="( value, i ) in results.unmatched.slice( 0, 8 )" :key="i">
                            {{ value.length > 300 ? value.slice( 0, 300 ) + '…' : value }}
                        </li>
                    </ul>
                </details>
                <AddPapers
                    v-if="shown.length"
                    :papers="chosen"
                    :has-unsaved="available.length > 0"
                />
            </div>
        </div>
    </details>
</template>
