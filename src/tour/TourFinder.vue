<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { SearchText } from '../../js/ui.js';
import { inSection } from '../../js/search.js';
import SiteImage from '../components/SiteImage.vue';
import GuidedTours from './GuidedTours.vue';
import {
    exhibitGuide,
    recentExhibits,
    recentMatches,
    tourMatches,
    tourPreview,
    tourStop,
} from './find.js';
import { rooms } from './rooms.js';
import { exhibitsAt, front, markers, opposite, points } from './view.js';

const props = defineProps( { current: Number, guided: Object } );
const emit = defineEmits( [ 'visit', 'step', 'end' ] );
const shown = defineModel( { type: Boolean } );
const choosing = ref( false );
const recent = defineModel( 'recent', { type: Array, required: true } );
const dialog = ref( null );
const input = ref( null );
const list = ref( null );
const query = ref( '' );
const scope = ref( '' );
const roomIndex = ref( 0 );
const room = computed( () => rooms[ roomIndex.value ] );
const text = computed( () => query.value.trim() );
const browsing = computed( () => !text.value && !scope.value );
const matches = computed( () => tourMatches( text.value ) );
const historyRows = computed( () => recentExhibits( recent.value ) );
const previous = computed( () => recentMatches( historyRows.value, text.value ) );
const sections = [
    [ '', 'All sections' ],
    [ 'exhibits', 'Exhibits' ],
    [ 'guides', 'Guided tours' ],
    [ 'people', 'People' ],
    [ 'publications', 'Publications' ],
    [ 'gallery', 'Gallery' ],
    [ 'news', 'News' ],
    [ 'seminars', 'Seminars' ],
];
const rows = computed( () => {
    if ( browsing.value ) return exhibitGuide( room.value );
    if ( scope.value === 'recent' ) return previous.value;
    return inSection( matches.value, scope.value );
} );
const batch = 15;
const limit = ref( batch );
const visible = computed( () =>
    rows.value.slice( 0, limit.value ).map( ( row ) => tourPreview( row, text.value ) ),
);
const remaining = computed( () => rows.value.length - limit.value );
const touch = matchMedia( '(any-pointer: coarse)' );
let scrollTop = 0;

// Use the same projection as the numbered points in the room. Two exhibits
// face the far side, so the preview turns over when their buttons get focus.
const highlighted = ref( null );
const pin = computed( () => {
    const index = highlighted.value;
    if ( index === null ) return;
    const { id } = room.value;
    const view = index < 3 ? front : opposite;
    const size = { width: 663, visibleHeight: 598, id };
    const pins = markers( points( id, view.yaw ), view, size );
    const [ x, y ] = pins[ exhibitsAt( view.yaw ).indexOf( index ) ];
    return {
        side: view === front ? 'room' : 'back',
        style: { left: ( 100 * x ) / size.width + '%', top: ( 100 * y ) / size.visibleHeight + '%' },
    };
} );
watch( [ shown, browsing, roomIndex ], () => ( highlighted.value = null ) );
watch( [ shown, browsing ], ( [ open, browse ] ) => {
    if ( open && browse ) roomIndex.value = Math.max( 0, props.current );
} );

async function focusInput() {
    if ( choosing.value ) {
        choosing.value = false;
        await nextTick();
        if ( !input.value ) return;
        list.value.scrollTop = scrollTop;
    }
    input.value.focus();
    input.value.select();
}

async function openGuides() {
    if ( list.value ) scrollTop = list.value.scrollTop;
    choosing.value = true;
    shown.value = true;
    await nextTick();
    dialog.value?.querySelector( 'h2' ).focus();
}

function visitStep( guide, index ) {
    close();
    emit( 'step', guide, index );
}

function endGuide() {
    close();
    emit( 'end' );
}
defineExpose( { focusInput, openGuides } );

// Keep the last search and scroll position while the visitor inspects a match.
// A fresh directory starts in the room they are looking at.
watch(
    shown,
    ( open, _, onCleanup ) => {
        if ( !open ) return;
        const modal = dialog.value;
        const viewport = window.visualViewport;
        function fitViewport() {
            const fit = touch.matches && viewport?.scale === 1 && viewport.height > 0;
            modal.style.setProperty( '--visible-height', fit ? viewport.height + 'px' : '100dvh' );
            modal.style.setProperty( '--visible-top', fit ? viewport.offsetTop + 'px' : '0px' );
        }
        fitViewport();
        modal.showModal();
        // Vue restores the input value when mounting the field again.
        if ( !touch.matches ) nextTick( () => modal.open && !choosing.value && focusInput() );
        if ( list.value )
            list.value.scrollTop = browsing.value || scope.value === 'recent' ? 0 : scrollTop;
        viewport?.addEventListener( 'resize', fitViewport );
        viewport?.addEventListener( 'scroll', fitViewport );
        onCleanup( () => {
            viewport?.removeEventListener( 'resize', fitViewport );
            viewport?.removeEventListener( 'scroll', fitViewport );
            modal.close();
        } );
    },
    { flush: 'post' },
);

