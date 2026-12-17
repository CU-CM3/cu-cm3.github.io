<script setup>
import { computed, nextTick, ref } from 'vue';
import { dateText } from '../../js/dates.js';
import { monthsByYear } from '../../js/seminar-schedule.js';
import { focusSection } from '../navigation.js';

const props = defineProps( { entries: { type: Array, required: true } } );
const month = defineModel( { type: String, required: true } );
const years = computed( () => monthsByYear( props.entries, month.value ) );
const picker = ref( null );

async function closePicker() {
    picker.value.open = false;
    await nextTick();
    if ( picker.value ) focusSection( picker.value.querySelector( 'summary' ) );
}

function select( { id, count } ) {
    month.value = month.value === id ? '' : id;
    // An empty month becomes disabled when cleared. Keep focus on a visible control.
    if ( !count || picker.value.offsetHeight > window.innerHeight * 0.6 ) closePicker();
}
</script>

<template>
    <details
        v-if="entries.length"
        ref="picker"
        class="seminar-months"
        @keydown.esc="picker.open && closePicker()"
    >
        <summary>
            Browse by month<span v-if="month"> · {{ dateText( month ) }}</span>
        </summary>
        <p>
            Each number counts the seminars that match the other filters. A month can include dates
            from two terms. Select a month to see its dates. Select it again to see all months.
        </p>
        <div
            v-for="row in years"
            :key="row.year"
            class="seminar-year"
            role="group"
            :aria-label="row.year"
        >
            <strong>{{ row.year }}</strong>
            <div>
                <button
                    v-for="cell in row.months"
                    :key="cell.id"
                    type="button"
                    :aria-label="cell.label"
                    :title="cell.label"
                    :style="{ '--share': cell.share }"
                    :aria-pressed="month === cell.id"
                    :disabled="!cell.count && month !== cell.id"
                    @click="select( cell )"
                >
                    <span>{{ cell.month }}</span>
                    <b>{{ cell.count || '–' }}</b>
                </button>
            </div>
        </div>
    </details>
</template>
