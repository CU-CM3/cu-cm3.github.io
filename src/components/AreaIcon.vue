<script setup>
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue';
import { areaModels } from '../../js/area-icons.js';

const props = defineProps( { name: String, turn: Number, pressed: Boolean } );
const gradient = useId();
const motion = window.matchMedia( '(prefers-reduced-motion: reduce)' );
const position = ref( 0 );
const model = computed( () => areaModels[ props.name ]( position.value ) );
const target = computed( () => ( props.pressed ? 1.25 : props.turn ) );
let frame;
let previous;

function draw( now ) {
    // Damping keeps the projection continuous on quick pointer moves and reversals.
    const elapsed = Math.max( 0, now - previous );
    previous = now;
    const remaining =
        ( position.value - target.value ) * Math.exp( -elapsed / ( props.pressed ? 40 : 120 ) );
    if ( Math.abs( remaining ) < 0.002 ) {
        position.value = target.value;
        frame = null;
        return;
    }
    position.value = target.value + remaining;
    frame = requestAnimationFrame( draw );
}

function update() {
    if ( motion.matches ) {
        cancelAnimationFrame( frame );
        frame = null;
        position.value = 0;
    } else if ( frame == null && target.value !== position.value ) {
        previous = performance.now();
        frame = requestAnimationFrame( draw );
    }
}

watch( target, update );
motion.addEventListener( 'change', update );
onBeforeUnmount( () => {
    motion.removeEventListener( 'change', update );
    cancelAnimationFrame( frame );
} );
</script>

<template>
    <svg
        class="area-icon"
        viewBox="0 0 90 78"
        aria-hidden="true"
        fill="none"
        stroke="#205982"
        stroke-width="1.8"
        stroke-linejoin="round"
    >
        <template v-if="name === 'analysis'">
            <defs>
                <linearGradient :id="gradient" x1="0" y1="0" x2="1" y2="0.25">
                    <stop
                        v-for="stop in model.stops"
                        :key="stop.offset"
                        :offset="stop.offset"
                        :stop-color="stop.color"
                    />
                </linearGradient>
            </defs>
            <path :d="model.outline" :fill="'url(#' + gradient + ')'" />
            <path :d="model.grid" stroke="#397aa6" stroke-width="1.1" />
        </template>
        <template v-else-if="name === 'materials'">
            <path :d="model.top" fill="#dceff9" />
            <path :d="model.front" :fill="model.frontFill" />
            <path :d="model.side" :fill="model.sideFill" />
            <path :d="model.hidden" stroke="#6495b6" stroke-width="1.2" stroke-dasharray="3 2" />
            <circle :cx="model.rear.x" :cy="model.rear.y" r="2.1" fill="#6194b6" stroke="none" />
            <path :d="model.diagonal" stroke="#337ba6" stroke-width="1.7" />
            <circle
                v-for="( point, i ) in model.vertices"
                :key="i"
                :cx="point.x"
                :cy="point.y"
                r="2.6"
                fill="#f1f8fc"
                stroke-width="1.5"
            />
            <circle cx="45" cy="39" r="4.8" fill="#246b9d" stroke="#f1f8fc" stroke-width="1.6" />
        </template>
        <template v-else>
            <path
                v-for="( edge, i ) in model.edges"
                :key="i"
                :d="edge.d"
                :stroke="edge.outer ? '#26658f' : '#75a6c6'"
                :stroke-width="edge.outer ? 2 : 1.6"
            />
            <circle
                v-for="( node, i ) in model.nodes"
                :key="i"
                :cx="node.x"
                :cy="node.y"
                :r="node.radius"
                :fill="node.fill"
            />
        </template>
    </svg>
</template>
