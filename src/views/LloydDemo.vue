<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { gallery, figureLink, lloydDemo } from '../../data/gallery.js';
import { decodeSites, encodeSites, layouts, lloydSteps } from '../../js/lloyd.js';
import { publicationById, publicationLink } from '../../js/bibliography.js';
import { BackLink } from '../../js/ui.js';
import CopyControl from '../components/CopyControl.vue';
import LloydData from '../components/LloydData.vue';
import LloydPointControls from '../components/LloydPointControls.vue';
import { useLloydEditor } from '../lloyd-editor.js';
import { useFilterAddress } from '../navigation.js';

const last = 40;
const params = new URLSearchParams( location.hash.split( '?' )[ 1 ] );
const initial = params.get( 'start' );
const custom = shallowRef( decodeSites( params.get( 'points' ) ) );
const layout = ref(
    custom.value ? 'custom' : Object.hasOwn( layouts, initial ) ? initial : 'scattered',
);
const sites = computed( () => ( layout.value === 'custom' ? custom.value : layouts[ layout.value ] ) );
const requested = Number( params.get( 'step' ) );
const step = ref(
    Number.isInteger( requested ) && requested >= 0 && requested <= last ? requested : 0,
);
const graphic = ref( null );
const editButton = ref( null );
const editor = useLloydEditor( graphic );
const frames = computed( () => lloydSteps( sites.value, last ) );
const frame = computed( () => editor.frame || frames.value[ step.value ] );
// With only a few sites several cells can cover most of the square. Keep their
// shades distinct while preserving the original scale for the smaller cells.
const shade = computed( () =>
    Math.min( 225, 34 / Math.max( ...frame.value.cells.map( ( cell ) => cell.area ) ) ),
);
const selected = Number( params.get( 'cell' ) ) - 1;
const tracked = ref( Number.isInteger( selected ) && sites.value[ selected ] ? selected : null );
const focusIndex = ref( tracked.value ?? 0 );
const active = computed( () => ( editor.sites ? editor.index : tracked.value ) );
const current = computed( () => frame.value.cells[ active.value ] );
// Firefox rounds hit-test coordinates in SVG units. Use a larger viewBox for
// accurate clicks at shared edges, keeping the simulation in the unit square.
const svgPoint = ( [ x, y ] ) => [ x * 1000, y * 1000 ];
const shapes = computed( () =>
    frame.value.cells.map( ( cell ) => ( {
        cell,
        points: cell.polygon.map( svgPoint ).join( ' ' ),
        site: svgPoint( cell.site ),
        centroid: svgPoint( cell.centroid ),
    } ) ),
);
const trail = computed( () =>
    frames.value
        .slice( 0, step.value + 1 )
        .map( ( item ) => svgPoint( item.cells[ tracked.value ].site ) )
        .join( ' ' ),
);
const example = gallery.find( ( item ) => item.id === lloydDemo.figure );
const paper = publicationById.get( lloydDemo.paper );
const playing = ref( false );
const scrubbing = ref( false );
const reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' );

// Show a constant trace for a stationary grid. Label the vertical scale with its actual range.
const chart = computed( () => {
    const first = frames.value[ 0 ].energy;
    const final = frames.value[ last ].energy;
    const stationary = Math.abs( first - final ) < 1e-14;
    const points = frames.value.map( ( { energy }, index ) => {
        const height = stationary ? 0.5 : ( first - energy ) / ( first - final );
        return [ index * 10, 5 + 70 * height ];
    } );
    let digits = 6;
    while ( !stationary && digits < 12 && first.toFixed( digits ) === final.toFixed( digits ) ) digits++;
    return {
        first: first.toFixed( digits ),
        final: final.toFixed( digits ),
        digits,
        points,
        stationary,
    };
} );
const permalink = computed( () => {
    const query = new URLSearchParams();
    if ( layout.value === 'custom' ) query.set( 'points', encodeSites( custom.value ) );
    else if ( layout.value !== 'scattered' ) query.set( 'start', layout.value );
    if ( step.value ) query.set( 'step', step.value );
    if ( tracked.value !== null ) query.set( 'cell', tracked.value + 1 );
    return new URL( lloydDemo.path + ( query.size ? '?' + query : '' ), location.href );
} );
// Keep selection immediate even during rapid taps, and skip intermediate slider values.
const setAddress = useFilterAddress( { throttleAll: true } );
watch(
    [ permalink, scrubbing ],
    ( [ url, moving ] ) => {
        if ( !moving ) setAddress( url.hash );
    },
    { immediate: true },
);

