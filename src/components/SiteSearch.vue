<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { findResults, inSection, searchIndex } from '../../js/search.js';
import { SearchText } from '../../js/ui.js';
import SiteMapLinks from './SiteMapLinks.vue';

const dialog = ref( null );
const input = ref( null );
const list = ref( null );
const more = ref( null );
const otherSections = ref( null );
const allMatches = ref( null );
const touchInput = window.matchMedia( '(any-pointer: coarse)' );
const visibleArea = ref( null );
const viewportStyle = computed(
    () =>
        visibleArea.value && {
            '--search-visible-top': visibleArea.value.top + 'px',
            '--search-visible-height': visibleArea.value.height + 'px',
        },
);
const query = ref( '' );
const scope = ref( '' );
const sections = [
    [ '', 'All sections' ],
    [ 'people', 'People' ],
    [ 'publications', 'Publications' ],
    [ 'projects', 'Projects' ],
    [ 'gallery', 'Gallery' ],
    [ 'news', 'News' ],
    [ 'seminars', 'Seminars' ],
    [ 'pages', 'Pages and resources' ],
];
const batch = 15;
const limit = ref( batch );
const index = computed( searchIndex );
const text = computed( () => query.value.trim() );
const showMap = computed( () => !text.value && !scope.value );
const matches = computed( () => {
    if ( showMap.value ) return [];
    return text.value ? findResults( index.value, text.value ) : index.value;
} );
const options = computed( () =>
    sections.map( ( [ value, name ] ) => ( {
        value,
        label: text.value ? name + ' (' + inSection( matches.value, value ).length + ')' : name,
    } ) ),
);
const rows = computed( () => inSection( matches.value, scope.value ) );
const visible = computed( () =>
    rows.value.slice( 0, limit.value ).map( ( row ) => ( { ...row, detail: row.preview?.( text.value ) } ) ),
);
const otherCount = computed( () => ( rows.value.length ? 0 : matches.value.length ) );
const remaining = computed( () => Math.max( 0, rows.value.length - limit.value ) );
const catalog = computed( () => {
    const section = scope.value || 'publications';
    if ( ![ 'publications', 'projects', 'news' ].includes( section ) ) return;
    const count = inSection( rows.value, section ).length;
    if ( !count || ( !scope.value && count <= 6 ) ) return;
    const query = text.value ? '?' + new URLSearchParams( { q: text.value } ) : '';
    const noun = { publications: 'publication', projects: 'project', news: 'news item' }[ section ];
    const label = count === 1 ? 'View in ' + section : 'View all ' + count + ' ' + noun + 's';
    return { label, href: '#' + section + query };
} );
const count = computed( () =>
    showMap.value
        ? 'Site map'
        : rows.value.length + ( rows.value.length === 1 ? ' result' : ' results' ),
);

// The map groups links by section. Keyboard navigation follows their document order.
function resultLinks() {
    return Array.from( list.value.querySelectorAll( 'a' ) );
}

function resetList() {
    limit.value = batch;
    list.value.scrollTop = 0;
}
watch( [ query, scope ], resetList, { flush: 'sync' } );

async function showMore() {
    const start = limit.value;
    limit.value += batch;
    await nextTick();
    resultLinks()[ start ]?.focus();
}

async function showAllSections() {
    scope.value = '';
    await nextTick();
    resultLinks()[ 0 ]?.focus();
}

// The on-screen keyboard can cover part of a fixed dialog without resizing the page.
function fitViewport() {
    const viewport = window.visualViewport;
    visibleArea.value =
        dialog.value?.open && touchInput.matches && viewport?.scale === 1 && viewport.height > 0
            ? { top: viewport.offsetTop, height: viewport.height }
            : null;
}

function showDialog() {
    dialog.value.showModal();
    fitViewport();
}

function open() {
    query.value = scope.value = '';
    resetList();
    showDialog();
    input.value.focus();
}

async function restore( saved ) {
    query.value = saved.query;
    scope.value = saved.scope;
    limit.value = saved.limit;
    await nextTick();
    document.getElementById( 'open-search' )?.focus( { preventScroll: true } );
    showDialog();
    list.value.scrollTop = saved.scrollTop;
    const target = saved.resultIndex === -1 ? allMatches.value : resultLinks()[ saved.resultIndex ];
    ( target && !target.hidden ? target : input.value ).focus();
}

function forgetResults() {
    if ( history.state?.searchResults ) {
        history.replaceState( { ...history.state, searchResults: null }, '' );
    }
}
defineExpose( { open, restore } );

function shortcut( event ) {
    if (
        !( event.metaKey || event.ctrlKey ) ||
        event.altKey ||
        event.shiftKey ||
        event.key.toLowerCase() !== 'k'
    )
        return;
    if ( document.querySelector( 'dialog[open]:not(#search)' ) ) return;
    event.preventDefault();
    if ( dialog.value.open ) {
        input.value.focus();
        input.value.select();
        return;
    }
    // Opening search hides the compact menu, including the link that had focus.
    if ( document.activeElement.closest( '#menu.open' ) )
        document.getElementById( 'menu-toggle' ).focus();
    open();
}

