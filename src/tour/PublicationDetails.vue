<script setup>
import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import { news } from '../../data/news.js';
import { publications } from '../../data/publications.js';
import { publicationId, publicationLink } from '../../js/bibliography.js';
import { savedIds, setPaperSaved, temporaryStorage } from '../../js/reading-list.js';
import SavePublication from '../components/SavePublication.vue';
import { portraitByline } from './people.js';
import { featuredPage } from './publications.js';

const props = defineProps( {
    record: { type: Object, required: true },
    shelves: Boolean,
    savedPath: String,
    live: Boolean,
} );
const emit = defineEmits( [ 'read', 'author', 'story', 'saved' ] );
const paper = computed( () => publications[ props.record.page ] );
// An inline button permits a line break before its punctuation. Keep
// the comma with the name and leave the space available for wrapping.
const authors = computed( () =>
    portraitByline( paper.value ).map( ( part, i, parts ) => {
        if ( part.name && parts[ i + 1 ] === ', ' ) return { ...part, comma: true };
        if ( part === ', ' && parts[ i - 1 ]?.name ) return ' ';
        return part;
    } ),
);
const stories = computed( () => {
    const id = publicationId( paper.value );
    return news.filter( ( item ) => item.papers?.includes( id ) );
} );

// In the saved list, removing a paper turns the page. Give the reader a
// way to restore both the paper and its place in the original list.
const removal = shallowRef();
const undoButton = ref( null );
const removeButton = ref( null );

async function removePaper( event ) {
    const { page, title } = props.record;
    const path = props.savedPath;
    const id = publicationId( paper.value );
    const position = await setPaperSaved( id, false );
    if ( !position || savedIds.value.has( id ) ) return;
    removal.value = { id, page, title, path, position };
    await nextTick();
    if ( !event.detail ) undoButton.value?.focus();
}

async function undoRemoval( event ) {
    const { id, page, path, position } = removal.value;
    await setPaperSaved( id, true, position );
    emit( 'saved', path, page );
    await nextTick();
    if ( !event.detail ) removeButton.value?.focus();
}

watch( savedIds, ( ids ) => {
    if ( removal.value && ids.has( removal.value.id ) ) removal.value = undefined;
} );

let press;

function startSelection( event ) {
    press = undefined;
    if ( event.pointerType !== 'mouse' || event.button !== 0 || event.shiftKey ) return;
    press = event;
    const selection = window.getSelection();
    if ( selection?.containsNode( event.currentTarget, true ) ) selection.removeAllRanges();
}

// WebKit does not start text selection inside a button. If the browser
// made no selection, include the names at both ends of the drag.
function selectNames( event ) {
    const start = press;
    press = undefined;
    const end = event.currentTarget;
    if ( !start?.target.matches( 'button' ) || !end.closest( '.tour-byline' ).contains( start.target ) )
        return;
    if ( Math.hypot( event.clientX - start.clientX, event.clientY - start.clientY ) < 5 ) return;
    const selection = window.getSelection();
    if ( !selection?.isCollapsed ) return;
    const first = start.target;
    const reverse = first.compareDocumentPosition( end ) & Node.DOCUMENT_POSITION_PRECEDING;
    selection.setBaseAndExtent(
        first,
        reverse ? first.childNodes.length : 0,
        end,
        reverse ? 0 : end.childNodes.length,
    );
}

// Releasing a selection inside the same button can also trigger a click.
function showAuthor( event, index ) {
    const selection = window.getSelection();
    if (
        event.detail &&
        !selection?.isCollapsed &&
        selection?.containsNode( event.currentTarget, true )
    )
        return;
    emit( 'author', index );
}
</script>

<template>
    <div class="tour-citation">
        <div role="status" aria-atomic="true">
            <strong>{{ record.title }}</strong>
            <p class="tour-byline" @pointerdown="startSelection">
                <template v-for="( part, index ) in authors" :key="index">
                    <span v-if="part.name"
                        ><button
                            type="button"
                            title="View on the portrait board"
                            :aria-label="'View ' + part.name + ' on the portrait board'"
                            @pointerup="selectNames"
                            @click="showAuthor( $event, part.index )"
                        >
                            {{ part.name }}</button
                        >{{ part.comma ? ',' : '' }}</span
                    >
                    <template v-else>{{ part }}</template>
                </template>
            </p>
            <p>{{ record.source }}</p>
        </div>
        <div class="tour-paper-links">
            <a class="arrow" :href="publicationLink( paper )">Publication details</a>
            <button
                v-if="savedPath"
                ref="removeButton"
                type="button"
                :aria-description="record.title"
                @click="removePaper"
            >
                Remove from list
            </button>
            <SavePublication v-else :paper />
        </div>
        <div role="status" aria-atomic="true">
            <div v-if="removal" class="tour-undo">
                <span>
                    Removed from your reading list
                    <b>{{ removal.title }}</b>
                </span>
                <button
                    ref="undoButton"
                    type="button"
                    :title="removal.title"
                    :aria-description="removal.title"
                    @click="undoRemoval"
                >
                    Undo
                </button>
                <span v-if="temporaryStorage">Changes last until you reload this tab.</span>
            </div>
        </div>
        <button
            v-if="!savedPath && savedIds.size"
            class="tour-saved tour-to-board"
            type="button"
            @click="emit( 'saved' )"
        >
            {{
                savedIds.size === 1
                    ? 'Read saved publication'
                    : 'Browse ' + savedIds.size + ' saved publications'
            }}
            <span aria-hidden="true">→</span>
        </button>
        <p v-if="record.cards">
            Choose a card to see its citation. Select <b>Read at desk</b> to open the book.
        </p>
        <p v-else-if="live && shelves">
            Choose a shelf or a year. Select the gold label to open the book at the desk.
        </p>
        <p v-else-if="live && record.total > 1">
            Select the right page to go forward or the left page to go back.
        </p>
        <button
            v-if="shelves"
            type="button"
            :aria-current="record.page === featuredPage"
            @click="$emit( 'read', featuredPage )"
        >
            Featured book · {{ publications[ featuredPage ].year }}
        </button>
        <div v-if="stories.length" class="tour-references">
            <h4>In the newsroom</h4>
            <button
                v-for="story in stories"
                :key="story.id"
                type="button"
                class="tour-to-board"
                @click="$emit( 'story', story )"
            >
                {{ story.title }} <span aria-hidden="true">→</span>
            </button>
        </div>
    </div>
</template>