let clock, observer;
function track( index ) {
    focusIndex.value = index;
    if ( editor.sites ) return editor.select( index );
    tracked.value = tracked.value === index ? null : index;
}
watch( [ () => editor.index, () => editor.sites?.length ], ( [ index ] ) => {
    if ( editor.sites ) focusIndex.value = index;
} );
async function edit() {
    pause();
    editor.open( sites.value, tracked.value );
    focusIndex.value = editor.index;
    await nextTick();
    // On a phone the controls sit below the diagram. Keep both in view while editing.
    if ( window.matchMedia( '(max-width: 50rem)' ).matches )
        graphic.value?.scrollIntoView( { block: 'start' } );
}
async function finishEdit( apply ) {
    if ( !editor.sites ) return;
    if ( apply ) {
        custom.value = editor.sites;
        layout.value = 'custom';
        seek( 0 );
        tracked.value = editor.index;
    }
    editor.close();
    focusIndex.value = tracked.value ?? 0;
    await nextTick();
    editButton.value?.focus();
}
function chooseCell( event, index ) {
    if ( event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey )
        return;
    const end = frame.value.cells.length - 1;
    const neighbors = {
        ArrowRight: index + 1,
        ArrowDown: index + 1,
        ArrowLeft: index - 1,
        ArrowUp: index - 1,
        Home: 0,
        End: end,
    };
    if ( Object.hasOwn( neighbors, event.key ) ) {
        const next = Math.min( end, Math.max( 0, neighbors[ event.key ] ) );
        graphic.value.querySelectorAll( 'polygon' )[ next ].focus();
    } else if ( event.key === 'Enter' || event.key === ' ' ) {
        if ( !event.repeat ) track( index );
    } else if ( event.key === 'Escape' && !editor.sites ) tracked.value = null;
    else return;
    event.preventDefault();
}
function cellStats( cell ) {
    const [ x, y ] = cell.site;
    const distance = Math.hypot( x - cell.centroid[ 0 ], y - cell.centroid[ 1 ] );
    return (
        ( cell.area * 100 ).toFixed( 2 ) +
        '% of the square · Distance to centroid ' +
        distance.toFixed( 4 )
    );
}
function pause() {
    clearInterval( clock );
    playing.value = false;
}
function seek( position, preview = false ) {
    pause();
    scrubbing.value = preview;
    step.value = position;
}
function changeLayout() {
    seek( 0 );
    tracked.value = null;
    focusIndex.value = 0;
}
function play() {
    if ( playing.value ) return pause();
    const bounds = graphic.value.getBoundingClientRect();
    if ( bounds.bottom <= 0 || bounds.top >= window.innerHeight ) {
        graphic.value.scrollIntoView( { block: 'nearest' } );
    }
    if ( step.value === last ) step.value = 0;
    playing.value = true;
    clock = setInterval(
        () => {
            if ( document.hidden || document.querySelector( 'dialog[open]' ) ) return pause();
            step.value++;
            if ( step.value === last ) pause();
        },
        reduced.matches ? 1000 : 500,
    );
}

