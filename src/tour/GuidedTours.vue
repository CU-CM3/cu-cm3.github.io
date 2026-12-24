<script setup>
import { nextTick, ref, shallowRef } from 'vue';
import { site } from '../../js/urls.js';
import CopyControl from '../components/CopyControl.vue';
import { guidedLink, guides } from './guides.js';
import { guideCover, rooms } from './rooms.js';

const props = defineProps( { guided: Object } );
const emit = defineEmits( [ 'visit', 'search', 'end', 'close' ] );
const outline = shallowRef( props.guided?.guide );
const heading = ref( null );
const list = ref( null );
const locations = Object.fromEntries( rooms.map( ( room ) => [ room.id, room.location ] ) );

async function show( guide ) {
    outline.value = guide;
    await nextTick();
    list.value.scrollTop = 0;
    heading.value.focus();
}

function navigate( event ) {
    if ( event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ) return;
    const buttons = [ ...list.value.querySelectorAll( '.finder-result' ) ];
    const at = buttons.indexOf( event.target );
    if ( at < 0 && event.target !== heading.value ) return;
    event.preventDefault();
    const next = at + ( event.key === 'ArrowDown' ? 1 : -1 );
    ( at < 0 && next < 0 ? buttons.at( -1 ) : ( buttons[ next ] ?? heading.value ) ).focus();
}
</script>

<template>
    <div class="guided-menu" @keydown.down="navigate" @keydown.up="navigate">
        <div class="guided-top">
            <h2 id="tour-find-title" ref="heading" tabindex="-1" autofocus>
                {{ outline ? 'Guided tours' : guides.length + ' guided tours' }}
            </h2>
            <button
                type="button"
                class="finder-recent guided-find"
                aria-label="Find an exhibit"
                title="Find an exhibit"
                @click="emit( 'search' )"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="10" cy="10" r="7" />
                    <path d="m15 15 6 6" />
                </svg>
                <span>Find <span>an exhibit</span></span>
            </button>
            <button
                type="button"
                class="close"
                aria-label="Close guided tours"
                @click="emit( 'close' )"
            >
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12M4 16 16 4" /></svg>
            </button>
        </div>
        <div ref="list" class="finder-list">
            <template v-if="outline">
                <div class="guided-title">
                    <button type="button" class="finder-recent" @click="show()">
                        <span aria-hidden="true">←</span> All tours
                    </button>
                    <h3>{{ outline.title }}</h3>
                </div>
                <button
                    v-for="( entry, i ) in outline.stops"
                    :key="i"
                    type="button"
                    class="finder-result"
                    :aria-current="i === guided.index ? 'step' : null"
                    @click="emit( 'visit', outline, i )"
                >
                    <span class="finder-pin">{{ i + 1 }}</span>
                    <span>
                        {{ entry.title }}
                        <small>{{ locations[ entry.room ] }} · Exhibit {{ entry.number }}</small>
                    </span>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m8 5 5 5-5 5" /></svg>
                </button>
            </template>
            <template v-else>
                <button
                    v-for="guide in guides"
                    :key="guide.id"
                    type="button"
                    class="finder-result guided-choice"
                    @click="guide === guided?.guide ? show( guide ) : emit( 'visit', guide, 0 )"
                >
                    <img
                        :src="guideCover( guide.id )"
                        width="288"
                        height="208"
                        alt=""
                        @error="$event.target.hidden = true"
                    />
                    <span>
                        <strong>{{ guide.title }}</strong>
                        <small>{{ guide.description }}</small>
                    </span>
                    <span class="guided-count">{{
                        guide === guided?.guide ? 'In progress' : guide.stops.length + ' stops'
                    }}</span>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m8 5 5 5-5 5" /></svg>
                </button>
            </template>
            <div v-if="guided" class="guided-more">
                <CopyControl
                    v-if="outline"
                    label="Copy link to stop 1"
                    :value="site + guidedLink( outline, 0 )"
                />
                <button type="button" class="finder-recent" @click="emit( 'end' )">
                    End guided tour
                </button>
            </div>
        </div>
    </div>
</template>

<style>
.tour-finder:has(.guided-choice) {
    --height: min(49rem, var(--visible-height) - 24px);
}
.guided-menu {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
    background: white;
}
.guided-top,
.guided-more {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    justify-content: space-between;
    padding: 0.65rem var(--gap);
}
.guided-top h2 {
    font-size: clamp(1.35rem, 6.5cqw, 2rem);
}
.guided-top h2:focus {
    outline: none;
}
.guided-find {
    margin-inline-start: auto;
    justify-content: center;
    min-width: 44px;
    flex: none;
    padding-inline: 0.4rem;
}
.guided-top .close {
    flex: none;
    width: 44px;
    display: grid;
    place-items: center;
}
.guided-menu .finder-list {
    flex: 1;
    padding-inline: var(--gap);
}
.guided-title {
    padding-bottom: 1rem;
}
.guided-title h3,
.guided-choice strong {
    display: block;
    font: 550 clamp(1.15rem, 3.15cqw, 1.5rem) / 1.18 var(--serif);
    letter-spacing: -0.02em;
}
.guided-menu .finder-result[aria-current] {
    background: var(--tint);
    box-shadow: inset 3px 0 var(--blue);
}
.guided-menu [aria-current] .finder-pin {
    color: white;
    background: var(--blue);
}
.guided-menu .guided-choice {
    padding-block: 0.5rem;
    gap: 1rem;
}
.guided-menu .guided-choice img {
    width: 6.25rem;
    height: auto;
    border-radius: 4px;
}
.guided-choice strong + small {
    margin-top: 0.25rem;
}
.guided-count {
    margin-inline-start: auto;
    text-align: end;
    font-size: 0.8rem;
    font-weight: 550;
    color: var(--blue);
    flex: none;
}
.guided-choice .guided-count + svg {
    margin-inline-start: 0;
}
.guided-more {
    flex-wrap: wrap;
    border-top: 1px solid var(--line);
    padding-inline: 0;
}
/* Let all eight choices fit on a laptop before the list needs to scroll. */
@container finder (height < 49rem) {
    .guided-menu .guided-choice img {
        width: 5rem;
    }
}
@container finder (max-width: 35rem) {
    .guided-find span span {
        display: none;
    }
    .guided-menu .guided-choice {
        display: grid;
        grid-template-columns: 24% 1fr;
        gap: 0.25rem 0.75rem;
        padding-block: 0.85rem;
        align-items: start;
    }
    .guided-menu .guided-choice img {
        width: 100%;
        grid-row: span 2;
        align-self: center;
    }
    .guided-menu .guided-choice svg {
        display: none;
    }
    .guided-count {
        margin: 0;
        text-align: start;
    }
}
@container finder (max-width: 21rem) {
    .guided-find span {
        display: none;
    }
    .guided-top {
        gap: 0.25rem;
        padding: 0.45rem;
    }
    .guided-top h2 {
        font-size: min(1.3rem, 7.5cqw);
    }
}
@container finder (max-width: 18rem) {
    .guided-menu .guided-choice {
        grid-template-columns: 1fr;
    }
}
@media (forced-colors: active) {
    .guided-menu .finder-result[aria-current] {
        border-inline-start: 3px solid Highlight;
    }
}
</style>
