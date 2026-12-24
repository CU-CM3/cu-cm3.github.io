<script setup>
import SiteImage from '../components/SiteImage.vue';
const props = defineProps( {
    index: { type: Number, required: true },
    photos: { type: Array, required: true },
    names: Array,
    plots: Array,
    enlarge: Boolean,
} );
const emit = defineEmits( [ 'select' ] );

// Tab can focus a thumbnail other than the one on display. Move from
// that button and keep the next one in view when the strip wraps.
function navigate( event, from ) {
    if ( event.shiftKey || event.altKey || event.ctrlKey || event.metaKey ) return;
    const count = props.photos.length;
    let index;
    if ( event.key === 'ArrowLeft' ) index = ( from + count - 1 ) % count;
    else if ( event.key === 'ArrowRight' ) index = ( from + 1 ) % count;
    else if ( event.key === 'Home' ) index = 0;
    else if ( event.key === 'End' ) index = count - 1;
    else return;
    event.preventDefault();
    event.currentTarget.parentElement.children[ index ].focus();
    // Moving the focus must never enlarge a figure.
    if ( !props.plots || index !== props.index ) emit( 'select', index );
}
</script>

<template>
    <div class="tour-panel" :class="plots ? 'tour-plots' : 'tour-photos'" role="group">
        <button
            v-for="( [ file, caption ], i ) in photos"
            :key="file"
            type="button"
            :aria-label="plots?.[ i ].label || names?.[ i ] || caption"
            :aria-description="plots && caption"
            :aria-haspopup="enlarge && index === i ? 'dialog' : null"
            :title="enlarge && index === i ? 'Enlarge figure' : names?.[ i ] || caption"
            :aria-pressed="index === i"
            @keydown="navigate( $event, i )"
            @click="emit( 'select', i )"
        >
            <SiteImage :file alt="" :fallback="String( i + 1 )" />
            <svg v-if="enlarge && index === i" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="8" cy="8" r="5.5" />
                <path d="m12 12 5.5 5.5 M8 5v6 M5 8h6" />
            </svg>
            <template v-if="plots">{{ plots[ i ].label }}</template>
        </button>
    </div>
</template>
