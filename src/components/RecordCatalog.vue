<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { createCatalog, filterSummary } from '../../js/catalog.js';
import { printing } from '../../js/ui.js';
import { useFilterAddress, useTitleContext } from '../navigation.js';
import PrintControl from './PrintControl.vue';

const props = defineProps( {
    name: String,
    items: Array,
    placeholder: String,
    searchLabel: String,
    section: String,
    printable: Boolean,
    text: Function,
    match: Function,
    lookup: Function,
    years: Function,
    filters: { type: Array, default: () => [] },
    sortOptions: { type: Array, default: () => [] },
    limit: { type: Number, default: Infinity },
} );

const [ path, query ] = location.hash.split( '?' );
const params = new URLSearchParams( query );
// A shared section link must still land on the list after its filters are cleared.
const baseHash = props.section && params.has( props.section ) ? path + '?' + props.section : path;
const catalog = createCatalog( props, params );
const { selectors } = catalog;
const hasFilterPanel = Boolean( props.searchLabel && selectors.length );
const catalogId = props.name.replace( /\s+/g, '-' );
const listHash = ref( path );
// Sibling views can link to the same filters, including edits awaiting a history update.
defineExpose( { query: computed( () => listHash.value.slice( path.length ) ) } );
const resultsUrl = computed( () =>
    listHash.value === path ? '' : new URL( listHash.value, location.href ).href,
);
const selected = reactive( catalog.selected );
const search = ref( catalog.search );
const sort = ref( catalog.sort );
const page = ref( parseInt( params.get( 'page' ), 10 ) || 1 );
const filtersOpen = ref( history.state?.filtersOpen === true );
const actionsOpen = ref( history.state?.actionsOpen === true );
const showReturn = ref( false );
const controls = ref( null );
const filterToggle = ref( null );
const input = ref( null );
const info = ref( null );
const context = ref( null );
const list = ref( null );

const reference = computed( () => props.lookup?.( search.value ) );
const searchMatches = computed( () => catalog.find( search.value ) );
const matches = computed( () => catalog.filter( searchMatches.value, selected, sort.value ) );
const alternatives = computed( () => catalog.alternatives( searchMatches.value, selected ) );
const visible = computed( () =>
    printing.value ? matches.value : matches.value.slice( 0, page.value * props.limit ),
);
const remaining = computed( () => matches.value.length - visible.value.length );
const itemCount = ( count ) => count + ' ' + props.name + ( count === 1 ? '' : 's' );
const resultSummary = computed( () => {
    const total = itemCount( matches.value.length );
    return remaining.value ? 'Showing ' + visible.value.length + ' of ' + total : total;
} );
const activeLabels = computed( () => catalog.labels( selected ) );
const canClear = computed( () => search.value.trim() || activeLabels.value.length );
const summary = computed( () =>
    filterSummary(
        reference.value?.title || reference.value?.name || reference.value?.date || search.value,
        ...activeLabels.value,
        sort.value && props.sortOptions.find( ( option ) => option.key === sort.value )?.label,
    ),
);
useTitleContext( () => summary.value );

// A compact catalog has no sidebar or extra wrappers around its controls and results.
const Contents = ( _, { slots } ) => slots.default();
Contents.inheritAttrs = false;
const matchedItems = computed( () => matches.value.map( ( entry ) => entry.item ) );

// Show the other choices for one filter without dropping the rest of the search.
function without( key ) {
    return catalog
        .filter( searchMatches.value, { ...selected, [ key ]: '' }, '' )
        .map( ( entry ) => entry.item );
}

// Keep the filters in the fragment so a shared link opens the same results.
const setAddress = useFilterAddress();
function updateAddress() {
    page.value = Math.max( 1, Math.min( page.value, Math.ceil( matches.value.length / props.limit ) ) );
    const state = new URLSearchParams();
    if ( search.value.trim() ) state.set( 'q', search.value.trim() );
    for ( const { key } of selectors ) if ( selected[ key ] ) state.set( key, selected[ key ] );
    if ( sort.value ) state.set( 'sort', sort.value );
    if ( page.value > 1 ) state.set( 'page', page.value );
    listHash.value = state.size ? path + '?' + state : baseHash;
    setAddress( listHash.value );
}
updateAddress();

