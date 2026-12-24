<script setup>
import { computed } from 'vue';

const props = defineProps( {
    id: String,
    label: String,
    description: String,
    reading: String,
    value: { type: Number, required: true },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    unit: { type: String, default: '%' },
    disabled: Boolean,
} );
const emit = defineEmits( [ 'select' ] );
const progress = computed( () => ( ( props.value - props.min ) * 100 ) / ( props.max - props.min ) );
</script>

<template>
    <label class="mesh-range">
        <span>{{ label }}</span>
        <b aria-hidden="true">{{ reading ?? value + unit }}</b>
        <input
            :id
            type="range"
            :min
            :max
            step="1"
            :value
            :style="{ '--progress': progress + '%' }"
            :aria-valuetext="description || value + unit"
            :disabled
            @input="emit( 'select', $event.target.valueAsNumber )"
        />
    </label>
</template>