onMounted( () => {
    document.addEventListener( 'visibilitychange', pause );
    reduced.addEventListener( 'change', pause );
    if ( typeof IntersectionObserver === 'function' ) {
        observer = new IntersectionObserver( ( [ entry ] ) => {
            if ( !entry.isIntersecting ) pause();
        } );
        observer.observe( graphic.value );
    }
} );
onBeforeUnmount( () => {
    pause();
    observer?.disconnect();
    document.removeEventListener( 'visibilitychange', pause );
    reduced.removeEventListener( 'change', pause );
} );
</script>

<template>
    <article class="wrap page figure-detail lloyd" data-back-label="Back to Lloyd’s algorithm">
        <div class="figure-nav">
            <BackLink :path="'#gallery/' + lloydDemo.topic" label="Voronoi gallery" />
            <CopyControl
                v-if="!editor.sites"
                label="Copy step link"
                :value="permalink.href"
                @click.capture="pause"
            />
        </div>
        <h1>{{ lloydDemo.title }}</h1>
        <div class="lloyd-layout">
            <figure>
                <svg
                    ref="graphic"
                    class="lloyd-square"
                    :class="{ 'is-editing': editor.sites }"
                    viewBox="0 0 1000 1000"
                    role="group"
                    aria-label="Voronoi cells"
                    aria-describedby="lloyd-keys lloyd-method"
                    @pointermove="editor.dragPoint"
                    @pointerup="editor.endDrag"
                    @pointercancel="editor.endDrag"
                    @lostpointercapture.self="editor.endDrag"
                >
                    <polygon
                        v-for="( { cell, points }, index ) in shapes"
                        :key="index"
                        :points="points"
                        :fill="'hsl(204 80% ' + ( 98 - shade * cell.area ) + '%)'"
                        role="button"
                        :aria-label="'Cell ' + ( index + 1 ) + ', ' + cellStats( cell )"
                        :aria-pressed="index === active"
                        :tabindex="index === focusIndex ? 0 : -1"
                        @focus="focusIndex = index"
                        @click="track( index )"
                        @pointerdown="editor.startDrag( $event, index )"
                        @keydown="chooseCell( $event, index )"
                    />
                    <polyline
                        v-if="!editor.sites && current && step"
                        :points="trail"
                        class="lloyd-trail"
                    />
                    <g v-for="( { site, centroid }, index ) in shapes" :key="'point-' + index">
                        <line :x1="site[ 0 ]" :y1="site[ 1 ]" :x2="centroid[ 0 ]" :y2="centroid[ 1 ]" />
                        <circle :cx="site[ 0 ]" :cy="site[ 1 ]" r="11" />
                        <path
                            :transform="'translate(' + centroid.join( ' ' ) + ')'"
                            d="M-14 0H14M0 -14V14"
                        />
                    </g>
                </svg>
                <figcaption>
                    <span class="lloyd-site">Generator</span>
                    <span class="lloyd-center">Centroid</span>
                    <span class="lloyd-shading">Darker blue marks larger cells.</span>
                    <span id="lloyd-keys" hidden>
                        Use the arrow keys to move between cells.
                        <template v-if="editor.sites"
                            >Press Enter to select a dot. Press Escape to cancel the
                            changes.</template
                        >
                        <template v-else
                            >Press Enter to track a cell. Press Escape to clear the
                            selection.</template
                        >
                    </span>
                    <span
                        class="lloyd-track"
                        role="status"
                        :aria-live="playing || editor.sites ? 'off' : 'polite'"
                    >
                        <template v-if="current"
                            >Cell {{ active + 1 }} · {{ cellStats( current ) }}</template
                        >
                        <template v-else>
                            Select a cell to track it. You can use the arrow keys and Enter.
                        </template>
                    </span>
                </figcaption>
            </figure>
            <LloydPointControls v-if="editor.sites" :editor="editor" @finish="finishEdit" />
            <div v-else class="lloyd-controls">
                <p id="lloyd-method">
                    Each Voronoi cell contains the points closest to its dot. The cross marks the
                    cell’s centroid, or center of mass. Each step moves all dots to their centroids
                    and redraws the cells.
                </p>
                <div class="lloyd-start">
                    <label for="lloyd-layout">Starting points</label>
                    <span class="select-wrap">
                        <select id="lloyd-layout" v-model="layout" @change="changeLayout">
                            <option value="scattered">Scattered</option>
                            <option value="clustered">Clustered</option>
                            <option value="grid">Square grid</option>
                            <option v-if="custom" value="custom">
                                Custom ({{ custom.length }})
                            </option>
                        </select>
                    </span>
                    <button type="button" class="copy" ref="editButton" @click="edit">
                        Edit points
                    </button>
                </div>
                <div class="lloyd-buttons">
                    <button class="primary" type="button" @click="play">
                        <svg aria-hidden="true" viewBox="0 0 16 16">
                            <path v-if="playing" d="M3 2h4v12H3zM9 2h4v12H9z" />
                            <path v-else d="M3 1.5 14 8 3 14.5z" />
                        </svg>
                        {{ playing ? 'Pause' : step === last ? 'Replay' : 'Play' }}
                    </button>
                    <button
                        type="button"
                        :aria-disabled="step === last"
                        @click="step < last && seek( step + 1 )"
                    >
                        Next step
                    </button>
                    <button type="button" @click="seek( 0 )">Reset</button>
                </div>
                <div
                    class="lloyd-readout"
                    role="status"
                    aria-atomic="true"
                    :aria-live="playing ? 'off' : 'polite'"
                >
                    <label for="lloyd-step">Step {{ step }} of {{ last }}</label>
                    <span
                        >Mean squared distance
                        <strong>{{ frame.energy.toFixed( chart.digits ) }}</strong></span
                    >
                </div>
                <input
                    id="lloyd-step"
                    type="range"
                    min="0"
                    :max="last"
                    :value="step"
                    :aria-valuetext="'Step ' + step + ' of ' + last"
                    @input="seek( $event.target.valueAsNumber, true )"
                    @change="scrubbing = false"
                    @blur="scrubbing = false"
                />
                <figure class="lloyd-trend">
                    <div class="lloyd-plot" aria-hidden="true">
                        <span>{{ chart.first }}</span>
                        <span v-if="!chart.stationary">{{ chart.final }}</span>
                        <svg viewBox="0 0 400 80" preserveAspectRatio="none">
                            <polyline :points="chart.points.join( ' ' )" />
                            <polyline
                                v-if="step"
                                :points="chart.points.slice( 0, step + 1 ).join( ' ' )"
                            />
                            <line :x1="step * 10" y1="0" :x2="step * 10" y2="80" />
                        </svg>
                        <div class="lloyd-steps">
                            <span>Step 0</span><span>Step {{ last }}</span>
                        </div>
                    </div>
                    <figcaption v-if="chart.stationary && sites.length === 1">
                        The dot starts at the center of the square. It stays there at every step.
                    </figcaption>
                    <figcaption v-else-if="chart.stationary">
                        Each dot starts at its centroid. The cells stay the same at every step.
                    </figcaption>
                    <figcaption v-else>
                        The graph shows the mean squared distance from points in the unit square to
                        their nearest generator. It falls from {{ chart.first }} to
                        {{ chart.final }} over {{ last }} steps.
                    </figcaption>
                </figure>
                <LloydData
                    :frames="frames"
                    :step="step"
                    :tracked="tracked"
                    :layout="layout"
                    :graphic="graphic"
                    @pause="pause"
                />
                <div class="lloyd-related">
                    <a :href="figureLink( example )" class="arrow"
                        >Compare two planar tessellations</a
                    >
                    <a :href="publicationLink( paper )" class="arrow"
                        >Du, Emelianenko and Ju (2006)</a
                    >
                </div>
            </div>
        </div>
    </article>
</template>