function close() {
    if ( list.value ) scrollTop = list.value.scrollTop;
    dialog.value.close();
    shown.value = false;
    choosing.value = false;
}

function visit( row ) {
    close();
    emit( 'visit', tourStop( row, text.value ) );
}

watch( [ text, scope ], ( [ value ], [ previous ] ) => {
    // A valid tour link should still open after a search in another section.
    if ( value !== previous && scope.value && scope.value !== 'exhibits' && matches.value[ 0 ]?.shared )
        scope.value = '';
    limit.value = batch;
    if ( list.value ) list.value.scrollTop = 0;
} );

async function clear( all = false ) {
    if ( all ) scope.value = '';
    query.value = '';
    // Returning to the room picker on a phone should leave the list
    // visible, with no on-screen keyboard covering the exhibits.
    if ( all && touch.matches ) {
        await nextTick();
        dialog.value?.querySelector( 'h2' ).focus();
        return;
    }
    input.value.focus();
}

function allSections() {
    scope.value = '';
    focusInput();
}

async function showRecent() {
    scope.value = 'recent';
    await nextTick();
    list.value?.querySelector( '.finder-result' )?.focus( { preventScroll: true } );
}

function clearRecent() {
    recent.value = [];
    clear( true );
}

async function showMore() {
    const start = limit.value;
    limit.value += batch;
    await nextTick();
    list.value.querySelectorAll( '.finder-result' )[ start ]?.focus();
}

function navigate( event ) {
    if ( event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey )
        return;
    const active = event.target;
    if ( event.key === 'Escape' ) {
        event.preventDefault();
        close();
    } else if ( choosing.value ) return;
    else if ( active === input.value && event.key === 'Enter' && !browsing.value ) {
        event.preventDefault();
        if ( rows.value.length ) visit( rows.value[ 0 ] );
    } else if ( event.key === 'ArrowDown' || event.key === 'ArrowUp' ) {
        const buttons = [ ...list.value.querySelectorAll( '.finder-result, .search-more' ) ];
        const at = buttons.indexOf( active );
        if ( !buttons.length || ( at < 0 && active !== input.value ) ) return;
        event.preventDefault();
        const down = event.key === 'ArrowDown';
        const next = at < 0 ? ( down ? buttons[ 0 ] : buttons.at( -1 ) ) : buttons[ at + ( down ? 1 : -1 ) ];
        ( next || input.value ).focus();
    }
}
</script>

