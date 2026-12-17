<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef } from 'vue';
import { imageUrl } from '../../js/ui.js';
import { attachVoronoiMesh, meshLink, meshSettings } from '../../js/voronoi.js';
import { defaultCellCount } from '../../js/sphere-mesh.js';
import { shapeName } from '../../js/mesh-shapes.js';
import MeshSettings from './MeshSettings.vue';

const props = defineProps( { adjustable: Boolean } );
// Back from the adjustable mesh restores the home illustration and its link.
const initial = meshSettings( props.adjustable ? location.hash : history.state?.focusLink?.href );
const canvas = ref( null );
const renderer = shallowRef( null );
const showPoster = ref( false );
const state = shallowRef( {} );
const selected = computed( () => state.value.selected );
const comparison = computed( () => state.value.comparison );
const tracing = computed( () => Boolean( state.value.tracing ) );
const band = computed( () => state.value.band );
const scaleFocus = ref( 0 );
const shape = shallowRef( initial.shape );
const counts = reactive( { [ initial.shape.id ]: initial.count } );
const count = computed( () => counts[ shape.value.id ] ?? defaultCellCount );
const link = computed( () => renderer.value && meshLink( shape.value, count.value, state.value ) );
const title = computed( () => {
    if ( shape.value.id === 'sphere' ) return 'Spherical Voronoi mesh';
    const name = shapeName( shape.value );
    const article = /^[aeiou]/.test( name ) ? 'an' : 'a';
    return `Voronoi mesh on ${article} ${name}`;
} );
const description = computed( () => {
    const detail = selected.value
        ? `Colors and numbers show the fewest steps from cell ${selected.value.number}.`
        : 'Each cell contains the surface points closest to its dot.';
    return `${title.value} with ${count.value} cells. ${detail}`;
} );
const pathText = computed( () => {
    const path = comparison.value?.path;
    return path?.length > 1
        ? 'The path follows cells ' + path.map( ( i ) => i + 1 ).join( ', ' ) + '.'
        : '';
} );
const turns = [
    [ 'ArrowLeft', 'Rotate left', '←' ],
    [ 'ArrowRight', 'Rotate right', '→' ],
    [ 'ArrowUp', 'Rotate up', '↑' ],
    [ 'ArrowDown', 'Rotate down', '↓' ],
];

function changeShape( option ) {
    shape.value = option;
    renderer.value.setShape( option, count.value );
}

function changeCount( value ) {
    if ( !props.adjustable ) return;
    counts[ shape.value.id ] = value;
    renderer.value.setCellCount( value );
}

function cellCount( distance ) {
    const count = selected.value.counts[ distance ];
    return `${count} ${count === 1 ? 'cell' : 'cells'}`;
}

function distanceSummary( distance ) {
    return `${cellCount( distance )} at ${distance} ${distance === 1 ? 'step' : 'steps'}`;
}

const scaleCaption = computed( () => {
    if ( band.value === null ) return 'Fewest edges crossed';
    if ( !state.value.bandInView ) return `Rotate to see ${cellCount( band.value )}`;
    return distanceSummary( band.value );
} );

// The legend has one tab stop. Arrow keys move between step counts.
function moveAlongScale( event, distance ) {
    if ( event.altKey || event.ctrlKey || event.metaKey ) return;
    if ( event.key === 'Escape' && band.value === null ) return;
    const scale = event.currentTarget.parentElement;
    const last = selected.value.colors.length - 1;
    const next = {
        ArrowLeft: Math.max( distance - 1, 0 ),
        ArrowRight: Math.min( distance + 1, last ),
        Home: 0,
        End: last,
        Escape: null,
    };
    if ( event.key === 'ArrowUp' || event.key === 'ArrowDown' ) {
        const columns = getComputedStyle( scale ).gridTemplateColumns.split( ' ' ).length;
        if ( columns > last ) return;
        next.ArrowUp = Math.max( 0, distance - columns );
        next.ArrowDown = Math.min( last, distance + columns );
    }
    if ( !Object.hasOwn( next, event.key ) ) return;
    event.preventDefault();
    const step = next[ event.key ];
    if ( step !== band.value ) renderer.value.highlightDistance( step );
    scale.children[ step ?? 0 ].focus();
}

onMounted( () => {
    renderer.value = attachVoronoiMesh(
        canvas.value,
        ( next ) => {
            if (
                next.selected?.number !== selected.value?.number ||
                scaleFocus.value >= next.selected?.colors.length
            )
                scaleFocus.value = 0;
            state.value = next;
        },
        initial,
    );
    showPoster.value = !renderer.value;
} );
onBeforeUnmount( () => renderer.value?.destroy() );
</script>

