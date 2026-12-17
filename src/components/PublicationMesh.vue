<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import VoronoiMesh from './VoronoiMesh.vue';
import CopyControl from './CopyControl.vue';

const container = ref( null );
const dialog = ref( null );
const screen = ref( null );
const toggle = ref( null );
const inlineHeight = ref( 0 );
const expanded = computed( () => inlineHeight.value > 0 );
const action = computed( () => ( expanded.value ? 'Exit full screen' : 'Full screen' ) );
const absoluteLink = ( hash ) => new URL( hash, location.href ).href;

async function expand() {
    // Keep the paper in place and move the live canvas with its current selection.
    inlineHeight.value = container.value.getBoundingClientRect().height;
    await nextTick();
    if ( !dialog.value ) return;
    dialog.value.showModal();
    toggle.value.focus( { preventScroll: true } );
    if ( !document.fullscreenEnabled ) return;
    try {
        await screen.value.requestFullscreen();
    } catch {
        // The dialog still fills the window if the browser denies full screen.
    }
}

function syncFullscreen() {
    // The browser can leave full screen through Escape or its own controls.
    if ( !document.fullscreenElement ) dialog.value?.close();
    else if ( !dialog.value?.open ) close();
}

function close() {
    if ( document.fullscreenElement === screen.value ) {
        document.exitFullscreen().catch( () => dialog.value?.close() );
    } else dialog.value?.close();
}

async function restore() {
    inlineHeight.value = 0;
    await nextTick();
    toggle.value?.focus( { preventScroll: true } );
}

onBeforeUnmount( close );
</script>

<template>
    <div
        ref="container"
        class="paper-mesh"
        :style="{ height: expanded ? inlineHeight + 'px' : null }"
    >
        <dialog
            ref="dialog"
            class="mesh-viewer"
            aria-label="Interactive Voronoi mesh"
            @cancel.prevent="close"
            @close="restore"
        >
            <div ref="screen" class="mesh-screen" @fullscreenchange="syncFullscreen"></div>
        </dialog>
        <Teleport :to="screen" :disabled="!expanded">
            <figure class="hero-figure" aria-label="Interactive Voronoi mesh">
                <VoronoiMesh adjustable>
                    <template #default="{ meshLink }">
                        <CopyControl
                            v-if="meshLink"
                            label="Copy mesh link"
                            :value="absoluteLink( meshLink )"
                        />
                    </template>
                    <template #controls>
                        <button
                            ref="toggle"
                            class="mesh-fullscreen"
                            type="button"
                            :title="action"
                            :aria-haspopup="expanded ? null : 'dialog'"
                            @click="expanded ? close() : expand()"
                        >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path v-if="expanded" d="M3 8h5V3m8 0v5h5m0 8h-5v5m-8 0v-5H3" />
                                <path v-else d="M8 3H3v5m18 0V3h-5m0 18h5v-5M3 16v5h5" />
                            </svg>
                            <span>{{ action }}</span>
                        </button>
                    </template>
                </VoronoiMesh>
            </figure>
        </Teleport>
    </div>
</template>
