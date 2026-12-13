<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { matchesQuery, normalize } from '../../js/catalog.js';

const props = defineProps( {
    name: String,
    items: Array,
    placeholder: String,
    searchLabel: String,
    section: String,
    text: Function,
    years: Function,
    filters: { type: Array, default: () => [] },
    sortOptions: { type: Array, default: () => [] },
    limit: { type: Number, default: Infinity },
} );

const [ path, query ] = location.hash.split( '?' );
const params = new URLSearchParams( query );
// A shared section link must still land on the list after its filters are cleared.
const baseHash = props.section && params.has( props.section ) ? path + '?' + props.section : path;
const entries = props.items.map( ( item, key ) => ( {
    item,
    key,
    text: normalize( props.text( item ) ),
    years: props.years ? props.years( item ).map( String ).filter( Boolean ) : [],
} ) );
const years = [ ...new Set( entries.flatMap( ( entry ) => entry.years ) ) ].sort().reverse();
const selectors = [ ...props.filters ];
if ( props.years ) {
    selectors.push( {
        key: 'year',
        field: 'Year',
        label: 'All years',
        options: years.map( ( year ) => [ year, year ] ),
    } );
}
const hasFilterPanel = Boolean( props.searchLabel && selectors.length );
const catalogId = props.name.replace( /\s+/g, '-' );
const listHash = ref( path );
const selected = reactive(
    Object.fromEntries(
        selectors.map( ( { key, options } ) => {
            const initial = params.get( key );
            return [ key, options.some( ( [ value ] ) => value === initial ) ? initial : '' ];
        } ),
    ),
);
const search = ref( params.get( 'q' ) || '' );
const sort = ref( props.sortOptions.find( ( option ) => option.key === params.get( 'sort' ) )?.key || '' );
const page = ref( parseInt( params.get( 'page' ), 10 ) || 1 );
const filtersOpen = ref( history.state?.filtersOpen === true );
const showReturn = ref( false );
const controls = ref( null );
const filterToggle = ref( null );
const input = ref( null );
const info = ref( null );
const list = ref( null );

const matches = computed( () => {
    const test = matchesQuery( search.value );
    const filtered = entries.filter(
        ( entry ) =>
            test( entry.text ) &&
            ( !selected.year || entry.years.includes( selected.year ) ) &&
            props.filters.every(
                ( { key, test } ) => !selected[ key ] || test( entry.item, selected[ key ], selected ),
            ),
    );
    const compare = props.sortOptions.find( ( option ) => option.key === sort.value )?.compare;
    return compare ? filtered.sort( ( a, b ) => compare( a.item, b.item ) ) : filtered;
} );
const visible = computed( () => matches.value.slice( 0, page.value * props.limit ) );
const remaining = computed( () => matches.value.length - visible.value.length );
const resultSummary = computed( () => {
    const count = matches.value.length;
    const total = count + ' ' + props.name + ( count === 1 ? '' : 's' );
    return remaining.value ? 'Showing ' + visible.value.length + ' of ' + total : total;
} );
const activeLabels = computed( () =>
    selectors
        .map( ( { key, options } ) => options.find( ( [ value ] ) => value === selected[ key ] )?.[ 1 ] )
        .filter( Boolean ),
);
const canClear = computed( () => search.value.trim() || activeLabels.value.length );

// A compact catalog has no sidebar or extra wrappers around its controls and results.
const Contents = ( _, { slots } ) => slots.default();
Contents.inheritAttrs = false;
const matchedItems = computed( () => matches.value.map( ( entry ) => entry.item ) );

// Keep the filters in the fragment so a shared link opens the same results.
function updateAddress() {
    page.value = Math.max( 1, Math.min( page.value, Math.ceil( matches.value.length / props.limit ) ) );
    const state = new URLSearchParams();
    if ( search.value.trim() ) state.set( 'q', search.value.trim() );
    for ( const { key } of selectors ) if ( selected[ key ] ) state.set( key, selected[ key ] );
    if ( sort.value ) state.set( 'sort', sort.value );
    if ( page.value > 1 ) state.set( 'page', page.value );
    listHash.value = state.size ? path + '?' + state : baseHash;
    if ( listHash.value !== location.hash ) history.replaceState( history.state, '', listHash.value );
}
updateAddress();

let catalogObserver;
onMounted( () => {
    if ( !hasFilterPanel || !( 'IntersectionObserver' in window ) ) return;
    let listInView = false;
    catalogObserver = new IntersectionObserver( ( changes ) => {
        for ( const change of changes ) {
            if ( change.target === list.value ) listInView = change.isIntersecting;
        }
        showReturn.value =
            listInView &&
            controls.value?.getBoundingClientRect().bottom <= 0 &&
            info.value?.getBoundingClientRect().bottom <= 0;
    } );
    catalogObserver.observe( controls.value );
    catalogObserver.observe( info.value );
    catalogObserver.observe( list.value );
} );
onUnmounted( () => catalogObserver?.disconnect() );

async function returnToFilters() {
    filtersOpen.value = true;
    await nextTick();
    const target = filterToggle.value?.getClientRects().length
        ? filterToggle.value
        : controls.value;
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
function clearFilters() {
    search.value = '';
    for ( const { key } of selectors ) selected[ key ] = '';
    input.value.focus();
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
            :aria-label="searchLabel"
            :tabindex="hasFilterPanel ? -1 : undefined"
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
            <div ref="info" class="result-info">
                <span role="status">{{ resultSummary }}</span>
                <label v-if="sortOptions.length" class="catalog-sort">
                    Sort by
                    <select v-model="sort">
                        <option v-for="option in sortOptions" :key="option.key" :value="option.key">
                            {{ option.label }}
                        </option>
                    </select>
                </label>
                <!-- Clear copy feedback and manual links when the results change. -->
                <div v-if="$slots.action" :key="listHash" class="result-action">
                    <slot name="action" :items="matchedItems" />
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
            <slot name="context" :selected="selected" />
            <component :is="hasFilterPanel ? 'div' : Contents" class="catalog-rows">
                <div
                    v-if="hasFilterPanel"
                    class="catalog-return"
                    :class="{ 'is-visible': showReturn }"
                >
                    <span class="catalog-return-summary">{{ resultSummary }}</span>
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
                    />
                    <template v-else>
                        <slot
                            v-for="{ key, item } in visible"
                            :key="key"
                            name="row"
                            :item="item"
                            :search="search"
                        />
                    </template>
                    <p v-if="!visible.length" class="empty">
                        <slot name="empty" :selected="selected" :search="search">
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
