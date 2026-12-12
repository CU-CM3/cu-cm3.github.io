<script setup>
import { nextTick, onUnmounted, ref } from 'vue';

const props = defineProps( {
    label: { type: String, required: true },
    value: { type: [ String, Function ], required: true },
} );
const copied = ref( false );
const manualText = ref( null );
const field = ref( null );
let resetTimer;
onUnmounted( () => clearTimeout( resetTimer ) );

async function copyValue() {
    const text = typeof props.value === 'function' ? props.value() : props.value;
    try {
        await navigator.clipboard.writeText( text );
        manualText.value = null;
        copied.value = true;
        clearTimeout( resetTimer );
        resetTimer = setTimeout( () => {
            copied.value = false;
        }, 2000 );
    } catch {
        copied.value = false;
        manualText.value = text;
        await nextTick();
        field.value?.focus();
        field.value?.select();
    }
}
</script>

<template>
    <div class="copy-control">
        <button class="copy" :class="{ 'is-copied': copied }" @click="copyValue">
            {{ label }}
        </button>
        <span class="copy-feedback" role="status">{{ copied ? 'Copied' : '' }}</span>
        <label v-if="manualText !== null">
            Select the text and copy it.
            <textarea ref="field" readonly :value="manualText"></textarea>
        </label>
    </div>
</template>
