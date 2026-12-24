<script setup>
import { computed, nextTick, ref } from 'vue';
import ModelData from './ModelData.vue';
import { arcDegrees, comparePaths, pathBetween, pathStep } from './cells.js';
import { cellData, pathData } from './measurements.js';

const props = defineProps( {
    cell: { type: Number, required: true },
    connected: Boolean,
    path: Array,
    byLength: Boolean,
} );
const emit = defineEmits( [ 'select' ] );
const choices = ref( null );

// Place the dots at cumulative distances on one common scale. The bars
// include every step, even when the globe hides part of the path.
const comparison = computed( () => {
    const { path, byLength } = props;
    if ( !( path?.length > 1 ) ) return;
    const walks = comparePaths( path, byLength );
    const same = walks[ 0 ].cells.every( ( id, i ) => walks[ 1 ].cells[ i ] === id );
    const difference = walks[ 0 ].total - walks[ 1 ].total;
    const digits = difference > 1e-10 && difference < 0.1 ? 2 : 1;
    return { walks, same, digits, scale: 288 / walks[ 0 ].total };
} );

function measurements() {
    return comparison.value
        ? pathData( props.cell, comparison.value.walks, props.byLength )
        : cellData( props.cell );
}

function follow( { cells, distances, shortest }, event ) {
    if ( event.altKey || event.shiftKey || event.ctrlKey || event.metaKey ) return;
    // Keep the same dot in view when possible. Otherwise turn to the
    // closest dot on the other path.
    const distance = ( id ) => arcDegrees( props.cell, id );
    let cell = cells.reduce( ( a, b ) => ( distance( a ) <= distance( b ) ? a : b ) );
    if ( event.type === 'keydown' ) {
        cell = pathStep( cells, cell, event.key );
        if ( cell === undefined ) return;
        event.preventDefault();
    } else if ( event.detail ) {
        const bar = event.target.closest( 'svg' );
        if ( bar ) {
            const point = new DOMPoint( event.clientX, event.clientY );
            const { x } = point.matrixTransform( bar.getScreenCTM().inverse() );
            const offset = ( d ) => Math.abs( x - d * comparison.value.scale );
            const nearest = distances.reduce( ( a, b ) => ( offset( a ) <= offset( b ) ? a : b ) );
            cell = cells[ distances.indexOf( nearest ) ];
        }
    }
    emit( 'select', cell, props.connected, cells, shortest );
}

async function example( event ) {
    // Here the path with eight steps is shorter than the one with seven.
    const cells = pathBetween( 28, 124 );
    emit( 'select', cells[ 0 ], props.connected, cells, false );
    if ( !event.detail ) {
        await nextTick();
        choices.value?.querySelector( 'button' )?.focus();
    }
}
</script>

<template>
    <p v-if="!path">
        Select a cell or choose the number of sides. Each ivory cell shares an edge with the gold
        cell.
        <template v-if="connected">
            Each red Delaunay triangle joins the dots of three cells that meet at a corner.
        </template>
        <template v-else>
            Select <strong>Join dots</strong> to see the Delaunay triangles.
        </template>
    </p>
    <p v-else-if="!comparison">
        Select an end cell or choose its number. Each step joins the dots of two cells that share an
        edge.
    </p>
    <template v-else>
        <p>
            Select a dot below or use the arrows to follow the red path. Each step joins two
            neighboring dots. We measure the arcs in degrees at the center of the globe.
        </p>
        <div ref="choices" class="tour-routes" role="group" aria-label="Compare paths">
            <button
                v-for="walk in comparison.walks"
                :key="walk.shortest"
                type="button"
                aria-keyshortcuts="ArrowLeft ArrowRight Home End"
                :aria-pressed="walk.shortest === byLength"
                @click="follow( walk, $event )"
                @keydown="follow( walk, $event )"
            >
                <span>
                    <strong>{{ walk.shortest ? 'Shortest distance' : 'Fewest steps' }}</strong>
                    <span
                        >{{ walk.cells.length - 1 }}
                        {{ walk.cells.length === 2 ? 'step' : 'steps' }} ·
                        {{ walk.total.toFixed( comparison.digits ) }}°</span
                    >
                </span>
                <svg viewBox="-6 -7 300 14" aria-hidden="true">
                    <line :x2="walk.total * comparison.scale" />
                    <circle
                        v-for="( distance, i ) in walk.distances"
                        :key="i"
                        :cx="distance * comparison.scale"
                        :class="{ current: walk.shortest === byLength && walk.cells[ i ] === cell }"
                        r="3.75"
                    >
                        <title>Cell {{ walk.cells[ i ] + 1 }}</title>
                    </circle>
                </svg>
            </button>
        </div>
        <p v-if="comparison.same">Both methods give the same path.</p>
        <p v-else-if="comparison.walks[ 1 ].cells.length > comparison.walks[ 0 ].cells.length">
            The shorter path takes more steps.
        </p>
        <p v-else>The two paths have the same number of steps.</p>
    </template>
    <button
        v-if="!comparison || comparison.same"
        type="button"
        class="tour-to-board"
        @click="example"
    >
        Compare paths from cell 29 to cell 125 <span aria-hidden="true">→</span>
    </button>
    <ModelData :read="measurements" />
</template>
