<script setup>
import { boardSize, portraitPage } from './view.js';

const props = defineProps( {
    entry: { type: Object, required: true },
    groups: { type: Array, required: true },
    paper: Object,
} );
const emit = defineEmits( [ 'select', 'back' ] );

function step( delta ) {
    const { group, index } = props.entry;
    const size = group.entries.length;
    emit( 'select', group.start + ( ( index - group.start + delta + size ) % size ) );
}

function navigate( event ) {
    if (
        event.shiftKey ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.target.matches( 'select' )
    )
        return;
    const { group, index } = props.entry;
    if ( event.key === 'Home' || event.key === 'End' ) {
        event.preventDefault();
        const last = group.start + group.entries.length - 1;
        return emit( 'select', event.key === 'Home' ? group.start : last );
    }
    if ( event.key === 'PageDown' || event.key === 'PageUp' ) {
        if ( group.entries.length <= boardSize ) return;
        const page = portraitPage( index, group.start, group.entries.length );
        event.preventDefault();
        return emit( 'select', event.key === 'PageUp' ? page.previous : page.next );
    }
    if ( event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' ) return;
    event.preventDefault();
    step( event.key === 'ArrowRight' ? 1 : -1 );
}
</script>

<template>
    <div
        class="tour-panel tour-directory"
        role="group"
        aria-label="Browse people"
        :aria-description="
            entry.group.entries.length > boardSize
                ? 'On the arrow buttons, use Page Up or Page Down to change the set of portraits.'
                : undefined
        "
    >
        <button
            v-if="paper"
            class="tour-to-paper"
            type="button"
            :title="paper.title"
            :aria-description="paper.title"
            @click="emit( 'back' )"
        >
            <span aria-hidden="true">←</span> Back to publication
        </button>
        <span class="select-wrap">
            <select
                aria-label="Choose a group"
                :title="entry.group.title"
                :value="entry.group.start"
                @change="emit( 'select', Number( $event.target.value ) )"
            >
                <option v-for="group in groups" :key="group.title" :value="group.start">
                    {{ group.label }}
                </option>
            </select>
        </span>
        <div class="tour-person-picker" @keydown="navigate">
            <button
                type="button"
                aria-label="Previous person"
                :disabled="entry.group.entries.length === 1"
                title="Previous person"
                aria-keyshortcuts="ArrowLeft"
                @click="step( -1 )"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
            </button>
            <span class="select-wrap">
                <select
                    aria-label="Choose a person"
                    :title="entry.person.name"
                    :value="entry.index"
                    @change="emit( 'select', Number( $event.target.value ) )"
                >
                    <option
                        v-for="( person, i ) in entry.group.entries"
                        :key="person.name"
                        :value="entry.group.start + i"
                    >
                        {{ person.name }}
                    </option>
                </select>
            </span>
            <button
                type="button"
                aria-label="Next person"
                :disabled="entry.group.entries.length === 1"
                title="Next person"
                aria-keyshortcuts="ArrowRight"
                @click="step( 1 )"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
            </button>
        </div>
    </div>
</template>
