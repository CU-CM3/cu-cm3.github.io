<script setup>
import { computed, ref, watch } from 'vue';
import { publicationId } from '../../js/bibliography.js';
import { addPapers, savedIds, temporaryStorage } from '../../js/reading-list.js';

const props = defineProps( { papers: { type: Array, required: true }, hasUnsaved: Boolean } );
const busy = ref( false );
const pending = computed( () =>
    props.papers.filter( ( paper ) => !savedIds.value.has( publicationId( paper ) ) ),
);
const message = ref( '' );
watch( [ () => props.papers, () => pending.value.length ], () => {
    message.value = '';
} );
async function save() {
    if ( busy.value || !pending.value.length ) return;
    const papers = props.papers;
    busy.value = true;
    try {
        const count = await addPapers( pending.value );
        if ( props.papers === papers ) {
            message.value =
                count === 1 ? 'Added 1 publication.' : 'Added ' + count + ' publications.';
        }
    } finally {
        busy.value = false;
    }
}
</script>

<template>
    <div class="add-papers">
        <button
            type="button"
            class="primary"
            :aria-disabled="busy || !pending.length"
            @click="save"
        >
            <template v-if="pending.length">
                Add {{ pending.length }} {{ pending.length === 1 ? 'paper' : 'papers' }} to my
                reading list
            </template>
            <template v-else-if="hasUnsaved">Select a paper to add</template>
            <template v-else>Already in my reading list</template>
        </button>
        <span role="status"
            >{{ message }}
            <template v-if="message && temporaryStorage">
                Changes last until you reload this tab.</template
            >
        </span>
    </div>
</template>
