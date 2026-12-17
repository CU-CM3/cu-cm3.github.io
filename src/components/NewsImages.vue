<script setup>
import { computed } from 'vue';
import { newsLink, storyImages } from '../../js/news-archive.js';
import { DateLabel, printLink, printing, SearchText, viewerRequest } from '../../js/ui.js';
import { imageUrl, site } from '../../js/urls.js';
import ImageSource from './ImageSource.vue';
import SiteImage from './SiteImage.vue';

const props = defineProps( {
    stories: { type: Array, required: true },
    search: { type: String, default: '' },
} );
const photos = computed( () => storyImages( props.stories ) );

function view( event, index ) {
    event.currentTarget.focus( { preventScroll: true } );
    viewerRequest.value = { photos: photos.value, index };
}
</script>

<template>
    <ul v-if="photos.length" class="news-images">
        <li v-for="( photo, index ) in photos" :key="photo.story.id + '/' + photo.file">
            <button type="button" class="photo" aria-haspopup="dialog" @click="view( $event, index )">
                <SiteImage
                    :file="photo.file"
                    :full="photo.full"
                    data-print-image
                    :loading="printing ? 'eager' : 'lazy'"
                    alt=""
                    fallback="Preview unavailable. Open image"
                />
                <span><SearchText :text="photo.caption" :query="search" /></span>
            </button>
            <ImageSource :source="photo.source" />
            <div class="news-image-links">
                <DateLabel :date="photo.story.date" />
                <a
                    class="arrow"
                    :href="printLink( newsLink( photo.story ) )"
                    :aria-label="'Read story, ' + photo.story.title"
                    :title="photo.story.title"
                    >Read story</a
                >
                <a class="print-only" :href="site + imageUrl( photo.full || photo.file )"
                    >Open image</a
                >
            </div>
        </li>
    </ul>
</template>
