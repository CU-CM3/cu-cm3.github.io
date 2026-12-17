<script setup>
import { nextTick, onUnmounted, ref, watch } from 'vue';

const props = defineProps( {
    label: { type: String, required: true },
    value: { type: [ String, Function ], required: true },
} );
const copied = ref( false );
const manualText = ref( null );
const field = ref( null );
let resetTimer;
let lastAttempt = 0;

// A permission prompt can outlive the page or the current set of results.
function reset() {
    lastAttempt++;
    clearTimeout( resetTimer );
    copied.value = false;
    manualText.value = null;
}
onUnmounted( reset );
watch( () => props.value, reset );

async function copyValue() {
    const attempt = ++lastAttempt;
    const value = props.value;
    const text = typeof value === 'function' ? value() : value;
    try {
        await navigator.clipboard.writeText( text );
        if ( attempt !== lastAttempt ) return;
        manualText.value = null;
        copied.value = true;
        clearTimeout( resetTimer );
        resetTimer = setTimeout( () => {
            copied.value = false;
        }, 2000 );
    } catch {
        if ( attempt !== lastAttempt ) return;
        copied.value = false;
        manualText.value = text;
        await nextTick();
        const target = field.value;
        if ( !target || attempt !== lastAttempt ) return;
        target.focus();
        target.select();
        // Keep the title visible when the selected text spans several lines.
        target.scrollTop = 0;
        target.scrollIntoView( { block: 'nearest' } );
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
            The browser could not copy the text. Use your device’s Copy command.
            <textarea
                ref="field"
                readonly
                :rows="manualText.includes( '\n' ) || manualText.length > 120 ? 6 : 3"
                :value="manualText"
            ></textarea>
        </label>
    </div>
</template>
