<script setup>
import { computed } from 'vue';
import CellPatch from './CellPatch.vue';
import { globeNeighbors, pathBetween, pathDistances, pathStep } from './cells.js';
import { cellPatch } from './local-mesh.js';

const props = defineProps( {
    cell: { type: Number, required: true },
    still: Boolean,
    connected: Boolean,
    byLength: Boolean,
    path: Array,
} );
const emit = defineEmits( [ 'select' ] );
const neighbors = globeNeighbors();
const patch = computed( () => props.still && cellPatch( props.cell ) );
const step = computed( () => props.path?.indexOf( props.cell ) );
const distances = computed( () => props.path && pathDistances( props.path ) );
const end = computed( () => ( props.path?.length > 1 ? props.path.at( -1 ) : undefined ) );

function setStart( index ) {
    emit( 'select', index, props.connected, pathBetween( index, end.value, props.byLength ) );
}

function go( position ) {
    const cell = props.path[ position ];
    if ( cell !== undefined && cell !== props.cell )
        emit( 'select', cell, props.connected, props.path );
}

function navigate( event ) {
    if (
        event.target.matches( 'select' ) ||
        event.shiftKey ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
    )
        return;
    if ( end.value === undefined ) {
        const next = patch.value?.moves?.[ event.key ];
        if ( next === undefined ) return;
        emit( 'select', next );
    } else {
        const cell = pathStep( props.path, props.cell, event.key );
        if ( cell === undefined ) return;
        if ( cell !== props.cell ) emit( 'select', cell, props.connected, props.path );
    }
    event.preventDefault();
}

// Count shared edges in the same mesh as the sculpture. Start each group
// with a cell whose shortest edge is long enough to see on a small screen.
const groups = new Map();
neighbors.forEach( ( edges, index ) => {
    if ( !groups.has( edges.size ) ) groups.set( edges.size, [] );
    groups.get( edges.size ).push( index );
} );
const counts = Array.from( groups.keys() ).sort( ( a, b ) => a - b );
const shortest = ( index ) => Math.min( ...neighbors[ index ].values() );
for ( const cells of groups.values() ) cells.sort( ( a, b ) => shortest( b ) - shortest( a ) );

function nextCell( sides ) {
    const cells = groups.get( sides );
    const next = ( cells.indexOf( props.cell ) + 1 ) % cells.length;
    emit( 'select', cells[ next ] );
}

function polygon( sides ) {
    return Array.from( { length: sides }, ( _, i ) => {
        const angle = ( 2 * Math.PI * i ) / sides;
        return [ 12 + 10 * Math.sin( angle ), 12 - 10 * Math.cos( angle ) ].join( ',' );
    } ).join( ' ' );
}
</script>

<template>
    <div
        role="group"
        class="tour-panel tour-mesh"
        aria-label="Explore the spherical mesh"
        :aria-description="
            end === undefined
                ? 'Use the arrow keys to select a neighboring cell.'
                : 'Use the left and right arrow keys to follow the path.'
        "
        :aria-keyshortcuts="
            end === undefined
                ? 'ArrowUp ArrowDown ArrowLeft ArrowRight'
                : 'ArrowLeft ArrowRight Home End'
        "
        @keydown="navigate"
    >
        <CellPatch v-if="patch" :patch :connected :path @select="emit( 'select', $event )" />
        <div v-if="!path" class="tour-cells">
            <button
                v-for="sides in counts"
                :key="sides"
                type="button"
                :aria-label="sides + ' sides, ' + groups.get( sides ).length + ' cells'"
                :aria-pressed="neighbors[ cell ].size === sides"
                :title="'Show another cell with ' + sides + ' sides'"
                @click="nextCell( sides )"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <polygon :points="polygon( sides )" />
                    <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
                </svg>
                <span>{{ sides }} sides</span>
                <small>{{ groups.get( sides ).length }} cells</small>
            </button>
            <button
                type="button"
                class="tour-connect"
                :aria-pressed="connected"
                title="Show or hide the Delaunay triangles"
                @click="emit( 'select', cell, !connected )"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3 3 19h18Z" />
                    <g fill="currentColor">
                        <circle cx="12" cy="3" r="2" />
                        <circle cx="3" cy="19" r="2" />
                        <circle cx="21" cy="19" r="2" />
                    </g>
                </svg>
                <span>Join dots</span>
            </button>
            <span role="status">
                Cell {{ cell + 1 }} of {{ neighbors.length }} has
                {{ neighbors[ cell ].size }} neighbors.
                <template v-if="connected">
                    {{ neighbors[ cell ].size }} Delaunay triangles meet at its dot.
                </template>
            </span>
        </div>
        <div v-else class="tour-path-steps">
            <button
                v-if="end !== undefined"
                type="button"
                aria-label="Previous cell on the path"
                aria-keyshortcuts="ArrowLeft"
                :aria-disabled="!step"
                @click="go( step - 1 )"
            >
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m12 4-6 6 6 6" /></svg>
            </button>
            <output aria-atomic="true">
                <template v-if="end !== undefined">
                    Cell {{ cell + 1 }} · Step {{ step }} of {{ path.length - 1 }}
                    <span title="Distance along the path">· {{ distances[ step ].toFixed( 1 ) }}°</span>
                </template>
                <template v-else>Choose an end cell.</template>
            </output>
            <button
                v-if="end !== undefined"
                type="button"
                aria-label="Next cell on the path"
                aria-keyshortcuts="ArrowRight"
                :aria-disabled="step === path.length - 1"
                @click="go( step + 1 )"
            >
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m8 4 6 6-6 6" /></svg>
            </button>
        </div>
        <div class="tour-path-controls">
            <label v-if="path">
                From
                <span class="select-wrap">
                    <select
                        aria-label="Start cell"
                        :value="path[ 0 ]"
                        @change="setStart( Number( $event.target.value ) )"
                    >
                        <option
                            v-for="number in neighbors.length"
                            :key="number"
                            :value="number - 1"
                        >
                            {{ number }}
                        </option>
                    </select>
                </span>
            </label>
            <label>
                {{ path ? 'To' : 'Cell' }}
                <span class="select-wrap">
                    <select
                        :aria-label="path ? 'End cell' : 'Choose a cell'"
                        :value="path ? ( end ?? '' ) : cell"
                        @change="emit( 'select', Number( $event.target.value ) )"
                    >
                        <option v-if="path && end === undefined" disabled value="">—</option>
                        <option
                            v-for="number in neighbors.length"
                            :key="number"
                            :value="number - 1"
                        >
                            {{ number }}
                        </option>
                    </select>
                </span>
            </label>
            <button type="button" @click="emit( 'select', cell, connected, path ? null : [ cell ] )">
                <svg v-if="!path" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 16 5-8m3 0 4 5" />
                    <circle cx="5" cy="18" r="2.5" />
                    <circle cx="12" cy="6" r="2.5" />
                    <circle cx="19" cy="15" r="2.5" />
                </svg>
                {{ path ? 'Clear path' : 'Trace path' }}
            </button>
        </div>
    </div>
</template>
