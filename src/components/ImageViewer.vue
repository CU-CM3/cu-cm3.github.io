<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { imageUrl, viewerRequest } from '../../js/ui.js';

const levels = [ 1, 1.5, 2, 3, 4, 6, 8 ];
const dialog = ref( null );
const stage = ref( null );
const index = ref( 0 );
const level = ref( 0 );
const ratio = ref( null );
const photos = computed( () => viewerRequest.value?.photos || [] );
const photo = computed( () => photos.value[ index.value ] );
const src = computed( () => photo.value && imageUrl( photo.value[ 2 ] || photo.value[ 0 ] ) );
const view = { x: 0.5, y: 0.5, width: 0, height: 0 };
let observer;
let drag;
let swipe;

function select( indexToShow ) {
    index.value = indexToShow;
    level.value = 0;
    drag = null;
    swipe = null;
    stage.value.scrollLeft = stage.value.scrollTop = 0;
}

watch( viewerRequest, ( request ) => {
    select( request.index );
    dialog.value.showModal();
} );

function step( delta ) {
    select( ( index.value + delta + photos.value.length ) % photos.value.length );
}

watch( src, () => {
    ratio.value = null;
} );

function measureImage( event ) {
    const figure = event.currentTarget;
    ratio.value = figure.naturalWidth / figure.naturalHeight;
}

function rememberCenter() {
    const area = stage.value;
    // A resize can clamp the scroll offsets before the resize observer runs.
    if ( !level.value || area.clientWidth !== view.width || area.clientHeight !== view.height )
        return;
    view.x = ( area.scrollLeft + view.width / 2 ) / area.scrollWidth;
    view.y = ( area.scrollTop + view.height / 2 ) / area.scrollHeight;
}

function restoreCenter() {
    if ( !dialog.value.open || !level.value ) return;
    const area = stage.value;
    view.width = area.clientWidth;
    view.height = area.clientHeight;
    area.scrollLeft = area.scrollWidth * view.x - view.width / 2;
    area.scrollTop = area.scrollHeight * view.y - view.height / 2;
}

onMounted( () => {
    observer = new ResizeObserver( restoreCenter );
    observer.observe( stage.value );
} );
onBeforeUnmount( () => observer.disconnect() );

async function zoom( to ) {
    if ( to < 0 || to >= levels.length || ( to && !ratio.value ) ) return;
    if ( level.value ) rememberCenter();
    else view.x = view.y = 0.5;
    level.value = to;
    await nextTick();
    restoreCenter();
}

function startDrag( event ) {
    if ( !level.value || event.pointerType !== 'mouse' || event.button !== 0 ) return;
    stage.value.setPointerCapture( event.pointerId );
    drag = { x: stage.value.scrollLeft + event.clientX, y: stage.value.scrollTop + event.clientY };
}

function pan( event ) {
    if ( !drag ) return;
    stage.value.scrollLeft = drag.x - event.clientX;
    stage.value.scrollTop = drag.y - event.clientY;
}

function startSwipe( event ) {
    swipe = null;
    if (
        event.touches.length !== 1 ||
        level.value ||
        photos.value.length < 2 ||
        window.visualViewport?.scale > 1 ||
        !stage.value.contains( event.target )
    )
        return;
    const touch = event.touches[ 0 ];
    swipe = { x: touch.clientX, y: touch.clientY };
}

function finishSwipe( event ) {
    if ( !swipe ) return;
    const touch = event.changedTouches[ 0 ];
    const dx = touch.clientX - swipe.x;
    const dy = touch.clientY - swipe.y;
    swipe = null;
    if (
        !event.touches.length &&
        !level.value &&
        Math.abs( dx ) >= 48 &&
        Math.abs( dx ) > 1.5 * Math.abs( dy )
    ) {
        step( dx < 0 ? 1 : -1 );
    }
}

function shortcut( event ) {
    if ( event.altKey || event.ctrlKey || event.metaKey ) return;
    if ( event.key === '+' || event.key === '=' ) zoom( level.value + 1 );
    if ( event.key === '-' ) zoom( level.value - 1 );
    if ( event.key === '0' ) zoom( 0 );
    if ( photos.value.length <= 1 || ( level.value && event.target === stage.value ) ) return;
    if ( event.key === 'ArrowLeft' || event.key === 'ArrowRight' ) {
        event.preventDefault();
        step( event.key === 'ArrowLeft' ? -1 : 1 );
    }
}
</script>

<template>
    <dialog
        ref="dialog"
        id="viewer"
        aria-label="Image viewer"
        @keydown="shortcut"
        @touchstart.passive="startSwipe"
        @touchend.passive="finishSwipe"
        @touchcancel.passive="swipe = null"
    >
        <figure :class="{ 'viewer-side-controls': ratio && ratio < 2 }">
            <div class="viewer-tools">
                <a
                    :href="src"
                    target="_blank"
                    rel="noopener"
                    aria-label="Open full-size image in a new tab"
                    >Full size <span aria-hidden="true">↗</span></a
                >
                <output aria-label="Image magnification">{{ levels[ level ] }}×</output>
                <div class="viewer-zoom" role="group" aria-label="Image zoom">
                    <button
                        type="button"
                        id="zoom-out"
                        aria-label="Zoom out"
                        :aria-disabled="level === 0"
                        @click="zoom( level - 1 )"
                    >
                        −
                    </button>
                    <button
                        type="button"
                        id="zoom-fit"
                        aria-label="Fit image to window"
                        @click="zoom( 0 )"
                    >
                        Fit
                    </button>
                    <button
                        type="button"
                        id="zoom-in"
                        aria-label="Zoom in"
                        :aria-disabled="level === levels.length - 1"
                        @click="zoom( level + 1 )"
                    >
                        +
                    </button>
                </div>
                <form method="dialog">
                    <button class="close" aria-label="Close image" autofocus>×</button>
                </form>
            </div>
            <div
                ref="stage"
                class="viewer-stage"
                :class="{ zoomed: level > 0 }"
                role="region"
                @scroll.passive="rememberCenter"
                :tabindex="level ? 0 : -1"
                :aria-label="level ? 'Use the arrow keys to pan the image' : 'Image'"
                @pointerdown="startDrag"
                @pointermove="pan"
                @lostpointercapture="drag = null"
            >
                <img
                    v-if="photo"
                    :src="src"
                    :alt="photo[ 1 ]"
                    :style="{ '--ratio': ratio, '--magnification': levels[ level ] }"
                    loading="eager"
                    draggable="false"
                    @load="measureImage"
                />
            </div>
            <div class="controls" :hidden="photos.length <= 1">
                <button id="previous" aria-label="Previous image" @click="step( -1 )">←</button>
                <span>{{ index + 1 }} / {{ photos.length }}</span>
                <button id="next" aria-label="Next image" @click="step( 1 )">→</button>
            </div>
            <figcaption aria-live="polite">{{ photo?.[ 1 ] }}</figcaption>
        </figure>
    </dialog>
</template>
