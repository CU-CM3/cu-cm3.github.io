<script setup>
import { computed, ref } from 'vue';
import SectionSlider from './SectionSlider.vue';

const props = defineProps( {
    exhibit: { type: Object, required: true },
    playback: { type: Object, required: true },
    held: { type: Number, required: true },
    slide: Number,
    still: Boolean,
    stacked: Boolean,
    underModel: Boolean,
} );
const emit = defineEmits( [ 'select' ] );
const { artwork, assembly } = props.exhibit;
const { columns, rows, count } = artwork;
const stages = assembly
    ? [
          [ 1, 'First fold' ],
          [ 32, 'Three Ms' ],
          [ count, 'Crown' ],
      ]
    : [
          [ 1, 'Emblem' ],
          [ 27, 'Turn' ],
          [ count, 'Lettering' ],
      ];
const frame = computed( () => {
    if ( props.held ) return props.held;
    if ( !props.still && props.playback.exhibit === ( assembly ? 3 : 0 ) ) return props.playback.frame;
    return assembly || props.slide ? count : 1;
} );
const description = computed( () => {
    const number = frame.value;
    const stage = assembly
        ? number < 24
            ? 'The blue frame unfolds.'
            : number < 50
              ? 'The three Ms form a cube.'
              : 'The crown and crossed hammers appear.'
        : number < 9
          ? 'The CM³ emblem.'
          : number < 43
            ? 'The letters turn toward the viewer.'
            : 'The CU CM³ lettering.';
    return 'Frame ' + number + ' of ' + count + '. ' + stage;
} );
const poster = computed( () => frame.value === ( assembly ? count : 1 ) );
const offset = computed( () => {
    const index = frame.value - 1;
    const x = ( index % columns ) / columns;
    const y = Math.floor( index / columns ) / rows;
    return {
        width: columns * 100 + '%',
        height: rows * 100 + '%',
        transform: `translate(${-100 * x}%, ${-100 * y}%)`,
    };
} );
const missing = ref( false );
function retry( event ) {
    event.currentTarget.closest( '.tour-frames' ).querySelector( 'input' ).focus();
    missing.value = false;
}
</script>

<template>
    <Teleport :disabled="!underModel" :to="underModel ? '.tour-activity' : '.tour-shell'">
        <div class="tour-frames">
            <template v-if="still || ( stacked && !underModel )">
                <button
                    v-if="missing && !poster"
                    class="tour-to-board"
                    type="button"
                    @click="retry"
                >
                    Retry artwork
                </button>
                <div v-else class="tour-frame" :class="{ folding: assembly }">
                    <img
                        v-if="poster"
                        class="tour-emblem"
                        src="../../img/cm3.svg"
                        alt="CM³ emblem"
                    />
                    <img
                        v-else
                        :src="artwork.src"
                        :style="offset"
                        :alt="description"
                        @error="missing = true"
                    />
                </div>
            </template>
            <SectionSlider
                id="tour-frame"
                :label="assembly ? 'Assembly frame' : 'Lettering frame'"
                :description
                :min="1"
                :max="count"
                :value="frame"
                :unit="' / ' + count"
                @select="emit( 'select', $event )"
            />
            <div
                class="tour-angles"
                role="group"
                :aria-label="assembly ? 'Emblem stages' : 'Lettering stages'"
            >
                <button
                    v-for="[ number, label ] of stages"
                    :key="number"
                    type="button"
                    :aria-pressed="frame === number"
                    @click="emit( 'select', number )"
                >
                    {{ label }}
                </button>
            </div>
        </div>
    </Teleport>
</template>
