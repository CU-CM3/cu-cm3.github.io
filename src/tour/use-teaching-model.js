import { computed, ref, shallowRef, watch } from 'vue';
import { initialSample, readSample, times } from './coarsening.js';
import { initialDiffusion, lastStep } from './diffusion.js';
import { initialGyroid } from './gyroid.js';
import DiffusionControls from './DiffusionControls.vue';
import DiffusionGuide from './DiffusionGuide.vue';
import GyroidControls from './GyroidControls.vue';
import GyroidGuide from './GyroidGuide.vue';
import SampleControls from './SampleControls.vue';
import SampleGuide from './SampleGuide.vue';

// Each of these exhibits opens on a photograph or a seminar notice. Its
// optional model uses the same controls in a room, a still view or a guide.
const models = {
    sample: {
        controls: SampleControls,
        guide: SampleGuide,
        initial: initialSample,
        sequence: { key: 'stage', start: 0, end: times.length - 1, step: 1, delay: 620 },
        title: 'Phase separation',
        source: 'the sample',
        hint: 'Select the front to swap or the scale to cut',
    },
    gyroid: {
        controls: GyroidControls,
        guide: GyroidGuide,
        initial: initialGyroid,
        sequence: { key: 'height', start: 100, end: 0, step: -0.5, delay: 45 },
        title: 'Gyroid',
        source: 'the gyroid',
        hint: 'Select the sheet or the scale to cut',
    },
    diffusion: {
        controls: DiffusionControls,
        guide: DiffusionGuide,
        initial: initialDiffusion,
        sequence: { key: 'step', start: 0, end: lastStep, step: 1, delay: 350 },
        title: 'Diffusion',
        source: 'the diffusion model',
        hint: 'Select a site to compare both rows',
    },
};

// Do not request any scalar data for a room visit or for the historic
// photographs. A previous load cannot replace a newly selected exhibit.
function useSampleFrames( active ) {
    const frames = shallowRef();
    const failed = ref( false );
    const attempt = ref( 0 );
    watch(
        [ active, attempt ],
        async ( [ open ], _, onCleanup ) => {
            failed.value = false;
            if ( !open || frames.value ) return;
            const request = new AbortController();
            const { signal } = request;
            onCleanup( () => request.abort() );
            try {
                const response = await fetch( new URL( './coarsening.bin', import.meta.url ), {
                    signal,
                } );
                if ( !response.ok ) throw new Error( 'Missing coarsening sample' );
                const bytes = new Uint8Array( await response.arrayBuffer() );
                if ( !signal.aborted ) frames.value = readSample( bytes );
            } catch {
                if ( !signal.aborted ) failed.value = true;
            }
        },
        { immediate: true },
    );

    return { frames, failed, retry: () => attempt.value++ };
}

export function useTeachingModel( type, item, opening ) {
    const model = computed( () => models[ type.value ] );
    const settings = shallowRef();
    // Toggling the photographs preserves a measurement. A new visit can
    // restore a saved setting even if the last exhibit was the same one.
    function restore( position ) {
        settings.value = position?.[ type.value ] ?? model.value?.initial;
    }
    restore( opening );
    watch( type, () => restore(), { flush: 'sync' } );
    const reading = computed( () =>
        model.value && item.value === type.value ? settings.value : null,
    );
    const material = computed( () => type.value === 'sample' && !!reading.value );
    const { frames, failed, retry } = useSampleFrames( material );
    const frame = computed( () =>
        material.value ? frames.value?.[ reading.value.stage ] : undefined,
    );
    const available = computed( () => !!reading.value && ( !material.value || !!frame.value ) );
    const controls = computed( () =>
        type.value === 'sample'
            ? { sample: reading.value, frame: frame.value, failed: failed.value }
            : { sample: reading.value },
    );
    const details = computed( () =>
        material.value
            ? { sample: reading.value, frames: frames.value }
            : { sample: reading.value },
    );

    function change( patch ) {
        if ( type.value === 'gyroid' && patch.rotate )
            patch = { turn: ( reading.value.turn + 45 ) % 360 };
        settings.value = { ...reading.value, ...patch };
    }

    // Keep the simulation array out of shared links and return visits.
    function display() {
        if ( !available.value ) return null;
        return material.value ? { ...reading.value, field: frame.value.field } : reading.value;
    }
    return { model, reading, available, controls, details, restore, change, display, retry };
}
