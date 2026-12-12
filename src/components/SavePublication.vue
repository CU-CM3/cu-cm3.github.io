<script setup>
import { computed, ref } from 'vue';
import { publicationId } from '../../js/bibliography.js';
import { savedIds, storeReadingList, temporaryStorage } from '../../js/reading-list.js';

const props = defineProps( { paper: { type: Object, required: true } } );
const id = computed( () => publicationId( props.paper ) );
const saved = computed( () => savedIds.value.has( id.value ) );
const notice = ref( '' );

function toggleSaved() {
    const ids = new Set( savedIds.value );
    if ( saved.value ) ids.delete( id.value );
    else ids.add( id.value );
    storeReadingList( ids );
    notice.value = temporaryStorage.value ? 'Changes last until you reload this tab.' : '';
}
</script>

<template>
    <span class="save-control">
        <button
            class="save-paper"
            :data-save="id"
            :aria-label="'Save ' + paper.title + ' to reading list'"
            :aria-pressed="saved"
            :title="saved ? 'Remove from reading list' : 'Save to reading list'"
            @click="toggleSaved"
        >
            {{ saved ? 'Saved' : 'Save' }}
        </button>
        <a href="#publications/saved">Reading list</a>
        <span class="save-status" role="status">{{ notice }}</span>
    </span>
</template>