function navigateResults( event ) {
    if ( event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey )
        return;
    // Some search inputs otherwise consume the first Escape to clear the text.
    if ( event.key === 'Escape' ) {
        event.preventDefault();
        forgetResults();
        dialog.value.close();
        return;
    }
    const active = event.target;
    if ( active === input.value && event.key === 'Enter' && !showMap.value ) {
        event.preventDefault();
        resultLinks()[ 0 ]?.click();
        return;
    }
    if ( ![ 'ArrowDown', 'ArrowUp' ].includes( event.key ) ) return;
    const links = resultLinks();
    if ( otherSections.value ) links.push( otherSections.value );
    if ( !links.length ) return;
    const down = event.key === 'ArrowDown';
    const position = links.indexOf( active );
    let next;
    if ( active === input.value ) next = down ? links[ 0 ] : links.at( -1 );
    else if ( active === more.value ) next = down ? input.value : links.at( -1 );
    else if ( position !== -1 ) {
        const sibling = links[ position + ( down ? 1 : -1 ) ];
        next = sibling || ( down && remaining.value ? more.value : input.value );
    }
    if ( next ) {
        event.preventDefault();
        next.focus();
    }
}

let pendingFocus;
function follow( event ) {
    if ( event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ) return;
    const anchor = event.target.closest( 'a' );
    if ( !anchor ) return;
    const hash = anchor.hash;
    const resultIndex = resultLinks().indexOf( anchor );
    const label = rows.value[ resultIndex ]?.label;
    if ( hash === location.hash ) {
        forgetResults();
    } else {
        const searchResults = {
            query: query.value,
            scope: scope.value,
            limit: limit.value,
            scrollTop: list.value.scrollTop,
            resultIndex,
        };
        history.replaceState( { ...history.state, searchResults }, '' );
    }
    dialog.value.close();
    if ( !label && hash !== location.hash ) return;
    // A visitor or resource can share a destination page with other results.
    const focusResult = async () => {
        await nextTick();
        if ( location.hash !== hash ) return;
        const result = Array.from(
            document.querySelectorAll(
                'main h1, main h2, main h3, main summary, main a, main .schedule-topic strong, main .schedule-date time',
            ),
        ).find( ( node ) => node.textContent.trim() === label );
        const match =
            result?.closest( '.schedule-row' ) || result || document.querySelector( 'main h1' );
        if ( !match ) return;
        if ( match.tagName === 'SUMMARY' ) match.parentElement.open = true;
        if ( match.tabIndex < 0 ) match.tabIndex = -1;
        match.focus( { preventScroll: true } );
        if ( match.tagName === 'H1' ) window.scrollTo( 0, 0 );
        else match.scrollIntoView( { block: 'center' } );
    };
    window.removeEventListener( 'hashchange', pendingFocus );
    if ( location.hash === hash ) focusResult();
    else {
        pendingFocus = focusResult;
        window.addEventListener( 'hashchange', pendingFocus, { once: true } );
    }
}

const events = new AbortController();
onMounted( () => {
    const { signal } = events;
    document.addEventListener( 'keydown', shortcut, { signal } );
    window.visualViewport?.addEventListener( 'resize', fitViewport, { signal } );
    window.visualViewport?.addEventListener( 'scroll', fitViewport, { signal } );
} );
onUnmounted( () => {
    events.abort();
    window.removeEventListener( 'hashchange', pendingFocus );
} );
</script>

<template>
    <dialog
        id="search"
        ref="dialog"
        aria-labelledby="search-title"
        :class="{
            'search-in-viewport': visibleArea,
            'search-compact': visibleArea && visibleArea.height <= 480,
            'search-short': visibleArea && visibleArea.height <= 280,
        }"
        :style="viewportStyle"
        @keydown="navigateResults"
        @cancel="forgetResults"
        @close="fitViewport"
    >
        <div class="dialog-top">
            <h2 id="search-title">Search CM³</h2>
            <form method="dialog" @submit="forgetResults">
                <button class="close" aria-label="Close search">×</button>
            </form>
        </div>
        <div class="search-fields">
            <input
                ref="input"
                v-model="query"
                type="search"
                autocapitalize="none"
                autocorrect="off"
                enterkeyhint="go"
                aria-label="Search the website"
                placeholder="Name, topic, title or DOI"
                autofocus
            />
            <div class="search-scope select-wrap">
                <select v-model="scope" aria-label="Search section">
                    <option v-for="option in options" :key="option.value" :value="option.value">
                        {{ option.label }}
                    </option>
                </select>
            </div>
        </div>
        <div class="search-summary">
            <span role="status">{{ count }}</span>
            <a
                v-if="catalog"
                ref="allMatches"
                class="all-matches"
                :href="catalog.href"
                @click="follow"
                >{{ catalog.label }}</a
            >
        </div>
        <div ref="list" class="search-list" @click="follow">
            <SiteMapLinks v-if="showMap" />
            <div v-else id="results">
                <a v-for="row in visible" :key="row.url + row.label" :href="row.url">
                    <small>{{ row.type }}</small>
                    <SearchText :text="row.label" :query="text" />
                    <small v-if="row.detail" class="result-detail">
                        <SearchText :text="row.detail" :query="text" />
                    </small>
                </a>
                <template v-if="!rows.length">
                    <p class="empty">
                        {{
                            otherCount
                                ? 'No matches in this section.'
                                : 'No matches. Check the spelling or try fewer words.'
                        }}
                    </p>
                    <button
                        v-if="otherCount"
                        ref="otherSections"
                        class="search-more"
                        type="button"
                        @click="showAllSections"
                    >
                        Show {{ otherCount }} {{ otherCount === 1 ? 'result' : 'results' }} across
                        all sections
                    </button>
                </template>
            </div>
            <button
                ref="more"
                class="search-more"
                type="button"
                :hidden="!remaining"
                @click="showMore"
            >
                Show {{ Math.min( remaining, batch ) }} more
            </button>
        </div>
    </dialog>
</template>
