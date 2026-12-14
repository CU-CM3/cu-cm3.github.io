<script setup>
import { computed, ref, watch } from 'vue';
import { imageUrl, loadedViewerImage } from '../../js/ui.js';
import { thumbnailUrl } from '../thumbnails.js';

defineOptions( { inheritAttrs: false } );
const props = defineProps( {
    file: { type: String, required: true },
    size: { type: String, default: 'thumbnail' },
    full: String,
    fallback: String,
} );
const emit = defineEmits( [ 'error' ] );
const attempt = ref( 0 );
const sources = computed( () => {
    const preview = thumbnailUrl( props.file );
    const image = imageUrl( props.file );
    const full = props.full && imageUrl( props.full );
    if ( props.size === 'full' ) return [ full, image, preview ].filter( Boolean );
    if ( props.size === 'original' ) return [ image, full, preview ].filter( Boolean );
    return [ preview, image, full ].filter( Boolean );
} );
watch( sources, () => {
    attempt.value = 0;
} );

// If the viewer recovered a missing file, restore its preview on the page as well.
if ( props.fallback )
    watch( loadedViewerImage, ( url ) => {
        if ( !url || !attempt.value ) return;
        const index = sources.value.indexOf( url );
        if ( index >= 0 && index < attempt.value ) attempt.value = 0;
    } );

// Only show initials or a substitute image if all available sizes fail.
function nextSize( event ) {
    if ( attempt.value + 1 < sources.value.length ) {
        attempt.value++;
        return;
    }
    if ( props.fallback ) attempt.value++;
    emit( 'error', event );
}
</script>

<template>
    <img v-if="sources[ attempt ]" v-bind="$attrs" :src="sources[ attempt ]" @error="nextSize" />
    <span v-else class="photo-unavailable">{{ fallback }}</span>
</template>
