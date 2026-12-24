<script setup>
import { onMounted, shallowRef, watch } from 'vue';
import PendulumControls from './PendulumControls.vue';
import { boardHeight, boardTick, boardWidth, trajectory } from './chalkboard.js';
import { arm, lengthCm, pendulumTrack, stepTicks, trackReading } from './pendulum.js';

const props = defineProps( { trial: { type: Object, required: true }, view: [ Number, String ] } );
const emit = defineEmits( [ 'read', 'view', 'board' ] );
const track = pendulumTrack();
const arms = shallowRef( [] );
const board = shallowRef( null );
const context = shallowRef( null );
const scale = lengthCm / arm;
let current;

function paint() {
    if ( context.value && props.view === 'graphs' )
        trajectory( context.value, track, current.comparing );
}
function dropBoard() {
    context.value = null;
    emit( 'board', false );
}
function mountBoard() {
    // A browser can disable canvas entirely. Keep the rods, time
    // controls and readings available as SVG and text in that case.
    try {
        context.value = board.value.getContext( '2d' );
    } catch {
        return dropBoard();
    }
    emit( 'board', Boolean( context.value ) );
    paint();
}
onMounted( mountBoard );
watch( () => props.view, paint );

function selectTime( event ) {
    const rect = board.value.getBoundingClientRect();
    const tick = boardTick(
        ( ( event.clientX - rect.left ) / rect.width ) * boardWidth,
        ( ( event.clientY - rect.top ) / rect.height ) * boardHeight,
        track,
        current.comparing,
    );
    if ( tick !== undefined ) adjust( 'seek', tick );
}

// Use the same three seconds of samples as the chalkboard. In still
// view a step or slider input is the only thing that moves the rods.
function trace( other ) {
    const sample = ( tick ) => ( other ? track.at( tick ).other : track.at( tick ) );
    const point = ( { x, y } ) => [ x * scale, -y * scale ];
    const { state } = sample();
    const joint = [ lengthCm * Math.sin( state[ 0 ] ), lengthCm * Math.cos( state[ 0 ] ) ];
    const bob = point( sample() );
    const trail = [];
    for ( let i = track.start; i < track.tick; i += 3 ) trail.push( point( sample( i ) ) );
    trail.push( bob );
    return { joint, bob, points: trail.join( ' ' ), other };
}

function draw( comparing = false ) {
    arms.value = comparing ? [ trace( true ), trace( false ) ] : [ trace( false ) ];
    current = trackReading( track, comparing );
    paint();
    emit( 'read', current );
}

watch(
    () => props.trial.reading,
    ( reading ) => {
        // A second shared link may replace the trial in this same exhibit.
        if ( current && current === reading ) return;
        if ( reading ) track.restore( reading );
        else track.reset();
        draw( reading?.comparing );
    },
    { immediate: true },
);

function adjust( action, value ) {
    if ( action === 'step' ) track.advance( value * stepTicks );
    if ( action === 'seek' ) track.seek( value );
    if ( action === 'reset' ) track.reset();
    draw( action === 'compare' ? value : current.comparing );
}
</script>

<template>
    <canvas
        v-show="context && view === 'graphs'"
        ref="board"
        class="tour-chalkboard"
        :width="boardWidth"
        :height="boardHeight"
        aria-hidden="true"
        @click="selectTime"
        @contextlost="dropBoard"
        @contextrestored="mountBoard"
    />
    <svg
        v-if="!context || view !== 'graphs'"
        class="tour-trace"
        viewBox="-98 -9 196 110"
        aria-hidden="true"
    >
        <defs>
            <pattern id="tour-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M0 10V0H10" fill="none" stroke="#b7dad244" stroke-width=".6" />
            </pattern>
        </defs>
        <rect x="-98" y="-9" width="196" height="110" fill="url(#tour-grid)" />
        <path d="M0 0V92" stroke="#c5eadc77" stroke-dasharray="2 2" />
        <g
            v-for="{ joint, bob, points, other } in arms"
            :key="other"
            :stroke="other ? '#77f6e0' : '#ffd06f'"
            fill="none"
            stroke-linejoin="round"
        >
            <polyline :points :stroke-dasharray="other ? '3 2' : null" />
            <polyline :points="[ [ 0, 0 ], joint, bob ].join( ' ' )" stroke-width="2" />
            <circle :cx="joint[ 0 ]" :cy="joint[ 1 ]" r="2.3" fill="#113f43" />
            <circle
                :cx="bob[ 0 ]"
                :cy="bob[ 1 ]"
                :r="other ? 4.7 : 3"
                :fill="other ? '#113f43' : '#ffb538'"
            />
        </g>
        <circle r="2.5" fill="white" />
    </svg>
    <PendulumControls
        :trial
        reduced
        still
        :view="context ? view : undefined"
        @view="emit( 'view', $event )"
        @adjust="adjust"
    />
</template>
