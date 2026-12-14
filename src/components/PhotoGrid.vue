<script setup>
import { openViewer } from '../../js/ui.js';
import ImageSource from './ImageSource.vue';
import SiteImage from './SiteImage.vue';

const props = defineProps( { photos: { type: Array, required: true }, eager: Boolean } );
const sizes = import.meta.env.NEWS_IMAGE_SIZES;

function viewPhoto( event, index ) {
    event.currentTarget.focus( { preventScroll: true } );
    openViewer( props.photos, index );
}
</script>

<template>
    <div class="photos">
        <div
            v-for="( [ path, caption, full, source ], index ) in photos"
            :key="path"
            class="photo-item"
        >
            <button
                class="photo"
                type="button"
                aria-haspopup="dialog"
                @click="viewPhoto( $event, index )"
            >
                <SiteImage
                    v-bind="sizes[ path ]"
                    size="original"
                    :loading="eager ? 'eager' : 'lazy'"
                    alt=""
                    :file="path"
                    :full="full"
                    fallback="Preview unavailable. Open image"
                />
                <span>{{ caption }}</span>
            </button>
            <ImageSource :source="source" />
        </div>
    </div>
</template>
