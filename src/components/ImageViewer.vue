<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { profileLink } from '../../js/directory.js';
import { imageUrl, loadedViewerImage, viewerRequest } from '../../js/ui.js';
import ImageSource from './ImageSource.vue';
import SiteImage from './SiteImage.vue';

const levels = [ 1, 1.5, 2, 3, 4, 6, 8 ];
const dialog = ref( null );
const stage = ref( null );
const index = ref( 0 );
const level = ref( 0 );
const ratio = ref( null );
const failed = ref( false );
const preview = ref( false );
const retryCount = ref( 0 );
const photos = computed( () => viewerRequest.value?.photos || [] );
const photo = computed( () => photos.value[ index.value ] );
const portrait = computed( () => photo.value?.portrait );
const src = computed( () => photo.value && imageUrl( photo.value.full || photo.value.file ) );
const profile = computed( () =>
    viewerRequest.value?.directory && portrait.value?.id ? profileLink( portrait.value ) : null,
);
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
    if ( !request ) return;
    select( request.index );
    dialog.value.showModal();
} );

function releaseImage( event ) {
    // A new request can reopen the dialog before the close event arrives.
    if ( !event.currentTarget.open ) viewerRequest.value = null;
}

// Paging can remove the focused profile or credit link. Keep the arrow keys working.
function retainFocus( selector ) {
    const viewer = dialog.value;
    nextTick( () => {
        if ( viewer.open && !viewer.contains( document.activeElement ) )
            viewer.querySelector( selector )?.focus( { preventScroll: true } );
    } );
}

function step( delta ) {
    select( ( index.value + delta + photos.value.length ) % photos.value.length );
    retainFocus( delta < 0 ? '#previous' : '#next' );
}

watch( src, resetImage );

function resetImage() {
    loadedViewerImage.value = null;
    ratio.value = null;
    failed.value = false;
    preview.value = false;
}

function imageResult( event ) {
    const figure = event.currentTarget;
    if ( !figure.isConnected || figure.alt !== photo.value?.caption ) return;
    failed.value = event.type === 'error';
    if ( failed.value ) return retainFocus( '.viewer-stage button' );
    loadedViewerImage.value = figure.getAttribute( 'src' );
    preview.value = loadedViewerImage.value !== src.value;
    if ( preview.value ) retainFocus( '.retry-full' );
    ratio.value = figure.naturalWidth / figure.naturalHeight;
    if ( portrait.value || photo.value?.source )
        figure.style.setProperty( '--original-width', figure.naturalWidth + 'px' );
}

function retry() {
    stage.value.focus( { preventScroll: true } );
    select( index.value );
    resetImage();
    retryCount.value++;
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
    if ( to === level.value || to < 0 || to >= levels.length || !ratio.value ) return;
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
        :class="{
            'portrait-viewer': portrait,
            'portrait-series': portrait && photos.length > 1,
        }"
        :aria-label="portrait ? 'Portrait of ' + portrait.name : 'Image viewer'"
        @close="releaseImage"
        @keydown="shortcut"
        @touchstart.passive="startSwipe"
        @touchend.passive="finishSwipe"
        @touchcancel.passive="swipe = null"
    >
        <figure :class="{ 'viewer-side-controls': portrait || ( ratio && ratio < 2 ) }">
            <div class="viewer-tools">
                <button
                    v-if="preview"
                    type="button"
                    class="retry-full"
                    aria-label="Retry full-size image"
                    @click="retry"
                >
                    Retry<span>&nbsp;full size</span>
                </button>
                <a
                    v-else-if="!failed"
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
                        :aria-disabled="level === 0"
                        @click="zoom( 0 )"
                    >
                        Fit
                    </button>
                    <button
                        type="button"
                        id="zoom-in"
                        aria-label="Zoom in"
                        :aria-disabled="!ratio || level === levels.length - 1"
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
                <p v-if="failed">
                    <span role="alert">The image did not load.</span>
                    <button type="button" @click="retry">Retry</button>
                </p>
                <p v-else-if="photo && !ratio" role="status">Loading image…</p>
                <SiteImage
                    v-if="photo && !failed"
                    v-show="ratio"
                    :key="src + ':' + retryCount"
                    size="full"
                    :file="photo.file"
                    :full="photo.full"
                    :alt="photo.caption"
                    :style="{ '--ratio': ratio, '--magnification': levels[ level ] }"
                    loading="eager"
                    draggable="false"
                    @load="imageResult"
                    @error="imageResult"
                />
            </div>
            <div class="controls" :hidden="photos.length <= 1">
                <button
                    id="previous"
                    aria-label="Previous image"
                    aria-keyshortcuts="ArrowLeft"
                    @click="step( -1 )"
                >
                    ←
                </button>
                <span>{{ index + 1 }} / {{ photos.length }}</span>
                <button
                    id="next"
                    aria-label="Next image"
                    aria-keyshortcuts="ArrowRight"
                    @click="step( 1 )"
                >
                    →
                </button>
            </div>
            <figcaption aria-live="polite">
                <span>
                    <a
                        v-if="profile"
                        class="portrait-profile"
                        :href="profile"
                        :aria-label="'View profile of ' + photo.caption"
                        >{{ photo.caption }}</a
                    >
                    <template v-else>{{ photo?.caption }}</template>
                    <span v-if="preview"> · Preview only</span>
                </span>
                <ImageSource :source="photo?.source" />
            </figcaption>
        </figure>
    </dialog>
</template>
