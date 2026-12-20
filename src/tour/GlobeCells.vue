<script setup>
import { sphereCells } from '../../js/sphere-mesh.js';

const props = defineProps( { cell: { type: Number, required: true }, connected: Boolean } );
const emit = defineEmits( [ 'select' ] );
const { neighbors } = sphereCells();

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
        class="tour-panel tour-cells"
        aria-label="Explore the spherical mesh"
        aria-description="Use the arrow keys to select a neighboring cell."
        aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
    >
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
            Cell {{ cell + 1 }} of {{ neighbors.length }} has {{ neighbors[ cell ].size }} neighbors.
            <template v-if="connected">
                {{ neighbors[ cell ].size }} Delaunay triangles meet at its dot.
            </template>
        </span>
    </div>
</template>
