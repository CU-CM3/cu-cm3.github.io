<script setup>
import { computed } from 'vue';
import { historyTicks, offsetDegrees, stepTicks, stepTime } from './pendulum.js';

const props = defineProps( {
    trial: { type: Object, required: true },
    playing: Boolean,
    reduced: Boolean,
} );
const emit = defineEmits( [ 'toggle', 'adjust' ] );
const interval = stepTicks * stepTime;
const duration = historyTicks * stepTime;
const reading = computed( () => props.trial.reading ?? { first: 0, tick: 0, comparing: false } );
const seconds = computed( () => ( reading.value.tick * stepTime ).toFixed( 3 ) );
const distance = computed( () => reading.value.gap?.toFixed( 1 ) );
const action = computed( () => ( props.playing ? 'Pause pendulum' : 'Play pendulum' ) );
const compareHint =
    'Increase the lower rod’s starting angle by ' + offsetDegrees + '° in a second run';
const units = ( value, unit ) => value + ' ' + unit + ( Math.abs( value ) === 1 ? '' : 's' );
const timeLabel = computed( () => {
    const time = units( Number( seconds.value ), 'second' );
    const { angles, comparing } = reading.value;
    if ( comparing )
        return time + ', lower weights ' + units( distance.value, 'centimeter' ) + ' apart';
    if ( !angles ) return time;
    return (
        time +
        ', upper rod ' +
        units( angles[ 0 ], 'degree' ) +
        ', lower rod ' +
        units( angles[ 1 ], 'degree' )
    );
} );

function seek( event ) {
    emit( 'adjust', 'seek', Math.round( event.target.valueAsNumber / stepTime ) );
}
</script>

<template>
    <div class="tour-panel tour-pendulum" role="group" aria-label="Double pendulum">
        <label class="mesh-range">
            <span>Double pendulum</span>
            <span v-if="reading.comparing" class="tour-gap">{{ distance }} cm apart</span>
            <input
                type="range"
                :min="reading.first * stepTime"
                :max="( reading.first + historyTicks ) * stepTime"
                :step="interval"
                :value="reading.tick * stepTime"
                :style="{
                    '--progress': ( ( reading.tick - reading.first ) * 100 ) / historyTicks + '%',
                }"
                aria-label="Pendulum time"
                :title="'Move through ' + duration + ' seconds of motion'"
                :aria-valuetext="timeLabel"
                @pointerdown="playing && emit( 'toggle' )"
                @input="seek"
            />
            <b>{{ seconds }} s</b>
        </label>
        <span role="status">{{ playing ? '' : timeLabel }}</span>
        <div class="tour-transport">
            <button
                type="button"
                :title="'Step back ' + interval + ' seconds'"
                aria-label="Step the pendulum backward"
                :aria-disabled="reading.tick <= reading.first"
                @click="reading.tick > reading.first && emit( 'adjust', 'step', -1 )"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M19 5v14L9 12zM5 5v14" />
                </svg>
            </button>
            <button
                v-if="!reduced"
                type="button"
                :title="action"
                :aria-label="action"
                @click="emit( 'toggle' )"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path v-if="playing" d="M8 5v14M16 5v14" stroke-width="3.5" />
                    <path v-else d="M6 4v16l13-8z" fill="currentColor" />
                </svg>
            </button>
            <button
                type="button"
                :title="'Step forward ' + interval + ' seconds'"
                aria-label="Step the pendulum forward"
                @click="emit( 'adjust', 'step', 1 )"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 5v14l10-7zM19 5v14" />
                </svg>
            </button>
            <button
                type="button"
                title="Reset pendulum"
                aria-label="Reset pendulum"
                @click="emit( 'adjust', 'reset' )"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 10a8 8 0 1 1 1 6M4 4v6h6" />
                </svg>
                <span>Reset</span>
            </button>
            <button
                type="button"
                class="tour-compare"
                aria-label="Compare releases"
                :title="compareHint"
                :aria-description="compareHint"
                :aria-pressed="reading.comparing"
                @click="emit( 'adjust', 'compare', !reading.comparing )"
            >
                <span>Compare</span><span>+{{ offsetDegrees }}°</span>
            </button>
        </div>
    </div>
</template>