<template>
    <dialog
        v-if="shown"
        ref="dialog"
        class="tour-finder"
        aria-labelledby="tour-find-title"
        @keydown="navigate"
        @cancel.prevent="close"
        @click.self="close"
    >
        <GuidedTours
            v-if="choosing"
            :guided
            @visit="visitStep"
            @search="focusInput"
            @close="close"
            @end="endGuide"
        />
        <div v-else class="finder-top">
            <h2 id="tour-find-title" tabindex="-1" :autofocus="touch.matches">Find in tour</h2>
            <div class="finder-fields">
                <div class="finder-query">
                    <input
                        ref="input"
                        v-model="query"
                        type="search"
                        aria-label="Search the tour"
                        :placeholder="
                            scope === 'recent' ? 'Filter recent' : 'Name, topic, date or DOI'
                        "
                        :autofocus="!touch.matches"
                        autocomplete="off"
                        enterkeyhint="search"
                    />
                    <button v-if="query" type="button" aria-label="Clear search" @click="clear()">
                        <svg viewBox="0 0 20 20" aria-hidden="true">
                            <path d="m5 5 10 10M5 15 15 5" />
                        </svg>
                    </button>
                </div>
                <div class="select-wrap">
                    <select v-model="scope" aria-label="Search within">
                        <option v-for="[ value, label ] in sections" :key="value" :value>
                            {{ label
                            }}{{
                                text && value !== scope
                                    ? ' (' + inSection( matches, value ).length + ')'
                                    : ''
                            }}
                        </option>
                        <option v-if="recent.length" value="recent">
                            Recent{{
                                text && scope !== 'recent' ? ' (' + previous.length + ')' : ''
                            }}
                        </option>
                    </select>
                </div>
            </div>
            <button type="button" class="close" aria-label="Close tour search" @click="close">
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12M4 16 16 4" /></svg>
            </button>
        </div>
        <div v-if="!choosing" ref="list" class="finder-list" :class="{ browsing }">
            <div
                v-if="browsing"
                class="finder-rooms"
                role="group"
                aria-label="Browse exhibits by location"
            >
                <button
                    v-for="( entry, i ) in rooms"
                    :key="entry.id"
                    type="button"
                    :aria-pressed="roomIndex === i"
                    @click="roomIndex = i"
                >
                    <img :src="entry.stills.room" alt="" @error="$event.target.hidden = true" />
                    {{ entry.name }}
                </button>
            </div>
            <div class="finder-items">
                <div v-if="browsing" class="finder-preview">
                    <div>
                        <div class="select-wrap">
                            <select v-model="roomIndex" aria-label="Browse exhibits by location">
                                <option v-for="( entry, i ) in rooms" :key="entry.id" :value="i">
                                    {{ entry.name }}
                                </option>
                            </select>
                        </div>
                        <h3>{{ room.location }}</h3>
                        <button class="finder-recent" type="button" @click="openGuides">
                            <svg viewBox="0 0 20 20" aria-hidden="true">
                                <circle cx="10" cy="10" r="8" />
                                <path d="m6 14 2.6-5.4L14 6l-2.6 5.4Z" />
                            </svg>
                            Guided tours
                        </button>
                        <button
                            v-if="recent.length"
                            class="finder-recent"
                            type="button"
                            @click="showRecent"
                        >
                            <svg viewBox="0 0 20 20" aria-hidden="true">
                                <path d="M2 4v4h4M2.6 8A7.5 7.5 0 1 1 3 13m7-7v4l3 2" />
                            </svg>
                            Recent exhibits
                        </button>
                    </div>
                    <div class="finder-model" aria-hidden="true">
                        <img
                            :key="room.id + ( pin?.side ?? 'room' )"
                            :src="room.stills[ pin?.side ?? 'room' ]"
                            alt=""
                            @error="$event.target.hidden = true"
                        />
                        <span v-if="pin" :style="pin.style">{{ highlighted + 1 }}</span>
                    </div>
                </div>
                <div v-else class="finder-count">
                    <span role="status"
                        >{{ rows.length }} {{ rows.length === 1 ? 'result' : 'results' }}</span
                    >
                    <button v-if="scope === 'recent'" type="button" @click="clearRecent">
                        Clear recent
                    </button>
                    <button type="button" @click="openGuides">Guided tours</button>
                    <button type="button" @click="clear( true )">Browse exhibits</button>
                </div>
                <button
                    v-for="row in visible"
                    :key="row.recent || row.url || row.room + row.index"
                    type="button"
                    class="finder-result"
                    @pointerenter="
                        browsing && $event.pointerType !== 'touch' && ( highlighted = row.index )
                    "
                    @pointerleave="highlighted = null"
                    @focus="browsing && ( highlighted = row.index )"
                    @blur="highlighted = null"
                    @click="visit( row )"
                >
                    <span v-if="browsing" class="finder-pin">{{ row.index + 1 }}</span>
                    <img
                        v-else-if="row.still"
                        :src="row.still"
                        alt=""
                        @error="$event.target.hidden = true"
                    />
                    <SiteImage
                        v-else-if="row.file"
                        :file="row.file"
                        loading="lazy"
                        alt=""
                        @error="$event.target.hidden = true"
                    />
                    <span>
                        <small v-if="!browsing">{{ row.type }}</small>
                        <SearchText
                            :text="row.label"
                            :query="row.shared && !row.recent ? '' : text"
                        />
                        <small v-if="row.detail"
                            ><SearchText
                                :text="row.detail"
                                :query="row.shared && !row.recent ? '' : text"
                        /></small>
                    </span>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m8 5 5 5-5 5" /></svg>
                </button>
                <template v-if="!rows.length">
                    <p v-if="!matches.length" class="empty">
                        No matches. Check the spelling or try fewer words.
                    </p>
                    <button v-else type="button" class="search-more" @click="allSections">
                        Search all sections ({{ matches.length }})
                    </button>
                </template>
                <button
                    v-else-if="remaining > 0"
                    type="button"
                    class="search-more"
                    @click="showMore"
                >
                    Show {{ Math.min( batch, remaining ) }} more
                </button>
            </div>
        </div>
    </dialog>
</template>

<style src="./finder.css"></style>