<template>
    <MeshSettings
        v-if="renderer && adjustable"
        :shape="shape"
        :count="count"
        @shape="changeShape"
        @count="changeCount"
    />
    <img
        v-if="showPoster"
        class="mesh-poster"
        width="768"
        height="768"
        :src="imageUrl( 'spherical-voronoi.webp' )"
        alt="Spherical Voronoi mesh with 128 cells"
    />
    <canvas
        v-else
        ref="canvas"
        width="768"
        height="768"
        tabindex="0"
        role="button"
        :aria-pressed="Boolean( selected )"
        :aria-label="description"
        aria-description="Use the arrow keys to rotate the mesh. Hold Shift and press an arrow key to move to a neighbor. Press Enter to select the outlined cell. Each step crosses one shared edge. Press Escape to clear the selection. Press Home to reset the view."
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown Enter Space Escape Home"
    ></canvas>
    <div v-if="renderer" class="mesh-controls" role="group" aria-label="Mesh controls">
        <button
            v-for="[ key, label, arrow ] in turns"
            :key="key"
            type="button"
            :aria-label="label"
            :title="label"
            @click="renderer.turn( key )"
        >
            {{ arrow }}
        </button>
        <button
            type="button"
            class="mesh-trace"
            :aria-pressed="tracing"
            title="Trace a shortest path between two cells"
            @click="renderer.toggleTrace()"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path v-if="tracing" d="m4 12 5 5L20 6" />
                <template v-else>
                    <circle cx="5" cy="17" r="2.6" />
                    <circle cx="19" cy="7" r="2.6" />
                    <path d="M7.6 17h6.9a2.5 2.5 0 0 0 0-5h-5a2.5 2.5 0 0 1 0-5h6.9" />
                </template>
            </svg>
            <span>Trace path</span>
        </button>
        <button type="button" class="mesh-reset" title="Reset view" @click="renderer.reset()">
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 5v6h6M4 11a8 8 0 1 1 2 7" />
            </svg>
            <span>Reset view</span>
        </button>
        <MeshSettings v-if="!adjustable" :shape="shape" @shape="changeShape" />
        <slot v-else name="controls" />
    </div>
    <figcaption @pointerdown.capture="renderer?.holdView()" @focusin="renderer?.holdView()">
        <div role="status" aria-atomic="true">
            <strong v-if="comparison?.distance === 0">
                Both points in cell {{ selected.number }} · 0 steps
            </strong>
            <strong v-else-if="comparison" :title="pathText">
                Cell {{ selected.number }} to cell {{ comparison.number }} ·
                {{ comparison.distance }} {{ comparison.distance === 1 ? 'step' : 'steps' }}
            </strong>
            <strong v-else-if="selected && tracing">
                Cell {{ selected.number }} · Select an end cell
            </strong>
            <strong v-else-if="selected">
                Cell {{ selected.number }} has {{ selected.neighbors }} neighbors.
            </strong>
            <strong v-else-if="state.focused"
                >Cell {{ state.focused }} · Press Enter to select</strong
            >
            <strong v-else>{{ showPoster ? 'Spherical Voronoi mesh' : title }}</strong>
            <span v-if="pathText" class="mesh-path">{{ pathText }}</span>
            <span v-if="selected && state.focused" class="mesh-path">
                Cell {{ state.focused }} has focus.
            </span>
            <span v-if="renderer && !selected" class="mesh-status">
                <template v-if="state.focused"
                    >Hold Shift and press an arrow key to move to a neighbor.</template
                >
                <template v-else-if="tracing"
                    >Select a start cell. Then select an end cell.</template
                >
                <template v-else>
                    {{ adjustable ? '' : count + ' cells · ' }}Drag to rotate. Select a cell to see
                    distances.
                </template>
            </span>
        </div>
        <div v-if="selected" class="mesh-status mesh-legend">
            <span role="status">{{ scaleCaption }}</span>
            <span
                class="mesh-scale"
                :class="{
                    'mesh-scale-long': selected.colors.length > 11,
                    'mesh-scale-dense': selected.colors.length > 20,
                }"
                :style="{
                    '--steps': selected.colors.length,
                    '--half': Math.ceil( selected.colors.length / 2 ),
                    '--third': Math.ceil( selected.colors.length / 3 ),
                }"
                role="toolbar"
                aria-label="Highlight cells by distance"
                aria-description="Use the arrow keys to change the distance. Press Escape to clear the highlight."
            >
                <button
                    v-for="( color, distance ) in selected.colors"
                    :key="distance"
                    type="button"
                    :aria-label="distanceSummary( distance )"
                    :aria-pressed="distance === band"
                    :tabindex="distance === scaleFocus ? 0 : -1"
                    :title="
                        distance === band
                            ? 'Clear the highlight'
                            : `Highlight ${distanceSummary( distance )}`
                    "
                    :class="{ 'mesh-step-current': distance === ( band ?? comparison?.distance ) }"
                    :style="{ backgroundColor: color.fill, color: color.ink }"
                    @focus="scaleFocus = distance"
                    @click="renderer.highlightDistance( distance )"
                    @keydown="moveAlongScale( $event, distance )"
                >
                    {{ distance }}
                </button>
            </span>
        </div>
        <slot :mesh-link="link" />
    </figcaption>
</template>
