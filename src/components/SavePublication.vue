<script setup>
import { computed, ref, watch } from 'vue';
import { publicationId } from '../../js/bibliography.js';
import { savedIds, setPaperSaved, temporaryStorage } from '../../js/reading-list.js';

const props = defineProps( { paper: { type: Object, required: true } } );
const id = computed( () => publicationId( props.paper ) );
const saved = computed( () => savedIds.value.has( id.value ) );
const notice = ref( '' );
const button = ref( null );
const listLink = ref( null );

// Another tab can remove this paper while the link has keyboard focus.
watch( saved, ( value ) => {
    if ( !value && document.activeElement === listLink.value ) button.value.focus();
} );

async function toggleSaved() {
    await setPaperSaved( id.value, !saved.value );
    notice.value = temporaryStorage.value ? 'Changes last until you reload this tab.' : '';
}
</script>

<template>
    <span class="save-control">
        <button
            ref="button"
            class="save-paper"
            :data-save="id"
            :aria-label="'Save ' + paper.title + ' to reading list'"
            :aria-pressed="saved"
            :title="saved ? 'Remove from reading list' : 'Save to reading list'"
            @click="toggleSaved"
        >
            {{ saved ? 'Saved' : 'Save' }}
        </button>
        <a ref="listLink" href="#publications/saved">Reading list</a>
        <span class="save-status" role="status">{{ notice }}</span>
    </span>
</template>