let catalogObserver;
onMounted( () => {
    if ( !hasFilterPanel || typeof IntersectionObserver !== 'function' ) return;
    // Keep the first row clear while the month picker or a term note is visible.
    const lastControl = context.value || info.value;
    let listInView = false;
    catalogObserver = new IntersectionObserver( ( changes ) => {
        for ( const change of changes ) {
            if ( change.target === list.value ) listInView = change.isIntersecting;
        }
        showReturn.value =
            listInView &&
            controls.value?.getBoundingClientRect().bottom <= 0 &&
            lastControl.getBoundingClientRect().bottom <= 0;
    } );
    catalogObserver.observe( controls.value );
    catalogObserver.observe( lastControl );
    catalogObserver.observe( list.value );
} );
onUnmounted( () => {
    catalogObserver?.disconnect();
} );

async function returnToFilters() {
    filtersOpen.value = true;
    await nextTick();
    const target = filterToggle.value?.getClientRects().length ? filterToggle.value : input.value;
    target.focus( { preventScroll: true } );
    controls.value.scrollIntoView( { block: 'start' } );
}

watch( [ search, selected, sort ], async () => {
    page.value = 1;
    updateAddress();
    await nextTick();
    if (
        props.searchLabel &&
        info.value?.getBoundingClientRect().top < 0 &&
        getComputedStyle( controls.value ).position === 'sticky'
    ) {
        info.value.scrollIntoView( { block: 'start' } );
    }
} );
function removeSelections( field ) {
    for ( const { key } of selectors ) if ( !field || key === field ) selected[ key ] = '';
    input.value.focus();
}
function clearFilters() {
    search.value = '';
    removeSelections();
}
async function showMore() {
    const next = visible.value.length;
    page.value++;
    updateAddress();
    await nextTick();
    // Grouped results mark their records inside section wrappers.
    const first =
        list.value?.querySelectorAll( '[data-catalog-item]' )[ next ] ?? list.value?.children[ next ];
    if ( first ) {
        first.tabIndex = -1;
        first.focus( { preventScroll: true } );
        if ( first.getBoundingClientRect().bottom > window.innerHeight ) {
            first.scrollIntoView( { block: 'start' } );
        }
    }
}
</script>

