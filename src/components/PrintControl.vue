<script setup>
import { nextTick, onUnmounted, ref } from 'vue';
import { preparingPrint } from '../../js/ui.js';

const loading = ref( false );
let stopWaiting;
onUnmounted( () => stopWaiting?.() );

async function printPage( event ) {
    if ( loading.value ) return;
    const button = event.currentTarget;
    // Load offscreen photos only when the reader requests a sheet of images.
    const images = Array.from( document.querySelectorAll( 'main img[data-print-image]' ) ).filter(
        ( image ) => !image.complete,
    );
    if ( images.length ) {
        loading.value = true;
        const loaded = Promise.allSettled(
            images.map( ( image ) => {
                image.loading = 'eager';
                return image.decode();
            } ),
        );
        // A slow photo still has a link and a caption in the printed copy.
        const stopped = new Promise( ( resolve ) => {
            stopWaiting = resolve;
        } );
        const timer = setTimeout( stopWaiting, 8000 );
        await Promise.race( [ loaded, stopped ] );
        clearTimeout( timer );
        stopWaiting = null;
        loading.value = false;
        if ( !button.isConnected ) return;
    }
    // A paginated catalog needs one render before the browser captures the page.
    preparingPrint.value = true;
    try {
        await nextTick();
        window.print();
    } finally {
        preparingPrint.value = false;
    }
}
</script>

<template>
    <button
        type="button"
        class="copy print-control"
        :aria-busy="loading || undefined"
        :aria-disabled="loading || undefined"
        @click="printPage"
    >
        <template v-if="loading">Loading images…</template>
        <slot v-else />
    </button>
</template>
