<script setup>
import { computed, ref } from 'vue';
import { downloadText } from '../../js/ui.js';

const props = defineProps( {
    read: { type: Function, required: true },
    summary: { type: String, default: 'Measurements and CSV' },
    playing: Boolean,
} );
const emit = defineEmits( [ 'pause' ] );
const open = ref( false );
const sample = computed( () => open.value && !props.playing && props.read() );

function toggle( event ) {
    open.value = event.currentTarget.open;
    if ( open.value && props.playing ) emit( 'pause' );
}

function save( { file, csv } ) {
    downloadText( 'cm3-' + file + '.csv', 'text/csv', csv() );
}
</script>

<template>
    <details class="tour-data" @toggle="toggle">
        <summary>{{ summary }}</summary>
        <div v-if="sample">
            <strong>{{ sample.title }}</strong>
            <dl>
                <div v-for="[ label, value ] in sample.readings" :key="label">
                    <dt>{{ label }}</dt>
                    <dd>{{ value }}</dd>
                </div>
            </dl>
            <p>{{ sample.note }}</p>
            <div class="tour-downloads">
                <button
                    v-for="file in sample.extra ? [ sample, sample.extra ] : [ sample ]"
                    :key="file.label ?? file.file"
                    type="button"
                    class="copy"
                    @click="save( file )"
                >
                    {{ file.label ?? 'Download CSV' }}
                </button>
                <slot />
            </div>
        </div>
        <p v-else-if="playing">Pause to read the measurements.</p>
    </details>
</template>

<style>
.tour-data {
    font-size: 0.9rem;
    margin-top: 0.55rem;
    border-block: 1px solid var(--line);
}
.tour-data summary {
    padding-block: 0.65rem;
    min-height: 44px;
    align-content: center;
}
.tour-data summary:focus-visible {
    outline-offset: 1px;
}
.tour-data[open] {
    padding-bottom: 0.75rem;
}
.tour-data[open] summary {
    margin-bottom: 0.45rem;
}
.tour-data dl {
    font-variant-numeric: tabular-nums;
    margin: 0.5rem 0;
}
.tour-data dl > div {
    padding: 0.3rem 0.45rem;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    column-gap: 0.55rem;
}
.tour-data dl > div:nth-child(odd) {
    background: var(--tint);
}
.tour-data dd {
    margin: 0;
    color: var(--ink);
    font-weight: 550;
}
.tour-downloads {
    display: flex;
    column-gap: 0.6rem;
    flex-wrap: wrap;
}
.tour-data .copy {
    margin-top: 0.6rem;
    max-width: 100%;
}
</style>