<template>
    <div
        class="catalog"
        :class="{
            'catalog-index': searchLabel,
            'catalog-year': hasFilterPanel && !filters.length,
        }"
    >
        <div
            ref="controls"
            :class="searchLabel ? 'catalog-panel' : 'filters'"
            role="search"
            :aria-label="searchLabel || placeholder"
        >
            <component :is="searchLabel ? 'label' : Contents" class="filter-field">
                {{ searchLabel
                }}<input
                    ref="input"
                    v-model="search"
                    type="search"
                    :placeholder="placeholder"
                    :aria-label="searchLabel ? undefined : placeholder"
                />
            </component>
            <button
                v-if="hasFilterPanel && !$slots.filters"
                ref="filterToggle"
                class="filter-toggle"
                :aria-controls="catalogId + '-filters'"
                :aria-describedby="
                    !filtersOpen && activeLabels.length ? catalogId + '-filter-summary' : undefined
                "
                :aria-expanded="filtersOpen"
                @click="filtersOpen = !filtersOpen"
            >
                {{ activeLabels.length ? 'Filters (' + activeLabels.length + ')' : 'Filters' }}
            </button>
            <slot v-if="$slots.filters" name="filters" :selected="selected" />
            <component
                v-else-if="selectors.length"
                :is="searchLabel ? 'div' : Contents"
                class="filter-fields"
                :id="catalogId + '-filters'"
                @focusin="filtersOpen = true"
            >
                <component
                    v-for="filter in selectors"
                    :key="filter.key"
                    :is="searchLabel ? 'label' : Contents"
                    class="filter-field"
                >
                    {{ searchLabel ? filter.field : ''
                    }}<select
                        v-model="selected[ filter.key ]"
                        :aria-label="searchLabel ? undefined : filter.label"
                    >
                        <option value="">{{ filter.label }}</option>
                        <option
                            v-for="[ value, label ] in filter.options"
                            :key="value"
                            :value="value"
                        >
                            {{ label }}
                        </option>
                    </select>
                </component>
                <slot name="breakdown" :selected="selected" :without="without" />
            </component>
            <button
                v-if="searchLabel"
                class="clear-filters"
                :hidden="!canClear"
                @click="clearFilters"
            >
                {{ selectors.length ? 'Clear filters' : 'Clear search' }}
            </button>
            <p
                v-if="searchLabel && !$slots.filters && !filtersOpen && activeLabels.length"
                :id="catalogId + '-filter-summary'"
                class="filter-summary"
            >
                {{ activeLabels.join( ' · ' ) }}
            </p>
        </div>
        <component :is="searchLabel ? 'div' : Contents" class="catalog-results">
            <p v-if="summary && ( printable || Number.isFinite( limit ) )" class="print-only">
                {{ summary }}
            </p>
            <div ref="info" class="result-info">
                <span role="status">
                    <slot name="count" :items="matchedItems">{{ resultSummary }}</slot>
                </span>
                <label v-if="sortOptions.length && matchedItems.length > 1" class="catalog-sort">
                    Sort by
                    <select v-model="sort">
                        <option v-for="option in sortOptions" :key="option.key" :value="option.key">
                            {{ option.label }}
                        </option>
                    </select>
                </label>
                <button
                    v-if="printable && $slots.action && matchedItems.length"
                    type="button"
                    class="result-toggle"
                    :aria-controls="catalogId + '-actions'"
                    :aria-expanded="actionsOpen"
                    @click="actionsOpen = !actionsOpen"
                >
                    <slot name="action-label">
                        {{ resultsUrl ? 'Export, share or print' : 'Export or print' }}
                    </slot>
                </button>
                <!-- Clear copy feedback and manual links when the results change. -->
                <div
                    v-if="$slots.action && matchedItems.length"
                    :key="listHash"
                    :id="catalogId + '-actions'"
                    class="result-action"
                    @focusin="actionsOpen = true"
                >
                    <slot
                        name="action"
                        :items="matchedItems"
                        :results-url="resultsUrl"
                        :selected="selected"
                    />
                    <PrintControl v-if="printable">
                        Print
                        <slot name="count" :items="matchedItems">{{
                            itemCount( matchedItems.length )
                        }}</slot>
                    </PrintControl>
                </div>
                <button
                    v-if="!searchLabel"
                    class="clear-filters"
                    :hidden="!canClear"
                    @click="clearFilters"
                >
                    Clear filters
                </button>
            </div>
            <div v-if="$slots.context" ref="context">
                <slot name="context" :selected="selected" :without="without" />
            </div>
            <component :is="hasFilterPanel ? 'div' : Contents" class="catalog-rows">
                <div
                    v-if="hasFilterPanel"
                    class="catalog-return"
                    :class="{ 'is-visible': showReturn }"
                >
                    <span class="catalog-return-summary">
                        <slot name="count" :items="matchedItems">{{ resultSummary }}</slot>
                    </span>
                    <button type="button" class="catalog-return-button" @click="returnToFilters">
                        Back to filters
                    </button>
                </div>
                <div ref="list" class="entries">
                    <slot
                        v-if="$slots.results"
                        name="results"
                        :items="visible.map( ( entry ) => entry.item )"
                        :selected="selected"
                        :search="reference ? '' : search"
                    />
                    <template v-else>
                        <slot
                            v-for="{ key, item } in visible"
                            :key="key"
                            name="row"
                            :item="item"
                            :search="reference ? '' : search"
                        />
                    </template>
                    <p v-if="!visible.length" class="empty">
                        <template
                            v-if="alternatives.length || ( search.trim() && searchMatches.length )"
                        >
                            No matches with these filters.
                            <button
                                v-for="{ key, field, count } in alternatives"
                                :key="key"
                                type="button"
                                class="broaden-search"
                                @click="removeSelections( key )"
                            >
                                Show {{ itemCount( count ) }} without the
                                {{ field.toLowerCase() }} filter
                            </button>
                            <button
                                v-if="search.trim()"
                                type="button"
                                class="broaden-search"
                                @click="removeSelections()"
                            >
                                Show {{ itemCount( searchMatches.length ) }} without filters
                            </button>
                        </template>
                        <slot v-else name="empty" :selected="selected" :search="search">
                            {{
                                selectors.length
                                    ? 'No matches. Try another term or clear the filters.'
                                    : 'No matches. Try another search.'
                            }}
                        </slot>
                    </p>
                </div>
            </component>
            <button class="more" :hidden="!remaining" @click="showMore">
                Show {{ Math.min( limit, remaining ) }} more
            </button>
        </component>
    </div>
</template>
